import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { UPLOAD_TYPE_ERROR } from "../chat/uploads.ts";
import {
  acceptMarketChartUpload,
  altForTitle,
  ALT_FALLBACK,
  authorizeChartDelete,
  CAPTION_MAX,
  cleanChartCaption,
  cleanTitle,
  MARKETS_DESCRIPTION,
  MARKETS_EMPTY,
  MARKETS_INTRO,
  MARKETS_MAX_BYTES,
  MARKETS_PAGE_TITLE,
  MARKETS_SHARE_FALLBACK,
  MARKETS_SIZE_ERROR,
  MARKETS_TITLE,
  MARKETS_URL,
  marketsAdminDecision,
  marketsFinalizeDecision,
  marketsHeadMeta,
  marketsPageModel,
  marketsTokenDecision,
  renderMarketSpread,
  TITLE_MAX,
} from "./charts.ts";
import {
  CHART_POSITION_ERROR,
  densePositions,
  insertChartOrder,
  moveChartOrder,
  movedChartIds,
  orderAfterDelete,
  parseChartPosition,
} from "./position.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const HOST = "abc123.public.blob.vercel-storage.com";

function jpegBytes(): Uint8Array {
  return new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
}

function pngBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes[16] = (width >>> 24) & 0xff;
  bytes[17] = (width >>> 16) & 0xff;
  bytes[18] = (width >>> 8) & 0xff;
  bytes[19] = width & 0xff;
  bytes[20] = (height >>> 24) & 0xff;
  bytes[21] = (height >>> 16) & 0xff;
  bytes[22] = (height >>> 8) & 0xff;
  bytes[23] = height & 0xff;
  return bytes;
}

