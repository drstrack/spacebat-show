import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { del, head, put } from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { blobCredentials } from "@/lib/chat/blob-env.server";
import { blobPublicHost, isTrustedBlobUrl } from "@/lib/chat/uploads";
import { assertSameSiteRequest, CrossSiteRequestError } from "@/lib/auth/isolation.server";
import { getSessionUser, requireUserId, UnauthorizedError } from "@/lib/auth/verify.server";
import { dbSource, getSql, type Sql } from "@/lib/db";
import { stripLocationMetadata } from "@/lib/memorabilia/gps";
import { classifyMemorabiliaImage, imagePixelSize } from "@/lib/memorabilia/frames";
import {
  altForTitle,
  authorizeChartDelete,
  authorizeChartMove,
  cleanChartCaption,
  cleanTitle,
  framePixelSize,
  LOCAL_CHART_SRC,
  MarketHttpError,
  marketsAdminDecision,
  marketsFinalizeDecision,
  marketsPageModel,
  marketsPathname,
  marketsTokenDecision,
  MARKETS_MAX_BYTES,
  MARKETS_SIZE_ERROR,
  previousChartFile,
  type PublicChart,
  type StoredChart,
} from "@/lib/markets/charts";
import {
  CHART_POSITION_ERROR,
  insertChartOrder,
  moveChartOrder,
  movedChartIds,
  parseChartPosition,
} from "@/lib/markets/position";

const UPLOAD_DIR = join(process.cwd(), "public", "markets", "uploads");
const LOCAL_FILE = /^[a-f0-9]{32}\.(jpg|png|gif|webp|heic|heif)$/;
const DIRECT_BODY_LIMIT = MARKETS_MAX_BYTES + 1024 * 1024;

type ChartRow = {
  id: unknown;
  url: string;
  title: string;
  alt_text: string;
  caption: string;
  width?: unknown;
  height?: unknown;
};

const DISPLAYABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function num(value: unknown): number {
  if (typeof value === "bigint") return Number(value);
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function blobHost(): string | null {
  const creds = blobCredentials();
  return blobPublicHost({ storeId: creds.storeId, token: creds.token });
}

async function roleOf(sql: Sql, userId: string): Promise<string | null> {
  const rows = await sql<{ role: string }>`
    select role from member_profile where user_id = ${userId}
  `;
  return rows[0]?.role ?? null;
}

async function readRows(sql: Sql): Promise<StoredChart[]> {
  const rows = await sql<ChartRow>`
    select id, url, title, alt_text, caption, width, height
    from market_chart
    order by sort_order asc, id asc
  `;
  const stored: StoredChart[] = [];
  for (const row of rows) {
    const id = num(row.id);
    if (id <= 0) continue;
    const width = framePixelSize(num(row.width));
    const height = framePixelSize(num(row.height));
    stored.push({
      id,
      src: String(row.url ?? ""),
      title: String(row.title ?? ""),
      alt: String(row.alt_text ?? ""),
      caption: String(row.caption ?? ""),
      width: width ?? undefined,
      height: height ?? undefined,
    });
  }
  return stored;
}

/**
 * Public list plus the crew flag. A database problem returns an empty page
 * and hides the edit link.
 */
export async function loadMarketsPage(): Promise<{ charts: PublicChart[]; canManage: boolean }> {
  const session = await getSessionUser();
  let role: string | null = null;
  let rows: StoredChart[] = [];
  try {
    const sql = await getSql();
    if (session) role = await roleOf(sql, session.id);
    rows = await readRows(sql);
  } catch (err) {
    console.error("markets list", err instanceof Error ? err.message : "error");
  }
  return marketsPageModel({
    rows,
    signedIn: Boolean(session),
    role,
    blobHost: blobHost(),
  });
}

/**
 * Chat's Vercel Blob store when a token is configured. A local PGLite process
 * with no token writes under public/markets/uploads. Turso without a token
 * does not write.
 */
async function storeBytes(
  pathname: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<{ url: string; pathname: string }> {
  const token = blobCredentials().token;
  if (token) {
    const blob = await put(pathname, Buffer.from(bytes), {
      access: "public",
      token,
      contentType,
      addRandomSuffix: false,
    });
    return { url: blob.url, pathname: blob.pathname };
  }
  if (dbSource !== "pglite") {
    throw new MarketHttpError(503, "Uploads are off.");
  }
  const file = pathname.split("/").pop() ?? "";
  if (!LOCAL_FILE.test(file)) throw new MarketHttpError(500, "Couldn't store that chart.");
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(join(UPLOAD_DIR, file), bytes);
  return { url: `/markets/uploads/${file}`, pathname: `local/${file}` };
}

async function removeStored(url: string): Promise<void> {
  const host = blobHost();
  if (isTrustedBlobUrl(url, host)) {
    const token = blobCredentials().token;
    if (!token) throw new MarketHttpError(503, "Uploads are off.");
    await del(url, { token });
    return;
  }
  const local = localFileName(url);
  if (!local) return;
  try {
    await unlink(join(UPLOAD_DIR, local));
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
    if (code !== "ENOENT") throw err;
  }
}

function localFileName(url: string): string | null {
  if (!LOCAL_CHART_SRC.test(url)) return null;
  return url.slice("/markets/uploads/".length);
}

function bearerFrom(request: Request): string | undefined {
  const header = request.headers.get("authorization");
  const match = header ? /^Bearer\s+(\S+)/i.exec(header) : null;
  return match?.[1];
}

function json(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String(err.code) : "";
  const message = "message" in err ? String(err.message) : "";
  return code === "23505" || /unique|SQLITE_CONSTRAINT/i.test(message);
}

function readDeclared(raw: string | null): {
  name: string;
  type: string;
  size: number;
  title: string;
  caption: string;
} | null {
  if (!raw || raw.length > 4_000) return null;
  try {
    const parsed = JSON.parse(raw) as {
      name?: unknown;
      type?: unknown;
      size?: unknown;
      title?: unknown;
      caption?: unknown;
    };
    if (typeof parsed.name !== "string" || typeof parsed.type !== "string") return null;
    if (typeof parsed.size !== "number" || !Number.isFinite(parsed.size)) return null;
    const title = cleanTitle(typeof parsed.title === "string" ? parsed.title : "");
    if (typeof title !== "string") return null;
    const caption = cleanChartCaption(typeof parsed.caption === "string" ? parsed.caption : "");
    if (typeof caption !== "string") return null;
    return { name: parsed.name, type: parsed.type, size: parsed.size, title, caption };
  } catch {
    return null;
  }
}

async function insertChart(
  sql: Sql,
  input: {
    url: string;
    pathname: string;
    originalUrl: string | null;
    originalPathname: string | null;
    title: string;
    alt: string;
    caption: string;
    userId: string;
    width: number | null;
    height: number | null;
    /** 1-based display slot. Null appends. Out of range clamps. */
    position: number | null;
  },
): Promise<void> {
  await sql.transaction(async (tx) => {
    const ids = await orderedIds(tx);
    const parsed = parseChartPosition(input.position, { allowBlank: true });
    if (!parsed.ok) throw new MarketHttpError(400, parsed.error);
    // sort_order 0 is only visible inside this transaction. writeOrder
    // assigns contiguous 1..n before commit, including the new id.
    const inserted = await tx<{ id: unknown }>`
      insert into market_chart
        (title, caption, alt_text, url, pathname, original_url, original_pathname, width, height, sort_order, created_ms, created_by)
      values (
        ${input.title},
        ${input.caption},
        ${input.alt},
        ${input.url},
        ${input.pathname},
        ${input.originalUrl},
        ${input.originalPathname},
        ${input.width},
        ${input.height},
        ${0},
        ${Date.now()},
        ${input.userId}
      )
      returning id
    `;
    const newId = num(inserted[0]?.id);
    const next = newId > 0 ? insertChartOrder(ids, newId, parsed.position) : null;
    if (!next) throw new MarketHttpError(500, "Couldn't store that chart.");
    await writeOrder(tx, next);
  });
}

async function lookupBlob(
  pathname: string,
): Promise<{ url: string; pathname: string; contentType: string; size: number }> {
  const token = blobCredentials().token;
  if (!token) throw new MarketHttpError(503, "Uploads are off.");
  let meta: Awaited<ReturnType<typeof head>>;
  try {
    meta = await head(pathname, { token });
  } catch {
    throw new MarketHttpError(400, "That file isn't ready yet. Try again.");
  }
  const type = meta.contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  if (
    !DISPLAYABLE.has(type) &&
    type !== "image/heic" &&
    type !== "image/heif" &&
    !type.endsWith("heic-sequence") &&
    !type.endsWith("heif-sequence")
  ) {
    throw new MarketHttpError(400, "That file type isn't allowed.");
  }
  if (meta.size <= 0 || meta.size > MARKETS_MAX_BYTES) {
    throw new MarketHttpError(400, MARKETS_SIZE_ERROR);
  }
  if (!isTrustedBlobUrl(meta.url, blobHost())) {
    throw new MarketHttpError(400, "That chart isn't available.");
  }
  return { url: meta.url, pathname: meta.pathname, contentType: type, size: meta.size };
}

/**
 * Blob client-token route. Bytes go to Vercel Blob, not through this function.
 * 401 signed out, 403 for listeners, images only, 25 MB cap.
 */
export async function handleMarketClientUpload(request: Request): Promise<Response> {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return json(400, "That file type isn't allowed.");
  }
  if (
    !body ||
    (body.type !== "blob.generate-client-token" && body.type !== "blob.upload-completed")
  ) {
    return json(400, "That file type isn't allowed.");
  }

  let userId: string | null = null;
  if (body.type === "blob.generate-client-token") {
    try {
      assertSameSiteRequest();
      userId = await requireUserId(bearerFrom(request));
      const role = await roleOf(await getSql(), userId);
      const allowed = marketsAdminDecision({ signedIn: true, role });
      if (!allowed.ok) return json(allowed.status, allowed.error);
    } catch (err) {
      if (err instanceof UnauthorizedError) return json(401, "Unauthorized");
      if (err instanceof CrossSiteRequestError) return json(403, err.message);
      if (err instanceof MarketHttpError) return json(err.status, err.message);
      const message = err instanceof Error ? err.message : "Unauthorized";
      return json(message === "Unauthorized" ? 401 : 403, message);
    }
  }

  if (!blobCredentials().token) return json(503, "Uploads are off.");

  try {
    const result = await handleUpload({
      token: blobCredentials().token,
      request,
      body,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!userId) throw new MarketHttpError(401, "Unauthorized");
        const sql = await getSql();
        const role = await roleOf(sql, userId);
        const declared = readDeclared(clientPayload);
        if (!declared) throw new MarketHttpError(400, "That file type isn't allowed.");
        const decision = marketsTokenDecision({
          signedIn: true,
          role,
          name: declared.name,
          contentType: declared.type,
          size: declared.size,
          pathname,
        });
        if (!decision.ok) throw new MarketHttpError(decision.status, decision.error);
        return {
          allowedContentTypes: [decision.contentType],
          maximumSizeInBytes: decision.maximumSizeInBytes,
          addRandomSuffix: false,
          validUntil: Date.now() + 5 * 60 * 1000,
          tokenPayload: JSON.stringify({ userId }),
        };
      },
    });
    return Response.json(result);
  } catch (err) {
    if (err instanceof MarketHttpError) return json(err.status, err.message);
    if (err instanceof UnauthorizedError) return json(401, "Unauthorized");
    const message =
      err instanceof Error && err.message ? err.message : "Couldn't upload that chart.";
    console.error("markets upload", message);
    return json(400, message);
  }
}

