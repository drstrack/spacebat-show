import {
  UPLOAD_EMPTY_ERROR,
  UPLOAD_MISMATCH_ERROR,
  UPLOAD_TYPE_ERROR,
  fileExtension,
  isTrustedBlobUrl,
} from "../chat/uploads.ts";
import {
  classifyMemorabiliaImage,
  framePixelSize,
  imagePixelSize,
  normalizeMemorabiliaType,
} from "../memorabilia/frames.ts";

/** Public page. Linked from the Markets tile on the home page. */
export const MARKETS_PATH = "/markets";

export const MARKETS_TITLE = "Markets";

/** Document title and og:title. The site name stays on the end. */
export const MARKETS_PAGE_TITLE = `${MARKETS_TITLE} · SpaceBat`;

export const MARKETS_DESCRIPTION =
  "Charts from the markets conversations on The SpaceBat Show. Click any chart to see it full size.";

export const MARKETS_INTRO = MARKETS_DESCRIPTION;

export const MARKETS_EMPTY = "No charts yet.";

export const MARKETS_URL = "https://www.spacebatshow.net/markets";

export const TITLE_MAX = 240;

/** Stored in `market_chart.caption`. The admin UI calls this a description. */
export const CAPTION_MAX = 2_000;

export const ALT_FALLBACK = "Market chart";

/** Same cap as memorabilia. Chat pictures stay at 4 MB. */
export const MARKETS_MAX_BYTES = 25 * 1024 * 1024;

export const MARKETS_SIZE_ERROR = "Charts need to be 25 MB or smaller.";

export const MARKETS_BLOB_PATH =
  /^markets\/\d{4}-\d{2}\/[a-f0-9]{32}\.(jpg|png|gif|webp|heic|heif)$/;

/**
 * Share card when the page has no charts yet. The first uploaded chart
 * replaces this. The tile art is already on the site.
 */
export const MARKETS_SHARE_FALLBACK = {
  src: "/images/ep-markets.webp",
  width: 1400,
  height: 1400,
} as const;

export type PublicChart = {
  id: string;
  src: string;
  title: string;
  alt: string;
  caption: string;
  width?: number;
  height?: number;
};

export type StoredChart = {
  id: number;
  src: string;
  title: string;
  alt: string;
  caption: string;
  width?: number;
  height?: number;
};

/** Local PGLite uploads, when the chat blob token is not set. */
export const LOCAL_CHART_SRC = /^\/markets\/uploads\/[a-f0-9]{32}\.(jpg|png|gif|webp|heic|heif)$/;

const TOKEN_TYPES: Record<string, readonly string[]> = {
  "image/jpeg": ["jpg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
  "image/heic": ["heic", "heif"],
  "image/heif": ["heic", "heif"],
  "image/heic-sequence": ["heic"],
  "image/heif-sequence": ["heif"],
};

export class MarketHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "MarketHttpError";
    this.status = status;
  }
}

/**
 * Same crew check as /admin and the comic desk: a signed-in account whose
 * member_profile.role is admin. Signed-out callers are 401. Listeners are 403.
 */
export function marketsAdminDecision(input: {
  signedIn: boolean;
  role: string | null | undefined;
}): { ok: true } | { ok: false; status: 401 | 403; error: string } {
  if (!input.signedIn) return { ok: false, status: 401, error: "Unauthorized" };
  if (input.role !== "admin") return { ok: false, status: 403, error: "Crew only." };
  return { ok: true };
}