describe("markets admin guard", () => {
  it("matches the crew check: 401 signed out, 403 listener, admin allowed", () => {
    assert.deepEqual(marketsAdminDecision({ signedIn: false, role: "admin" }), {
      ok: false,
      status: 401,
      error: "Unauthorized",
    });
    assert.deepEqual(marketsAdminDecision({ signedIn: true, role: "listener" }), {
      ok: false,
      status: 403,
      error: "Crew only.",
    });
    assert.deepEqual(marketsAdminDecision({ signedIn: true, role: null }), {
      ok: false,
      status: 403,
      error: "Crew only.",
    });
    assert.deepEqual(marketsAdminDecision({ signedIn: true, role: "admin" }), { ok: true });
  });

  it("does not store a chart unless the caller is an admin", async () => {
    let puts = 0;
    const put = async () => {
      puts += 1;
      return {
        url: "/markets/uploads/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.jpg",
        pathname: "local/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.jpg",
      };
    };
    const bytes = jpegBytes();
    const listener = await acceptMarketChartUpload({
      signedIn: true,
      role: "listener",
      name: "chart.jpg",
      contentType: "image/jpeg",
      bytes,
      title: "Payroll",
      caption: "",
      put,
    });
    const signedOut = await acceptMarketChartUpload({
      signedIn: false,
      role: "admin",
      name: "chart.jpg",
      contentType: "image/jpeg",
      bytes,
      title: "Payroll",
      caption: "",
      put,
    });
    assert.equal(listener.ok, false);
    assert.equal(signedOut.ok, false);
    if (!listener.ok) assert.equal(listener.status, 403);
    if (!signedOut.ok) assert.equal(signedOut.status, 401);
    assert.equal(puts, 0);
  });

  it("stores a full-quality image for an admin and refuses other files before writing", async () => {
    let puts = 0;
    let storedLength = 0;
    const bytes = pngBytes(1785, 1028);
    const put = async (file: { pathname: string; contentType: string; bytes: Uint8Array }) => {
      puts += 1;
      storedLength = file.bytes.byteLength;
      assert.equal(file.contentType, "image/png");
      assert.equal(file.bytes, bytes);
      assert.match(file.pathname, /^markets\/\d{4}-\d{2}\/[a-f0-9]{32}\.png$/);
      return {
        url: "/markets/uploads/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.png",
        pathname: file.pathname,
      };
    };
    const saved = await acceptMarketChartUpload({
      signedIn: true,
      role: "admin",
      name: "chart.png",
      contentType: "image/png",
      bytes,
      title: "  Payroll lines  ",
      caption: "  2026  ",
      now: new Date("2026-12-01T12:00:00Z"),
      put,
    });
    assert.equal(saved.ok, true);
    if (saved.ok) {
      assert.equal(saved.title, "Payroll lines");
      assert.equal(saved.alt, "Payroll lines");
      assert.equal(saved.caption, "2026");
      assert.equal(saved.width, 1785);
      assert.equal(saved.height, 1028);
    }
    assert.equal(puts, 1);
    assert.equal(storedLength, bytes.byteLength);

    const pdf = await acceptMarketChartUpload({
      signedIn: true,
      role: "admin",
      name: "notes.pdf",
      contentType: "application/pdf",
      bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
      title: "Notes",
      caption: "",
      put,
    });
    const big = new Uint8Array(MARKETS_MAX_BYTES + 1);
    big.set(jpegBytes(), 0);
    const oversized = await acceptMarketChartUpload({
      signedIn: true,
      role: "admin",
      name: "big.jpg",
      contentType: "image/jpeg",
      bytes: big,
      title: "Big",
      caption: "",
      put,
    });
    const blank = await acceptMarketChartUpload({
      signedIn: true,
      role: "admin",
      name: "chart.jpg",
      contentType: "image/jpeg",
      bytes: jpegBytes(),
      title: "   ",
      caption: "",
      put,
    });
    assert.equal(pdf.ok, false);
    assert.equal(oversized.ok, false);
    assert.equal(blank.ok, false);
    if (!pdf.ok) assert.equal(pdf.error, UPLOAD_TYPE_ERROR);
    if (!oversized.ok) assert.equal(oversized.error, MARKETS_SIZE_ERROR);
    if (!blank.ok) assert.equal(blank.error, "Add a title.");
    assert.equal(puts, 1);
  });

  it("guards the blob token route: admin only, images only, 25 MB, markets path", () => {
    const jpg = `markets/2026-12/${"a".repeat(32)}.jpg`;
    const signedOut = marketsTokenDecision({
      signedIn: false,
      role: "admin",
      name: "a.jpg",
      contentType: "image/jpeg",
      size: 100,
      pathname: jpg,
    });
    assert.equal(signedOut.ok, false);
    if (!signedOut.ok) assert.equal(signedOut.status, 401);
    const listener = marketsTokenDecision({
      signedIn: true,
      role: "listener",
      name: "a.jpg",
      contentType: "image/jpeg",
      size: 100,
      pathname: jpg,
    });
    assert.equal(listener.ok, false);
    if (!listener.ok) assert.equal(listener.status, 403);
    const comicPath = marketsTokenDecision({
      signedIn: true,
      role: "admin",
      name: "a.jpg",
      contentType: "image/jpeg",
      size: 100,
      pathname: `memorabilia/2026-12/${"a".repeat(32)}.jpg`,
    });
    assert.equal(comicPath.ok, false);
    if (!comicPath.ok) assert.equal(comicPath.error, UPLOAD_TYPE_ERROR);
    const capped = marketsTokenDecision({
      signedIn: true,
      role: "admin",
      name: "a.jpg",
      contentType: "image/jpeg",
      size: MARKETS_MAX_BYTES,
      pathname: jpg,
    });
    assert.equal(capped.ok, true);
    if (capped.ok) assert.equal(capped.maximumSizeInBytes, 25 * 1024 * 1024);
    const over = marketsTokenDecision({
      signedIn: true,
      role: "admin",
      name: "a.jpg",
      contentType: "image/jpeg",
      size: MARKETS_MAX_BYTES + 1,
      pathname: jpg,
    });
    assert.equal(over.ok, false);
    if (!over.ok) assert.equal(over.error, MARKETS_SIZE_ERROR);
  });

  it("guards finalize the same way: admin only, displayable image, 25 MB", () => {
    const signedOut = marketsFinalizeDecision({
      signedIn: false,
      role: "admin",
      displayContentType: "image/jpeg",
      displaySize: 100,
    });
    assert.equal(signedOut.ok, false);
    if (!signedOut.ok) assert.equal(signedOut.status, 401);
    const listener = marketsFinalizeDecision({
      signedIn: true,
      role: "listener",
      displayContentType: "image/png",
      displaySize: 100,
    });
    assert.equal(listener.ok, false);
    if (!listener.ok) assert.equal(listener.status, 403);
    const ok = marketsFinalizeDecision({
      signedIn: true,
      role: "admin",
      displayContentType: "image/png",
      displaySize: MARKETS_MAX_BYTES,
    });
    assert.equal(ok.ok, true);
  });

  it("lets an admin delete a saved chart and refuses everyone else", () => {
    const listener = authorizeChartDelete({ signedIn: true, role: "listener", chartId: "3" });
    assert.equal(listener.ok, false);
    if (!listener.ok) assert.equal(listener.status, 403);
    const signedOut = authorizeChartDelete({ signedIn: false, role: null, chartId: "3" });
    assert.equal(signedOut.ok, false);
    if (!signedOut.ok) assert.equal(signedOut.status, 401);
    const ok = authorizeChartDelete({ signedIn: true, role: "admin", chartId: "3" });
    assert.deepEqual(ok, { ok: true, id: 3 });
  });
});