/** Admin-checked row write after the browser finishes a blob upload. */
export async function recordMarketChart(
  userId: string,
  input: {
    pathname: string;
    originalPathname?: string;
    title: string;
    caption: string;
    width?: number | null;
    height?: number | null;
    position?: number | null;
  },
): Promise<{ ok: true }> {
  const sql = await getSql();
  const role = await roleOf(sql, userId);
  const auth = marketsAdminDecision({ signedIn: true, role });
  if (!auth.ok) throw new Error(auth.error);
  const title = cleanTitle(input.title);
  if (typeof title !== "string") throw new Error(title.error);
  const caption = cleanChartCaption(input.caption);
  if (typeof caption !== "string") throw new Error(caption.error);
  const existing = await sql<{ id: unknown }>`
    select id from market_chart where pathname = ${input.pathname}
  `;
  if (existing[0] && !input.originalPathname) return { ok: true };
  const display = await lookupBlob(input.pathname);
  let original: { url: string; pathname: string; contentType: string; size: number } | null = null;
  if (input.originalPathname) original = await lookupBlob(input.originalPathname);
  const decision = marketsFinalizeDecision({
    signedIn: true,
    role,
    displayContentType: display.contentType,
    displaySize: display.size,
    originalContentType: original?.contentType,
    originalSize: original?.size,
  });
  if (!decision.ok) throw new Error(decision.error);
  const originalUrl = original?.url ?? null;
  const originalPathname = original?.pathname ?? null;
  if (existing[0]) {
    await sql`
      update market_chart
      set original_url = ${originalUrl}, original_pathname = ${originalPathname}
      where pathname = ${input.pathname}
    `;
    return { ok: true };
  }
  try {
    await insertChart(sql, {
      url: display.url,
      pathname: display.pathname,
      originalUrl,
      originalPathname,
      title,
      alt: altForTitle(title),
      caption,
      userId,
      width: input.width ?? null,
      height: input.height ?? null,
      position: input.position ?? null,
    });
  } catch (err) {
    if (err instanceof MarketHttpError) throw new Error(err.message);
    if (!isUniqueViolation(err)) throw err;
  }
  return { ok: true };
}