function stripControls(raw: string): string {
  let cleaned = "";
  for (const char of raw) {
    const code = char.codePointAt(0) ?? 0;
    const control = code <= 31 || code === 127;
    const bidi = (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
    if (!control && !bidi) cleaned += char;
  }
  return cleaned.trim();
}

/** Required chart title. Control and bidi characters are dropped. */
export function cleanTitle(raw: unknown): string | { error: string } {
  if (typeof raw !== "string") return { error: "Title needs to be text." };
  if (raw.length > 1_000) {
    return { error: `Titles need to be ${TITLE_MAX} characters or fewer.` };
  }
  const trimmed = stripControls(raw);
  if (!trimmed) return { error: "Add a title." };
  if (trimmed.length > TITLE_MAX) {
    return { error: `Titles need to be ${TITLE_MAX} characters or fewer.` };
  }
  return trimmed;
}

/**
 * Optional description under the title. Newlines and tabs stay so the public
 * page can show line breaks. Other control characters and bidi marks are dropped.
 * The database column and API field stay `caption`.
 */
export function cleanChartCaption(raw: unknown): string | { error: string } {
  if (raw == null) return "";
  if (typeof raw !== "string") return { error: "Description needs to be text." };
  if (raw.length > CAPTION_MAX * 4) {
    return { error: `Descriptions need to be ${CAPTION_MAX} characters or fewer.` };
  }
  const trimmed = stripDescriptionControls(raw);
  if (trimmed.length > CAPTION_MAX) {
    return { error: `Descriptions need to be ${CAPTION_MAX} characters or fewer.` };
  }
  return trimmed;
}

/** Like a title, except tab and newline are kept. */
function stripDescriptionControls(raw: string): string {
  let cleaned = "";
  for (const char of raw) {
    const code = char.codePointAt(0) ?? 0;
    const control = (code <= 31 || code === 127) && code !== 9 && code !== 10;
    const bidi = (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
    if (!control && !bidi) cleaned += char;
  }
  return cleaned.trim();
}

/** Alt text follows the title. A blank title still gets a short fallback. */
export function altForTitle(title: string): string {
  const trimmed = title.trim();
  return trimmed || ALT_FALLBACK;
}

export function marketsPathname(extension: string, now = new Date()): string {
  const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const random = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
  return `markets/${month}/${random}.${extension}`;
}

export function isSafeChartSrc(src: string, blobHost: string | null): boolean {
  if (LOCAL_CHART_SRC.test(src)) return true;
  return isTrustedBlobUrl(src, blobHost);
}

/** What to do with the previous file when a chart's picture is replaced. */
export function previousChartFile(src: string, blobHost: string | null): "blob" | "local" | "keep" {
  if (isTrustedBlobUrl(src, blobHost)) return "blob";
  if (LOCAL_CHART_SRC.test(src)) return "local";
  return "keep";
}

/**
 * Decision for the blob client-token route. Signed-out callers are 401.
 * Listeners are 403. Images only, and the blob cap is 25 MB.
 */
export function marketsTokenDecision(input: {
  signedIn: boolean;
  role: string | null | undefined;
  name: string;
  contentType: string;
  size: number;
  pathname: string;
}):
  | { ok: true; contentType: string; maximumSizeInBytes: number }
  | { ok: false; status: number; error: string } {
  const auth = marketsAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (!Number.isFinite(input.size) || input.size <= 0) {
    return { ok: false, status: 400, error: UPLOAD_EMPTY_ERROR };
  }
  if (input.size > MARKETS_MAX_BYTES) {
    return { ok: false, status: 400, error: MARKETS_SIZE_ERROR };
  }
  if (!MARKETS_BLOB_PATH.test(input.pathname)) {
    return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  }
  const contentType = normalizeMemorabiliaType(input.name, input.contentType);
  const extensions = TOKEN_TYPES[contentType];
  if (!extensions) return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  const pathExt = fileExtension(input.pathname);
  if (!extensions.includes(pathExt)) {
    return { ok: false, status: 400, error: UPLOAD_MISMATCH_ERROR };
  }
  return { ok: true, contentType, maximumSizeInBytes: MARKETS_MAX_BYTES };
}

const DISPLAYABLE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const STORED_TYPES = new Set([
  ...DISPLAYABLE_TYPES,
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);

function baseType(contentType: string): string {
  return contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
}

/** Guard for the finalize call that writes the chart row. */
export function marketsFinalizeDecision(input: {
  signedIn: boolean;
  role: string | null | undefined;
  displayContentType: string;
  displaySize: number;
  originalContentType?: string | null;
  originalSize?: number | null;
}): { ok: true } | { ok: false; status: number; error: string } {
  const auth = marketsAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (!DISPLAYABLE_TYPES.has(baseType(input.displayContentType))) {
    return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  }
  if (!Number.isFinite(input.displaySize) || input.displaySize <= 0) {
    return { ok: false, status: 400, error: UPLOAD_EMPTY_ERROR };
  }
  if (input.displaySize > MARKETS_MAX_BYTES) {
    return { ok: false, status: 400, error: MARKETS_SIZE_ERROR };
  }
  if (input.originalContentType == null && input.originalSize == null) return { ok: true };
  if (!STORED_TYPES.has(baseType(input.originalContentType ?? ""))) {
    return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  }
  const originalSize = input.originalSize ?? 0;
  if (!Number.isFinite(originalSize) || originalSize <= 0 || originalSize > MARKETS_MAX_BYTES) {
    return { ok: false, status: 400, error: MARKETS_SIZE_ERROR };
  }
  return { ok: true };
}

export function assembleCharts(
  rows: readonly StoredChart[],
  blobHost: string | null,
): PublicChart[] {
  const charts: PublicChart[] = [];
  for (const row of rows) {
    if (!Number.isInteger(row.id) || row.id <= 0) continue;
    if (!isSafeChartSrc(row.src, blobHost)) continue;
    const title = row.title.trim() || ALT_FALLBACK;
    charts.push({
      id: String(row.id),
      src: row.src,
      title,
      alt: row.alt.trim() || altForTitle(title),
      caption: row.caption,
      width: row.width,
      height: row.height,
    });
  }
  return charts;
}

export function marketsPageModel(input: {
  rows: readonly StoredChart[];
  signedIn: boolean;
  role: string | null;
  blobHost: string | null;
}): { charts: PublicChart[]; canManage: boolean } {
  return {
    charts: assembleCharts(input.rows, input.blobHost),
    canManage: marketsAdminDecision({ signedIn: input.signedIn, role: input.role }).ok,
  };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * One column of charts. The image box uses the picture's own pixel ratio
 * when it is known. It never forces 2/3 or 16/9.
 */
export function renderMarketSpread(charts: readonly PublicChart[]): string {
  return charts
    .map((chart) => {
      const width = framePixelSize(chart.width);
      const height = framePixelSize(chart.height);
      const dims =
        width && height
          ? ` width="${width}" height="${height}" style="aspect-ratio: ${width} / ${height}"`
          : "";
      const caption = chart.caption
        ? `<p class="markets-caption">${escapeHtml(chart.caption)}</p>`
        : "";
      const src = escapeHtml(chart.src);
      return `<a class="markets-frame-link" href="${src}" target="_blank" rel="noopener"><figure class="markets-frame" data-testid="market-chart"><img src="${src}" alt="${escapeHtml(chart.alt)}"${dims} loading="lazy" decoding="async" /><figcaption class="markets-meta"><p class="markets-title">${escapeHtml(chart.title)}</p>${caption}</figcaption></figure></a>`;
    })
    .join("");
}

export function marketsHeadMeta(first?: { src: string; width?: number; height?: number } | null) {
  const src = first?.src || MARKETS_SHARE_FALLBACK.src;
  const width = first?.src ? first.width : MARKETS_SHARE_FALLBACK.width;
  const height = first?.src ? first.height : MARKETS_SHARE_FALLBACK.height;
  const meta: Array<{ title: string } | { name: string; content: string }> = [
    { title: MARKETS_PAGE_TITLE },
    { name: "description", content: MARKETS_DESCRIPTION },
    { name: "spacebat:og-title", content: MARKETS_PAGE_TITLE },
    { name: "spacebat:og-description", content: MARKETS_DESCRIPTION },
    { name: "spacebat:og-image", content: src },
  ];
  if (width && width > 0) meta.push({ name: "spacebat:og-image:width", content: String(width) });
  if (height && height > 0)
    meta.push({ name: "spacebat:og-image:height", content: String(height) });
  meta.push({ name: "spacebat:og-url", content: MARKETS_URL });
  return { meta };
}

export type StoredUpload = { url: string; pathname: string };

export async function acceptMarketChartUpload(input: {
  signedIn: boolean;
  role: string | null;
  name: string;
  contentType: string;
  bytes: Uint8Array;
  title: string;
  caption: string;
  now?: Date;
  put: (file: {
    pathname: string;
    bytes: Uint8Array;
    contentType: string;
  }) => Promise<StoredUpload>;
}): Promise<
  | {
      ok: true;
      url: string;
      pathname: string;
      title: string;
      alt: string;
      caption: string;
      width: number | null;
      height: number | null;
    }
  | { ok: false; status: number; error: string }
> {
  const auth = marketsAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  const title = cleanTitle(input.title);
  if (typeof title !== "string") return { ok: false, status: 400, error: title.error };
  const caption = cleanChartCaption(input.caption);
  if (typeof caption !== "string") return { ok: false, status: 400, error: caption.error };
  if (input.bytes.byteLength <= 0) return { ok: false, status: 400, error: UPLOAD_EMPTY_ERROR };
  if (input.bytes.byteLength > MARKETS_MAX_BYTES) {
    return { ok: false, status: 400, error: MARKETS_SIZE_ERROR };
  }
  const image = classifyMemorabiliaImage(input.name, input.contentType, input.bytes);
  if (!image.ok) return { ok: false, status: 400, error: image.error };
  const pathname = marketsPathname(image.extension, input.now);
  try {
    const stored = await input.put({
      pathname,
      bytes: input.bytes,
      contentType: image.contentType,
    });
    const pixels = imagePixelSize(input.bytes, image.contentType);
    return {
      ok: true,
      url: stored.url,
      pathname: stored.pathname,
      title,
      alt: altForTitle(title),
      caption,
      width: pixels?.width ?? null,
      height: pixels?.height ?? null,
    };
  } catch (err) {
    if (err instanceof MarketHttpError) {
      return { ok: false, status: err.status, error: err.message };
    }
    return { ok: false, status: 500, error: "Couldn't store that chart." };
  }
}

export function authorizeChartDelete(input: {
  signedIn: boolean;
  role: string | null;
  chartId: string;
}): { ok: true; id: number } | { ok: false; status: number; error: string } {
  const auth = marketsAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (!/^[1-9]\d{0,15}$/.test(input.chartId)) {
    return { ok: false, status: 400, error: "That chart isn't on the page." };
  }
  return { ok: true, id: Number(input.chartId) };
}

export function authorizeChartMove(input: {
  signedIn: boolean;
  role: string | null;
  chartId: string;
  direction: string;
}):
  | { ok: true; id: number; direction: "earlier" | "later" }
  | { ok: false; status: number; error: string } {
  const auth = marketsAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (input.direction !== "earlier" && input.direction !== "later") {
    return { ok: false, status: 400, error: "That chart isn't on the page." };
  }
  const target = authorizeChartDelete({
    signedIn: true,
    role: "admin",
    chartId: input.chartId,
  });
  if (!target.ok) return target;
  return { ok: true, id: target.id, direction: input.direction };
}

export { framePixelSize, imagePixelSize };