describe("markets titles and descriptions", () => {
  it("strips control and bidi characters and keeps titles short", () => {
    assert.equal(cleanTitle("  hello \n there \u202e"), "hello  there");
    assert.equal(cleanChartCaption(null), "");
    assert.equal(cleanChartCaption(""), "");
    const longTitle = cleanTitle("a".repeat(TITLE_MAX + 1));
    assert.equal(typeof longTitle === "string", false);
    const maxTitle = cleanTitle("a".repeat(TITLE_MAX));
    assert.equal(maxTitle, "a".repeat(TITLE_MAX));
    const blank = cleanTitle(" \n\t ");
    assert.deepEqual(blank, { error: "Add a title." });
    assert.equal(altForTitle(""), ALT_FALLBACK);
    assert.equal(altForTitle("   "), ALT_FALLBACK);
    assert.equal(altForTitle("Payroll"), "Payroll");
  });

  it("allows a description of 2000 characters, keeps line breaks, and rejects a longer one", () => {
    assert.equal(CAPTION_MAX, 2000);
    assert.equal(cleanChartCaption("  hello \n there "), "hello \n there");
    assert.equal(cleanChartCaption("first\r\nsecond\tthird"), "first\nsecond\tthird");
    const atLimit = cleanChartCaption(`  ${"a".repeat(CAPTION_MAX)}  `);
    assert.equal(atLimit, "a".repeat(CAPTION_MAX));
    const over = cleanChartCaption("b".repeat(CAPTION_MAX + 1));
    assert.deepEqual(over, {
      error: `Descriptions need to be ${CAPTION_MAX} characters or fewer.`,
    });
    const huge = cleanChartCaption("c".repeat(CAPTION_MAX * 4 + 1));
    assert.deepEqual(huge, {
      error: `Descriptions need to be ${CAPTION_MAX} characters or fewer.`,
    });
    assert.deepEqual(cleanChartCaption(12), { error: "Description needs to be text." });
    const multiline = cleanChartCaption("line one\nline two");
    assert.equal(multiline, "line one\nline two");
  });
});