/** Swap the picture on an existing chart. Title, caption, and position stay. */
export async function replaceMarketChart(
  userId: string,
  input: {
    id: number;
    pathname: string;
    originalPathname?: string;
    width?: number | null;
    height?: number | null;
  },
): Promise<{ ok: true }> {
  const sql = await getSql();
  const role = await roleOf(sql, userId);
  const auth = authorizeChartDelete({ signedIn: true, role, chartId: String(input.id) });
  if (!auth.ok) throw new Error(auth.error);
  const rows = await sql<{ url: string; original_url: string | null }>`
    select url, original_url from market_chart where id = ${auth.id}
  `;
  const current = rows[0];
  if (!current) throw new Error("That chart isn't on the page.");
  const display = await lookupBlob(input.pathname);
  let original: { url: string; pathname: string; contentType: string; size: number } | null = null;
  if (input.originalPathname) original = await lookupBlob(input.originalPathname);
  const decision = marketsFinalizeDecision({
    signedIn: true,
    role,
    displayContentType: display.contentType,
    displaySize: display.size,
    originalContentType: original?.contentType,
    originalSize: original?.size,
  });
  if (!decision.ok) throw new Error(decision.error);
  const originalUrl = original?.url ?? null;
  const originalPathname = original?.pathname ?? null;
  await sql`
    update market_chart
    set url = ${display.url},
        pathname = ${display.pathname},
        original_url = ${originalUrl},
        original_pathname = ${originalPathname},
        width = ${input.width ?? null},
        height = ${input.height ?? null}
    where id = ${auth.id}
  `;
  await forgetPreviousFiles(
    [String(current.url), current.original_url ? String(current.original_url) : null],
    [display.url, originalUrl],
  );
  return { ok: true };
}

export async function updateMarketChartText(
  userId: string,
  chartId: number,
  titleInput: string,
  captionInput: string,
): Promise<{ ok: true }> {
  const sql = await getSql();
  const role = await roleOf(sql, userId);
  const auth = authorizeChartDelete({ signedIn: true, role, chartId: String(chartId) });
  if (!auth.ok) throw new Error(auth.error);
  const title = cleanTitle(titleInput);
  if (typeof title !== "string") throw new Error(title.error);
  const caption = cleanChartCaption(captionInput);
  if (typeof caption !== "string") throw new Error(caption.error);
  const rows = await sql<{ id: unknown }>`
    update market_chart
    set title = ${title}, caption = ${caption}, alt_text = ${altForTitle(title)}
    where id = ${auth.id}
    returning id
  `;
  if (!rows[0]) throw new Error("That chart isn't on the page.");
  return { ok: true };
}

async function forgetPreviousFiles(
  previous: readonly (string | null)[],
  next: readonly (string | null)[],
): Promise<void> {
  const kept = new Set(next.filter((url): url is string => Boolean(url)));
  const host = blobHost();
  for (const url of previous) {
    if (!url || kept.has(url)) continue;
    if (previousChartFile(url, host) === "keep") continue;
    try {
      await removeStored(url);
    } catch (err) {
      console.error("markets replace", err instanceof Error ? err.message : "error");
    }
  }
}