describe("markets position", () => {
  it("inserts at 1, the middle, or the end, and clamps a number past count + 1", () => {
    const ids = [2, 5, 9];
    const blank = parseChartPosition("  ", { allowBlank: true });
    assert.deepEqual(blank, { ok: true, position: null });
    assert.deepEqual(insertChartOrder(ids, 7, null), [2, 5, 9, 7]);
    assert.deepEqual(insertChartOrder(ids, 7, 1), [7, 2, 5, 9]);
    assert.deepEqual(insertChartOrder(ids, 7, 2), [2, 7, 5, 9]);
    assert.deepEqual(insertChartOrder(ids, 7, ids.length + 1), [2, 5, 9, 7]);
    assert.deepEqual(insertChartOrder(ids, 7, 99), [2, 5, 9, 7]);
    assert.deepEqual(insertChartOrder(ids, 7, 0), [7, 2, 5, 9]);
    assert.deepEqual(insertChartOrder([], 7, null), [7]);
    assert.deepEqual(densePositions(insertChartOrder(ids, 7, 2) ?? []), [
      { id: 2, position: 1 },
      { id: 7, position: 2 },
      { id: 5, position: 3 },
      { id: 9, position: 4 },
    ]);
  });

  it("moves to a position, clamps out of range, and leaves the same slot alone", () => {
    const ids = [1, 2, 3, 4, 5];
    assert.deepEqual(moveChartOrder(ids, 5, 2), { ids: [1, 5, 2, 3, 4], changed: true });
    assert.deepEqual(moveChartOrder(ids, 2, 4), { ids: [1, 3, 4, 2, 5], changed: true });
    assert.deepEqual(moveChartOrder(ids, 1, 1), { ids: [1, 2, 3, 4, 5], changed: false });
    assert.deepEqual(moveChartOrder(ids, 5, 5), { ids: [1, 2, 3, 4, 5], changed: false });
    assert.deepEqual(moveChartOrder(ids, 5, 99), { ids: [1, 2, 3, 4, 5], changed: false });
    assert.deepEqual(moveChartOrder(ids, 1, 0), { ids: [1, 2, 3, 4, 5], changed: false });
    assert.deepEqual(moveChartOrder(ids, 2, 99), { ids: [1, 3, 4, 5, 2], changed: true });
    assert.equal(moveChartOrder(ids, 9, 1), null);
    assert.deepEqual(movedChartIds(ids, 5, "earlier"), [1, 2, 3, 5, 4]);
    assert.equal(movedChartIds(ids, 1, "earlier"), null);
    assert.equal(movedChartIds(ids, 5, "later"), null);

    assert.deepEqual(parseChartPosition(2), { ok: true, position: 2 });
    assert.deepEqual(parseChartPosition("99"), { ok: true, position: 99 });
    for (const raw of [1.5, "1.5", "2.0", "01", "abc", ""]) {
      const parsed = parseChartPosition(raw);
      assert.equal(parsed.ok, false, String(raw));
      if (!parsed.ok) assert.equal(parsed.error, CHART_POSITION_ERROR);
    }
  });

  it("deletes a chart and compacts the remaining positions to 1..n", () => {
    const ids = [4, 9, 2, 8];
    const withoutMiddle = orderAfterDelete(ids, 9);
    assert.deepEqual(withoutMiddle, [4, 2, 8]);
    assert.deepEqual(densePositions(withoutMiddle ?? []), [
      { id: 4, position: 1 },
      { id: 2, position: 2 },
      { id: 8, position: 3 },
    ]);
    const withoutFirst = orderAfterDelete(ids, 4);
    assert.deepEqual(
      densePositions(withoutFirst ?? []).map((row) => row.position),
      [1, 2, 3],
    );
    const withoutLast = orderAfterDelete(ids, 8);
    assert.deepEqual(densePositions(withoutLast ?? []), [
      { id: 4, position: 1 },
      { id: 9, position: 2 },
      { id: 2, position: 3 },
    ]);
    assert.equal(orderAfterDelete(ids, 3), null);
    assert.deepEqual(densePositions(orderAfterDelete([7], 7) ?? []), []);

    const inserted = insertChartOrder([1, 2, 3], 9, 2);
    assert.deepEqual(inserted, [1, 9, 2, 3]);
    const moved = moveChartOrder(inserted ?? [], 9, 99);
    assert.deepEqual(moved, { ids: [1, 2, 3, 9], changed: true });
    const left = orderAfterDelete(moved?.ids ?? [], 2);
    assert.deepEqual(densePositions(left ?? []), [
      { id: 1, position: 1 },
      { id: 3, position: 2 },
      { id: 9, position: 3 },
    ]);
  });
});

describe("markets page", () => {
  const chart = {
    id: 1,
    src: `https://${HOST}/markets/2026-12/${"c".repeat(32)}.png`,
    title: "Cumulative SA Total non farm",
    alt: "Cumulative SA Total non farm",
    caption: "2026",
    width: 1785,
    height: 1028,
  };

  it("renders a landscape chart in its own ratio, with no fixed frame", () => {
    const model = marketsPageModel({
      rows: [chart],
      signedIn: false,
      role: null,
      blobHost: HOST,
    });
    assert.equal(model.canManage, false);
    const html = renderMarketSpread(model.charts);
    assert.match(html, /data-testid="market-chart"/);
    assert.match(html, /class="markets-frame"/);
    assert.match(html, /width="1785"/);
    assert.match(html, /height="1028"/);
    assert.match(html, /style="aspect-ratio: 1785 \/ 1028"/);
    assert.match(html, /Cumulative SA Total non farm/);
    assert.match(html, /class="markets-caption"/);
    assert.match(html, />2026</);
    const described = renderMarketSpread([
      { ...model.charts[0]!, caption: "line one\nline <two> & three" },
    ]);
    assert.match(described, /class="markets-caption"/);
    assert.match(described, /line one\nline &lt;two&gt; &amp; three/);
    assert.doesNotMatch(described, /<two>/);
    assert.doesNotMatch(html, /aspect-ratio:\s*2\s*\/\s*3/);
    assert.doesNotMatch(html, /aspect-ratio:\s*16\s*\/\s*9/);
    assert.doesNotMatch(html, /comic-panel|comic-page|media-shot|column-count/);
    assert.doesNotMatch(html, /type="file"|Add a chart|Delete/);
  });

  it("stacks charts in order and escapes titles", () => {
    const second = {
      id: 2,
      src: `/markets/uploads/${"d".repeat(32)}.png`,
      title: `"><script>alert(1)</script>`,
      alt: `"><script>alert(1)</script>`,
      caption: "",
      width: 800,
      height: 600,
    };
    const model = marketsPageModel({
      rows: [
        { id: 9, src: "https://evil.example/a.png", title: "nope", alt: "nope", caption: "" },
        chart,
        second,
      ],
      signedIn: true,
      role: "listener",
      blobHost: HOST,
    });
    assert.equal(model.canManage, false);
    assert.deepEqual(
      model.charts.map((item) => item.id),
      ["1", "2"],
    );
    const html = renderMarketSpread(model.charts);
    assert.doesNotMatch(html, /evil\.example|<script>/);
    assert.match(html, /&lt;script&gt;/);
    const unsized = renderMarketSpread([
      {
        id: "8",
        src: `/markets/uploads/${"e".repeat(32)}.png`,
        title: "Plain",
        alt: "Plain",
        caption: "",
      },
    ]);
    assert.doesNotMatch(unsized, /aspect-ratio|width=|height=/);
    const admin = marketsPageModel({
      rows: [chart],
      signedIn: true,
      role: "admin",
      blobHost: HOST,
    });
    assert.equal(admin.canManage, true);
  });

  it("uses the tile art until a chart exists, then the first chart", () => {
    const empty = marketsPageModel({
      rows: [],
      signedIn: false,
      role: null,
      blobHost: null,
    });
    assert.deepEqual(empty.charts, []);
    const head = marketsHeadMeta(null);
    assert.equal(MARKETS_TITLE, "Markets");
    assert.equal(MARKETS_PAGE_TITLE, "Markets · SpaceBat");
    assert.equal(MARKETS_DESCRIPTION, MARKETS_INTRO);
    assert.equal(MARKETS_EMPTY, "No charts yet.");
    assert.ok(
      head.meta.some(
        (tag) =>
          "name" in tag &&
          tag.name === "spacebat:og-image" &&
          tag.content === MARKETS_SHARE_FALLBACK.src,
      ),
    );
    const replaced = marketsHeadMeta({ src: chart.src, width: 1785, height: 1028 });
    assert.ok(
      replaced.meta.some(
        (tag) => "name" in tag && tag.name === "spacebat:og-image" && tag.content === chart.src,
      ),
    );
    assert.ok(
      replaced.meta.some(
        (tag) => "name" in tag && tag.name === "spacebat:og-image:width" && tag.content === "1785",
      ),
    );
    assert.ok(
      replaced.meta.some(
        (tag) => "name" in tag && tag.name === "spacebat:og-url" && tag.content === MARKETS_URL,
      ),
    );
  });

  it("keeps the public frame on the image ratio and leaves comic and movie frames alone", () => {
    const css = readFileSync(join(root, "src/styles.css"), "utf8");
    const markets = css.slice(css.indexOf(".markets-page"));
    const frameImg = markets.slice(markets.indexOf(".markets-frame img"));
    const frameBlock = frameImg.slice(0, frameImg.indexOf("}")).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.match(frameBlock, /width:\s*calc\(100% - 12px\)/);
    assert.match(frameBlock, /height:\s*auto/);
    assert.match(frameBlock, /max-height:\s*none/);
    assert.match(frameBlock, /box-sizing:\s*content-box/);
    assert.match(frameBlock, /background:\s*transparent/);
    assert.doesNotMatch(frameBlock, /aspect-ratio/);
    const captionCss = markets.slice(markets.indexOf(".markets-caption"));
    const captionBlock = captionCss.slice(0, captionCss.indexOf("}"));
    assert.match(captionBlock, /white-space:\s*pre-line/);
    assert.doesNotMatch(markets, /aspect-ratio:\s*2\s*\/\s*3/);
    assert.doesNotMatch(markets, /aspect-ratio:\s*16\s*\/\s*9/);
    assert.match(css, /\.media-shot\s*\{[^}]*aspect-ratio:\s*2\s*\/\s*3/);
    assert.match(css, /\.comic-page\s+\.comic-panel\s+img\s*\{[^}]*max-height:\s*none/);
    assert.match(css, /\.comic-page\s*\{[^}]*column-count:\s*1/);
  });

  it("adds the page, the crew link, and the sitemap entry without a header item", () => {
    const page = readFileSync(join(root, "src/routes/markets.tsx"), "utf8");
    const admin = readFileSync(join(root, "src/routes/admin.markets.tsx"), "utf8");
    const index = readFileSync(join(root, "src/routes/admin.index.tsx"), "utf8");
    const footer = readFileSync(join(root, "src/components/site-footer.tsx"), "utf8");
    const header = readFileSync(join(root, "src/components/site-header.tsx"), "utf8");
    const sitemap = readFileSync(join(root, "public/sitemap.xml"), "utf8");
    const migration = readFileSync(join(root, "migrations/0021_market_chart.sql"), "utf8");
    assert.match(page, /No charts yet|MARKETS_EMPTY/);
    assert.match(page, /Edit markets/);
    assert.match(page, /to="\/admin\/markets"/);
    assert.match(admin, /!data\.canManage/);
    assert.match(admin, /Crew only/);
    assert.match(admin, /MarketsDesk/);
    assert.match(index, /to="\/admin\/markets"/);
    assert.match(footer, /to="\/markets"/);
    assert.match(footer, /Politics/);
    assert.doesNotMatch(footer, /to="\/politics"/);
    assert.doesNotMatch(header, /\/markets/);
    assert.match(sitemap, /https:\/\/www\.spacebatshow\.net\/markets/);
    const statements = migration
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");
    assert.match(statements, /create table if not exists market_chart/i);
    assert.match(statements, /market_chart_sort_idx/);
    assert.doesNotMatch(statements, /memorabilia|tech_product|media_|alter table|\binsert\b/i);
    assert.doesNotMatch(statements, /add column if not exists/i);
  });
});