/**
 * Throwaway local database only. Preview and production send the file to Blob
 * and never post the bytes here.
 */
export async function saveDirectMarketChart(request: Request): Promise<Response> {
  if (dbSource !== "pglite") return json(404, "Uploads are off.");
  try {
    assertSameSiteRequest();
    const userId = await requireUserId(bearerFrom(request));
    const sql = await getSql();
    const role = await roleOf(sql, userId);
    const allowed = marketsAdminDecision({ signedIn: true, role });
    if (!allowed.ok) return json(allowed.status, allowed.error);
    const declared = Number(request.headers.get("content-length") ?? "");
    if (Number.isFinite(declared) && declared > DIRECT_BODY_LIMIT * 2) {
      return json(400, "Charts need to be 25 MB or smaller.");
    }
    const form = await request.formData();
    const file = form.get("file");
    const original = form.get("original");
    const titleField = form.get("title");
    const captionField = form.get("caption");
    if (!(file instanceof File)) return json(400, "Choose a chart.");
    const chartField = form.get("chartId");
    const chartId = typeof chartField === "string" ? Number(chartField) : NaN;
    const replacing = Number.isInteger(chartId) && chartId > 0;
    const title = cleanTitle(typeof titleField === "string" ? titleField : "");
    if (!replacing && typeof title !== "string") return json(400, title.error);
    const caption = cleanChartCaption(typeof captionField === "string" ? captionField : "");
    if (typeof caption !== "string") return json(400, caption.error);
    let insertPosition: number | null = null;
    if (!replacing) {
      const positionField = form.get("position");
      const parsedPosition = parseChartPosition(
        typeof positionField === "string" ? positionField : null,
        { allowBlank: true },
      );
      if (!parsedPosition.ok) return json(400, parsedPosition.error);
      insertPosition = parsedPosition.position;
    }
    const stored = await storeCheckedFile(file);
    if (!stored.ok) return json(stored.status, stored.error);
    if (!DISPLAYABLE.has(stored.contentType)) return json(400, "That file type isn't allowed.");
    let originalUrl: string | null = null;
    let originalPathname: string | null = null;
    if (original instanceof File && original.size > 0) {
      const kept = await storeCheckedFile(original, { preserve: true });
      if (!kept.ok) {
        await removeStored(stored.url).catch(() => undefined);
        return json(kept.status, kept.error);
      }
      originalUrl = kept.url;
      originalPathname = kept.pathname;
    }
    if (replacing) {
      const auth = authorizeChartDelete({ signedIn: true, role, chartId: String(chartId) });
      if (!auth.ok) {
        await removeStored(stored.url).catch(() => undefined);
        if (originalUrl) await removeStored(originalUrl).catch(() => undefined);
        return json(auth.status, auth.error);
      }
      const existing = await sql<{ url: string; original_url: string | null }>`
        select url, original_url from market_chart where id = ${auth.id}
      `;
      const current = existing[0];
      if (!current) {
        await removeStored(stored.url).catch(() => undefined);
        if (originalUrl) await removeStored(originalUrl).catch(() => undefined);
        return json(400, "That chart isn't on the page.");
      }
      await sql`
        update market_chart
        set url = ${stored.url},
            pathname = ${stored.pathname},
            original_url = ${originalUrl},
            original_pathname = ${originalPathname},
            width = ${stored.width},
            height = ${stored.height}
        where id = ${auth.id}
      `;
      await forgetPreviousFiles(
        [String(current.url), current.original_url ? String(current.original_url) : null],
        [stored.url, originalUrl],
      );
      return Response.json({ ok: true });
    }
    if (typeof title !== "string") return json(400, "Add a title.");
    try {
      await insertChart(sql, {
        url: stored.url,
        pathname: stored.pathname,
        originalUrl,
        originalPathname,
        title,
        alt: altForTitle(title),
        caption,
        userId,
        width: stored.width,
        height: stored.height,
        position: insertPosition,
      });
    } catch (err) {
      await removeStored(stored.url).catch(() => undefined);
      if (originalUrl) await removeStored(originalUrl).catch(() => undefined);
      throw err;
    }
    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof UnauthorizedError) return json(401, "Unauthorized");
    if (err instanceof CrossSiteRequestError) return json(403, err.message);
    if (err instanceof MarketHttpError) return json(err.status, err.message);
    console.error("markets direct", err instanceof Error ? err.message : "error");
    return json(500, "Couldn't store that chart.");
  }
}

async function storeCheckedFile(
  file: File,
  options?: { preserve?: boolean },
): Promise<
  | {
      ok: true;
      url: string;
      pathname: string;
      contentType: string;
      width: number | null;
      height: number | null;
    }
  | { ok: false; status: number; error: string }
> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const classified = classifyMemorabiliaImage(file.name || "chart.jpg", file.type || "", bytes);
  if (!classified.ok) return { ok: false, status: 400, error: classified.error };
  const prepared = options?.preserve ? bytes : stripLocationMetadata(bytes, classified.contentType);
  const pathname = marketsPathname(classified.extension);
  const stored = await storeBytes(pathname, prepared, classified.contentType);
  const pixels = imagePixelSize(prepared, classified.contentType);
  return {
    ok: true,
    url: stored.url,
    pathname: stored.pathname,
    contentType: classified.contentType,
    width: pixels?.width ?? null,
    height: pixels?.height ?? null,
  };
}

async function orderedIds(sql: Sql): Promise<number[]> {
  const rows = await sql<{ id: unknown }>`
    select id from market_chart order by sort_order asc, id asc
  `;
  return rows.map((row) => num(row.id)).filter((id) => id > 0);
}

async function writeOrder(sql: Sql, ids: readonly number[]): Promise<void> {
  if (ids.length === 0) return;
  await sql.batch(
    ids.map((id, index) => ({
      text: "update market_chart set sort_order = $1 where id = $2",
      params: [index + 1, id],
    })),
  );
}

export async function deleteMarketChart(userId: string, chartId: number): Promise<void> {
  const sql = await getSql();
  const role = await roleOf(sql, userId);
  const auth = authorizeChartDelete({ signedIn: true, role, chartId: String(chartId) });
  if (!auth.ok) throw new Error(auth.error);
  const rows = await sql<{ id: unknown; url: string; original_url: string | null }>`
    select id, url, original_url from market_chart where id = ${auth.id}
  `;
  const row = rows[0];
  if (!row) throw new Error("That chart isn't on the page.");
  try {
    await removeStored(String(row.url));
    if (row.original_url) await removeStored(String(row.original_url));
  } catch {
    throw new Error("Couldn't delete that chart. Try again.");
  }
  await sql.transaction(async (tx) => {
    await tx`delete from market_chart where id = ${auth.id}`;
    await writeOrder(tx, await orderedIds(tx));
  });
}

export async function moveMarketChart(
  userId: string,
  chartId: number,
  direction: "earlier" | "later",
): Promise<void> {
  const sql = await getSql();
  const role = await roleOf(sql, userId);
  const auth = authorizeChartMove({
    signedIn: true,
    role,
    chartId: String(chartId),
    direction,
  });
  if (!auth.ok) throw new Error(auth.error);
  await sql.transaction(async (tx) => {
    const ids = await orderedIds(tx);
    const next = movedChartIds(ids, auth.id, auth.direction);
    if (!next) return;
    await writeOrder(tx, next);
  });
}

export async function placeMarketChart(
  userId: string,
  chartId: number,
  position: number,
): Promise<void> {
  const sql = await getSql();
  const role = await roleOf(sql, userId);
  const auth = authorizeChartDelete({ signedIn: true, role, chartId: String(chartId) });
  if (!auth.ok) throw new Error(auth.error);
  await sql.transaction(async (tx) => {
    const ids = await orderedIds(tx);
    if (!ids.includes(auth.id)) throw new Error("That chart isn't on the page.");
    const parsed = parseChartPosition(position);
    if (!parsed.ok || parsed.position == null) {
      throw new Error(parsed.ok ? CHART_POSITION_ERROR : parsed.error);
    }
    const next = moveChartOrder(ids, auth.id, parsed.position);
    if (!next) throw new Error("That chart isn't on the page.");
    if (!next.changed) return;
    await writeOrder(tx, next.ids);
  });
}
