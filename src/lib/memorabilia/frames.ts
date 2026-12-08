import {
  UPLOAD_EMPTY_ERROR,
  UPLOAD_MISMATCH_ERROR,
  UPLOAD_TYPE_ERROR,
  fileExtension,
  isTrustedBlobUrl,
} from "../chat/uploads.ts";

/** Public page. Linked from the Comics tile on the home page. */
export const COLLECTION_PATH = "/comic/collection";

export const COLLECTION_TITLE = "John's Collection: Comic & Movie Collectibles";

/** Document title and og:title. The site name stays on the end. */
export const COLLECTION_PAGE_TITLE = `${COLLECTION_TITLE} · SpaceBat`;

export const COLLECTION_DESCRIPTION =
  "John Mulligan's collection of comic and movie collectibles, one piece per panel. John co-hosts the SpaceBat podcast.";

export const COLLECTION_INTRO =
  "This is John Mulligan's personal collection of comic and movie collectibles. Each panel shows one piece from his shelves. Click any photo to see it full size. John co-hosts the SpaceBat podcast.";

export const COLLECTION_URL = "https://www.spacebatshow.net/comic/collection";

export const CAPTION_MAX = 180;

/** Memorabilia only. Chat pictures stay at 4 MB. */
export const MEMORABILIA_MAX_BYTES = 25 * 1024 * 1024;

export const MEMORABILIA_SIZE_ERROR = "Pictures need to be 25 MB or smaller.";

export const MEMORABILIA_PATH =
  /^memorabilia\/\d{4}-\d{2}\/[a-f0-9]{32}\.(jpg|png|gif|webp|heic|heif)$/;

/**
 * Share card when the wall is empty. The first real frame, including the
 * picture migration 0011 inserts, replaces this.
 */
export const COLLECTION_SHARE_FALLBACK = {
  src: "/memorabilia/frame-01-batman-statue-v2.jpg",
  width: 921,
  height: 1038,
} as const;

export type PublicFrame = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  width?: number;
  height?: number;
  /**
   * 1-based slot in the full collection order (sort_order, then id).
   * Page 2 of 12 starts at 13. Admin Position # uses the same slot.
   */
  position?: number;
};

export type StoredFrame = {
  id: number;
  src: string;
  alt: string;
  caption: string;
  width?: number;
  height?: number;
};

/** Local PGLite uploads, when the chat blob token is not set. */
export const LOCAL_UPLOAD_SRC =
  /^\/memorabilia\/uploads\/[a-f0-9]{32}\.(jpg|png|gif|webp|heic|heif)$/;

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "gif", "webp", "heic", "heif"]);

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

export class MemorabiliaHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "MemorabiliaHttpError";
    this.status = status;
  }
}

/**
 * Same crew check as /admin: a signed-in account whose member_profile.role
 * is admin. Signed-out and listener accounts are refused before any write.
 */
export function memorabiliaAdminDecision(input: {
  signedIn: boolean;
  role: string | null | undefined;
}): { ok: true } | { ok: false; status: 401 | 403; error: string } {
  if (!input.signedIn) return { ok: false, status: 401, error: "Unauthorized" };
  if (input.role !== "admin") return { ok: false, status: 403, error: "Crew only." };
  return { ok: true };
}

export function cleanCaption(raw: unknown): string | { error: string } {
  if (raw == null) return "";
  if (typeof raw !== "string") return { error: "Caption needs to be text." };
  if (raw.length > 1_000) {
    return { error: `Captions need to be ${CAPTION_MAX} characters or fewer.` };
  }
  let cleaned = "";
  for (const char of raw) {
    const code = char.codePointAt(0) ?? 0;
    const control = code <= 31 || code === 127;
    const bidi = (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
    if (!control && !bidi) cleaned += char;
  }
  const trimmed = cleaned.trim();
  if (trimmed.length > CAPTION_MAX) {
    return { error: `Captions need to be ${CAPTION_MAX} characters or fewer.` };
  }
  return trimmed;
}

export function altForUpload(caption: string): string {
  return caption || "A piece from John Mulligan's collection of comic and movie collectibles.";
}

function sniffHeic(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  if (bytes[4] !== 0x66 || bytes[5] !== 0x74 || bytes[6] !== 0x79 || bytes[7] !== 0x70)
    return false;
  const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  return [
    "heic",
    "heix",
    "hevc",
    "hevx",
    "heim",
    "heis",
    "hevm",
    "hevs",
    "mif1",
    "mif2",
    "msf1",
  ].includes(brand);
}

export function sniffMemorabiliaImage(
  bytes: Uint8Array,
): { contentType: string; extension: "jpg" | "png" | "gif" | "webp" | "heic" } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: "image/jpeg", extension: "jpg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { contentType: "image/png", extension: "png" };
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { contentType: "image/gif", extension: "gif" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { contentType: "image/webp", extension: "webp" };
  }
  if (sniffHeic(bytes)) return { contentType: "image/heic", extension: "heic" };
  return null;
}

export type ImageDecision =
  | { ok: true; contentType: string; extension: "jpg" | "png" | "gif" | "webp" | "heic" }
  | { ok: false; error: string };

export function classifyMemorabiliaImage(
  name: string,
  contentType: string,
  bytes: Uint8Array,
): ImageDecision {
  if (bytes.byteLength <= 0) return { ok: false, error: UPLOAD_EMPTY_ERROR };
  if (bytes.byteLength > MEMORABILIA_MAX_BYTES) return { ok: false, error: MEMORABILIA_SIZE_ERROR };
  const sniffed = sniffMemorabiliaImage(bytes);
  if (!sniffed) return { ok: false, error: UPLOAD_TYPE_ERROR };
  const extension = fileExtension(name);
  if (extension && !IMAGE_EXTENSIONS.has(extension)) {
    return { ok: false, error: UPLOAD_TYPE_ERROR };
  }
  const extensionOk =
    !extension ||
    extension === sniffed.extension ||
    (sniffed.extension === "jpg" && extension === "jpeg") ||
    (sniffed.extension === "heic" && extension === "heif");
  if (!extensionOk) return { ok: false, error: UPLOAD_MISMATCH_ERROR };
  const declared = contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  const declaredOk =
    !declared ||
    declared === "application/octet-stream" ||
    declared === sniffed.contentType ||
    (sniffed.extension === "heic" &&
      (declared === "image/heif" ||
        declared === "image/heic-sequence" ||
        declared === "image/heif-sequence"));
  if (!declaredOk) return { ok: false, error: UPLOAD_MISMATCH_ERROR };
  return { ok: true, contentType: sniffed.contentType, extension: sniffed.extension };
}

export function normalizeMemorabiliaType(name: string, contentType: string): string {
  const declared = contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  if (declared === "image/jpg") return "image/jpeg";
  if (TOKEN_TYPES[declared]) return declared;
  const extension = fileExtension(name);
  if (
    (declared === "" || declared === "application/octet-stream") &&
    (extension === "heic" || extension === "heif")
  ) {
    return "image/heic";
  }
  if (
    (declared === "" || declared === "application/octet-stream") &&
    (extension === "jpg" || extension === "jpeg")
  ) {
    return "image/jpeg";
  }
  if ((declared === "" || declared === "application/octet-stream") && extension === "png") {
    return "image/png";
  }
  if ((declared === "" || declared === "application/octet-stream") && extension === "webp") {
    return "image/webp";
  }
  if ((declared === "" || declared === "application/octet-stream") && extension === "gif") {
    return "image/gif";
  }
  return declared;
}

/**
 * Decision for the blob client-token route. Signed-out callers are 401.
 * Listeners are 403. Images only, and the blob cap is 25 MB.
 */
export function memorabiliaTokenDecision(input: {
  signedIn: boolean;
  role: string | null | undefined;
  name: string;
  contentType: string;
  size: number;
  pathname: string;
}):
  | { ok: true; contentType: string; maximumSizeInBytes: number }
  | { ok: false; status: number; error: string } {
  const auth = memorabiliaAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (!Number.isFinite(input.size) || input.size <= 0) {
    return { ok: false, status: 400, error: UPLOAD_EMPTY_ERROR };
  }
  if (input.size > MEMORABILIA_MAX_BYTES) {
    return { ok: false, status: 400, error: MEMORABILIA_SIZE_ERROR };
  }
  if (!MEMORABILIA_PATH.test(input.pathname)) {
    return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  }
  const contentType = normalizeMemorabiliaType(input.name, input.contentType);
  const extensions = TOKEN_TYPES[contentType];
  if (!extensions) return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  const pathExt = fileExtension(input.pathname);
  if (!extensions.includes(pathExt)) {
    return { ok: false, status: 400, error: UPLOAD_MISMATCH_ERROR };
  }
  return { ok: true, contentType, maximumSizeInBytes: MEMORABILIA_MAX_BYTES };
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

/**
 * Guard for the finalize call that writes the frame row. The blob completion
 * webhook cannot reach localhost, so this call is what records the picture.
 */
export function memorabiliaFinalizeDecision(input: {
  signedIn: boolean;
  role: string | null | undefined;
  displayContentType: string;
  displaySize: number;
  originalContentType?: string | null;
  originalSize?: number | null;
}): { ok: true } | { ok: false; status: number; error: string } {
  const auth = memorabiliaAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (!DISPLAYABLE_TYPES.has(baseType(input.displayContentType))) {
    return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  }
  if (!Number.isFinite(input.displaySize) || input.displaySize <= 0) {
    return { ok: false, status: 400, error: UPLOAD_EMPTY_ERROR };
  }
  if (input.displaySize > MEMORABILIA_MAX_BYTES) {
    return { ok: false, status: 400, error: MEMORABILIA_SIZE_ERROR };
  }
  if (input.originalContentType == null && input.originalSize == null) return { ok: true };
  if (!STORED_TYPES.has(baseType(input.originalContentType ?? ""))) {
    return { ok: false, status: 400, error: UPLOAD_TYPE_ERROR };
  }
  const originalSize = input.originalSize ?? 0;
  if (!Number.isFinite(originalSize) || originalSize <= 0 || originalSize > MEMORABILIA_MAX_BYTES) {
    return { ok: false, status: 400, error: MEMORABILIA_SIZE_ERROR };
  }
  return { ok: true };
}

/** Pixel size of a JPEG or PNG. Other types, including HEIC, return null. */
export function imagePixelSize(
  bytes: Uint8Array,
  contentType: string,
): { width: number; height: number } | null {
  const type = contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  if (type === "image/jpeg" || type === "image/jpg") return jpegPixelSize(bytes);
  if (type === "image/png") return pngPixelSize(bytes);
  return null;
}

function jpegPixelSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let index = 2;
  while (index + 9 < bytes.length) {
    if (bytes[index] !== 0xff) return null;
    const marker = bytes[index + 1] ?? 0;
    if (marker === 0xd8 || marker === 0xd9) {
      index += 2;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      index += 2;
      continue;
    }
    const length = ((bytes[index + 2] ?? 0) << 8) + (bytes[index + 3] ?? 0);
    if (length < 2 || index + 2 + length > bytes.length) return null;
    const startOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (startOfFrame) {
      const height = ((bytes[index + 5] ?? 0) << 8) + (bytes[index + 6] ?? 0);
      const width = ((bytes[index + 7] ?? 0) << 8) + (bytes[index + 8] ?? 0);
      if (width <= 0 || height <= 0) return null;
      return { width, height };
    }
    index += 2 + length;
  }
  return null;
}

function pngPixelSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24 || bytes[0] !== 0x89 || bytes[1] !== 0x50) return null;
  const width = readUint32(bytes, 16);
  const height = readUint32(bytes, 20);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) * 0x1000000 +
      ((bytes[offset + 1] ?? 0) << 16) +
      ((bytes[offset + 2] ?? 0) << 8) +
      (bytes[offset + 3] ?? 0)) >>>
    0
  );
}

export function framePixelSize(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 20_000)
    return null;
  return value;
}

export function memorabiliaPathname(extension: string, now = new Date()): string {
  const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const random = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
  return `memorabilia/${month}/${random}.${extension}`;
}

/** Pictures shipped under public/memorabilia, not the local upload folder. */
const STATIC_FRAME_SRC = /^\/memorabilia\/[a-z0-9][a-z0-9.-]*\.(jpg|jpeg|png|gif|webp)$/;

export function isSafeFrameSrc(src: string, blobHost: string | null): boolean {
  if (STATIC_FRAME_SRC.test(src)) return true;
  if (LOCAL_UPLOAD_SRC.test(src)) return true;
  return isTrustedBlobUrl(src, blobHost);
}

/** What to do with the previous file when a frame's picture is replaced. */
export function previousFrameFile(src: string, blobHost: string | null): "blob" | "local" | "keep" {
  if (isTrustedBlobUrl(src, blobHost)) return "blob";
  if (LOCAL_UPLOAD_SRC.test(src)) return "local";
  return "keep";
}

export function assembleFrames(
  rows: readonly StoredFrame[],
  blobHost: string | null,
): PublicFrame[] {
  const frames: PublicFrame[] = [];
  for (const row of rows) {
    if (!Number.isInteger(row.id) || row.id <= 0) continue;
    if (!isSafeFrameSrc(row.src, blobHost)) continue;
    frames.push({
      id: String(row.id),
      src: row.src,
      alt: row.alt || altForUpload(row.caption),
      caption: row.caption,
      width: row.width,
      height: row.height,
    });
  }
  return frames;
}

export function collectionPageModel(input: {
  rows: readonly StoredFrame[];
  signedIn: boolean;
  role: string | null;
  blobHost: string | null;
}): { frames: PublicFrame[]; canManage: boolean } {
  return {
    frames: assembleFrames(input.rows, input.blobHost),
    canManage: memorabiliaAdminDecision({ signedIn: input.signedIn, role: input.role }).ok,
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

/** Page sizes that fill 1, 2, 3, and 4 columns without a short last row. */
export const COLLECTION_PER_OPTIONS = [12, 24, 48, "all"] as const;

export type CollectionPer = (typeof COLLECTION_PER_OPTIONS)[number];

export const COLLECTION_DEFAULT_PER = 12 satisfies CollectionPer;

/** Pause before a caption search writes the URL, so each keystroke is not its own history entry. */
export const COLLECTION_SEARCH_DEBOUNCE_MS = 300;

/** Hard cap before the real page count is known. Larger values still clamp after the count loads. */
const COLLECTION_PAGE_CAP = 100_000;

/** Search params with defaults omitted so `/comic/collection` stays clean. */
export type CollectionSearch = {
  page?: number;
  per?: Exclude<CollectionPer, 12>;
  q?: string;
};

/** Normalized query the loader and the database both see. */
export type CollectionQuery = {
  page: number;
  per: CollectionPer;
  q: string;
};

export type CollectionWindow = {
  page: number;
  pageCount: number;
  pageSize: number;
  offset: number;
  /** 1-based inclusive index in the filtered list. 0 when nothing matches. */
  start: number;
  end: number;
};

export function parseCollectionPer(raw: unknown): CollectionPer {
  if (typeof raw === "string" && raw.trim().toLowerCase() === "all") return "all";
  const text = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : "";
  if (text === "12") return 12;
  if (text === "24") return 24;
  if (text === "48") return 48;
  return COLLECTION_DEFAULT_PER;
}

/** 1-based collection slot. Null when the value is blank or not a whole number. */
export function parseCollectionSlot(raw: unknown): number | null {
  const text =
    typeof raw === "number" && Number.isInteger(raw)
      ? String(raw)
      : typeof raw === "string"
        ? raw.trim()
        : "";
  if (!/^[1-9]\d{0,8}$/.test(text)) return null;
  const slot = Number(text);
  if (!Number.isSafeInteger(slot)) return null;
  return slot;
}

export function parseCollectionPage(raw: unknown): number {
  const text =
    typeof raw === "number" && Number.isFinite(raw)
      ? String(raw)
      : typeof raw === "string"
        ? raw.trim()
        : "";
  if (!/^[1-9]\d*$/.test(text)) return 1;
  const page = Number(text);
  if (!Number.isSafeInteger(page) || page < 1) return 1;
  return Math.min(page, COLLECTION_PAGE_CAP);
}

export function parseCollectionQuery(raw: unknown): string {
  if (typeof raw !== "string") return "";
  let cleaned = "";
  for (const char of raw) {
    const code = char.codePointAt(0) ?? 0;
    const control = code <= 31 || code === 127;
    const bidi = (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
    if (!control && !bidi) cleaned += char;
  }
  return cleaned.trim().slice(0, CAPTION_MAX);
}

export function readCollectionSearch(search: {
  page?: unknown;
  per?: unknown;
  q?: unknown;
}): CollectionQuery {
  return {
    page: parseCollectionPage(search.page),
    per: parseCollectionPer(search.per),
    q: parseCollectionQuery(search.q),
  };
}

export function writeCollectionSearch(query: CollectionQuery): CollectionSearch {
  const normalized = readCollectionSearch(query);
  const search: CollectionSearch = {};
  if (normalized.page > 1) search.page = normalized.page;
  if (normalized.per !== COLLECTION_DEFAULT_PER) search.per = normalized.per;
  if (normalized.q) search.q = normalized.q;
  return search;
}

export function validateCollectionSearch(search: Record<string, unknown>): CollectionSearch {
  return writeCollectionSearch(readCollectionSearch(search));
}

/** Clamp page into range. `per=all` is a single page that holds every match. */
export function resolveCollectionWindow(
  total: number,
  page: number,
  per: CollectionPer,
): CollectionWindow {
  const safeTotal = Number.isInteger(total) && total > 0 ? total : 0;
  const requested = parseCollectionPage(page);
  if (per === "all") {
    return {
      page: 1,
      pageCount: safeTotal > 0 ? 1 : 0,
      pageSize: safeTotal,
      offset: 0,
      start: safeTotal > 0 ? 1 : 0,
      end: safeTotal,
    };
  }
  const pageSize = per;
  const pageCount = safeTotal === 0 ? 0 : Math.ceil(safeTotal / pageSize);
  const clamped = pageCount === 0 ? 1 : Math.min(requested, pageCount);
  const offset = pageCount === 0 ? 0 : (clamped - 1) * pageSize;
  const start = safeTotal === 0 ? 0 : offset + 1;
  const end = safeTotal === 0 ? 0 : Math.min(offset + pageSize, safeTotal);
  return { page: clamped, pageCount, pageSize, offset, start, end };
}

export function collectionShowing(start: number, end: number, total: number): string {
  if (total <= 0 || start <= 0 || end < start) return "Showing 0 of 0";
  return `Showing ${start}-${end} of ${total}`;
}

/** Page that contains a 1-based slot, after clamping to the real page count. */
export function pageForPosition(position: number, per: CollectionPer, total: number): number {
  if (per === "all") return 1;
  if (!Number.isInteger(position) || position < 1) return 1;
  return resolveCollectionWindow(total, Math.ceil(position / per), per).page;
}

/**
 * Keep the first visible match on screen when the page size changes.
 * All jumps to the only page, which still contains that match.
 */
export function pageAfterPerChange(input: {
  page: number;
  from: CollectionPer;
  to: CollectionPer;
  total: number;
}): number {
  if (input.to === "all") return 1;
  const current = resolveCollectionWindow(input.total, input.page, input.from);
  const first = current.start > 0 ? current.start : 1;
  return pageForPosition(first, input.to, input.total);
}

/**
 * Where to land after a crew edit.
 * Reveal follows the frame: its filtered page when the caption still matches,
 * otherwise the full-collection page with the search cleared.
 * Stay keeps the current filter and lets the window clamp.
 */
export function adminCollectionTarget(input: {
  action: "stay" | "reveal";
  per: CollectionPer;
  total: number;
  matchCount: number;
  q: string;
  matchIndex: number | null;
  position: number;
  currentPage: number;
}): { page: number; q: string } {
  if (input.action === "stay") {
    const count = input.q ? input.matchCount : input.total;
    return {
      q: input.q,
      page: resolveCollectionWindow(count, input.currentPage, input.per).page,
    };
  }
  if (input.q && input.matchIndex != null && input.matchIndex >= 1) {
    return {
      q: input.q,
      page: pageForPosition(input.matchIndex, input.per, input.matchCount),
    };
  }
  return {
    q: "",
    page: pageForPosition(input.position, input.per, input.total),
  };
}

/** Compact page list: first, last, and the pages around the current one. */
export function collectionPageNumbers(page: number, pageCount: number): Array<number | "ellipsis"> {
  if (!Number.isInteger(pageCount) || pageCount <= 0) return [];
  const current = Math.min(Math.max(parseCollectionPage(page), 1), pageCount);
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const wanted = [1, pageCount, current - 1, current, current + 1].filter(
    (n) => n >= 1 && n <= pageCount,
  );
  const unique = [...new Set(wanted)].sort((a, b) => a - b);
  const out: Array<number | "ellipsis"> = [];
  let previous = 0;
  for (const n of unique) {
    if (previous > 0 && n - previous > 1) out.push("ellipsis");
    out.push(n);
    previous = n;
  }
  return out;
}

export function captionMatches(caption: string, query: string): boolean {
  const needle = parseCollectionQuery(query).toLowerCase();
  if (!needle) return true;
  return caption.toLowerCase().includes(needle);
}

/**
 * `LIKE` pattern with `!` as the escape character, so a caption search for
 * `100%` does not match every row. Null means "no filter".
 */
export function captionLikePattern(query: string): string | null {
  const needle = parseCollectionQuery(query).toLowerCase();
  if (!needle) return null;
  return `%${needle.replace(/[!%_]/g, (char) => `!${char}`)}%`;
}

const RANKED_FRAMES =
  "select id, url, alt_text, caption, width, height, row_number() over (order by sort_order asc, id asc) as slot from memorabilia_frame";

const RANKED_SLOTS =
  "select id, caption, row_number() over (order by sort_order asc, id asc) as slot from memorabilia_frame";

export function collectionCountSql(): { text: string; params: unknown[] } {
  return { text: "select count(*) as n from memorabilia_frame", params: [] };
}

export function collectionMatchCountSql(like: string): { text: string; params: unknown[] } {
  return {
    text: "select count(*) as n from memorabilia_frame where lower(caption) like $1 escape '!'",
    params: [like],
  };
}

/** One page of frames. `like` null is the unfiltered wall. */
export function collectionSliceSql(input: { like: string | null; limit: number; offset: number }): {
  text: string;
  params: unknown[];
} {
  if (input.like) {
    return {
      text: `select id, url, alt_text, caption, width, height, slot from (${RANKED_FRAMES}) ranked where lower(caption) like $1 escape '!' order by slot asc limit $2 offset $3`,
      params: [input.like, input.limit, input.offset],
    };
  }
  return {
    text: `select id, url, alt_text, caption, width, height, slot from (${RANKED_FRAMES}) ranked order by slot asc limit $1 offset $2`,
    params: [input.limit, input.offset],
  };
}

export function collectionFrameAtSql(position: number): { text: string; params: unknown[] } {
  return {
    text: `select id, caption, slot from (${RANKED_SLOTS}) ranked where slot = $1`,
    params: [position],
  };
}

export function collectionFilteredIndexSql(
  position: number,
  like: string,
): { text: string; params: unknown[] } {
  return {
    text: `select count(*) as n from (${RANKED_SLOTS}) ranked where slot <= $1 and lower(caption) like $2 escape '!'`,
    params: [position, like],
  };
}

export type CollectionSlice<T> = {
  items: Array<T & { position: number }>;
  total: number;
  matchCount: number;
  query: CollectionQuery;
  requestedPage: number;
  window: CollectionWindow;
};

/** In-memory twin of the SQL slice. Positions stay the full-collection slots. */
export function paginateFrames<T extends { caption: string }>(
  frames: readonly T[],
  query: { page?: unknown; per?: unknown; q?: unknown },
): CollectionSlice<T> {
  const normalized = readCollectionSearch(query);
  const placed = frames.map((frame, index) => ({ ...frame, position: index + 1 }));
  const matched = normalized.q
    ? placed.filter((frame) => captionMatches(frame.caption, normalized.q))
    : placed;
  const window = resolveCollectionWindow(matched.length, normalized.page, normalized.per);
  const items = window.end > 0 ? matched.slice(window.offset, window.offset + window.pageSize) : [];
  return {
    items,
    total: frames.length,
    matchCount: matched.length,
    query: normalized,
    requestedPage: normalized.page,
    window,
  };
}

/**
 * Images the browser should fetch immediately.
 * The wall is 1 column, then 2 from 768px. A splash frame spans both columns,
 * so the first row under it is the next frame plus the top of the second column.
 * Without a splash, that row is the first frame and the top of the second column.
 */
export function eagerFrameIndexes(count: number, splash: boolean): number[] {
  if (count <= 0) return [];
  const eager = new Set<number>([0]);
  const start = splash ? 1 : 0;
  const rest = count - start;
  if (splash && start < count) eager.add(start);
  if (rest > 1) {
    const topOfSecond = start + Math.ceil(rest / 2);
    if (topOfSecond < count) eager.add(topOfSecond);
  }
  return [...eager].sort((a, b) => a - b);
}

/** Comic-page markup for one page of the spread. Captions and urls are escaped. */
export function renderComicSpread(frames: readonly PublicFrame[]): string {
  const splash = frames.length > 0 && (frames[0]?.position ?? 1) === 1;
  const eager = new Set(eagerFrameIndexes(frames.length, splash));
  return frames
    .map((frame, index) => {
      const position = frame.position ?? index + 1;
      const isSplash = position === 1;
      const splashClass = isSplash ? " comic-panel-splash" : "";
      const linkClass = isSplash ? "comic-frame-link comic-frame-splash" : "comic-frame-link";
      const width = framePixelSize(frame.width);
      const height = framePixelSize(frame.height);
      const dims =
        width && height
          ? ` width="${width}" height="${height}" style="aspect-ratio: ${width} / ${height}"`
          : "";
      const caption = frame.caption ? escapeHtml(frame.caption) : "";
      const src = escapeHtml(frame.src);
      const loading = eager.has(index) ? "eager" : "lazy";
      return `<a class="${linkClass}" href="${src}" target="_blank" rel="noopener"><figure class="comic-panel${splashClass}" data-position="${position}" data-testid="${position === 1 ? "comic-frame-1" : "comic-frame"}"><img src="${src}" alt="${escapeHtml(frame.alt)}"${dims} loading="${loading}" decoding="async" /><figcaption class="comic-caption"><span class="comic-index">#${position}</span>${caption}</figcaption></figure></a>`;
    })
    .join("");
}

export function collectionHeadMeta(
  first?: { src: string; width?: number; height?: number } | null,
) {
  const src = first?.src || COLLECTION_SHARE_FALLBACK.src;
  const width = first?.src ? first.width : COLLECTION_SHARE_FALLBACK.width;
  const height = first?.src ? first.height : COLLECTION_SHARE_FALLBACK.height;
  const meta: Array<{ title: string } | { name: string; content: string }> = [
    { title: COLLECTION_PAGE_TITLE },
    { name: "description", content: COLLECTION_DESCRIPTION },
    { name: "spacebat:og-title", content: COLLECTION_PAGE_TITLE },
    { name: "spacebat:og-description", content: COLLECTION_DESCRIPTION },
    { name: "spacebat:og-image", content: src },
  ];
  if (width && width > 0) meta.push({ name: "spacebat:og-image:width", content: String(width) });
  if (height && height > 0)
    meta.push({ name: "spacebat:og-image:height", content: String(height) });
  meta.push({ name: "spacebat:og-url", content: COLLECTION_URL });
  return { meta };
}

export type StoredUpload = { url: string; pathname: string };

export async function acceptMemorabiliaUpload(input: {
  signedIn: boolean;
  role: string | null;
  name: string;
  contentType: string;
  bytes: Uint8Array;
  caption: string;
  now?: Date;
  put: (file: {
    pathname: string;
    bytes: Uint8Array;
    contentType: string;
  }) => Promise<StoredUpload>;
}): Promise<
  | { ok: true; url: string; pathname: string; alt: string; caption: string }
  | { ok: false; status: number; error: string }
> {
  const auth = memorabiliaAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  const image = classifyMemorabiliaImage(input.name, input.contentType, input.bytes);
  if (!image.ok) return { ok: false, status: 400, error: image.error };
  const caption = cleanCaption(input.caption);
  if (typeof caption !== "string") return { ok: false, status: 400, error: caption.error };
  const pathname = memorabiliaPathname(image.extension, input.now);
  try {
    const stored = await input.put({
      pathname,
      bytes: input.bytes,
      contentType: image.contentType,
    });
    return {
      ok: true,
      url: stored.url,
      pathname: stored.pathname,
      alt: altForUpload(caption),
      caption,
    };
  } catch (err) {
    if (err instanceof MemorabiliaHttpError) {
      return { ok: false, status: err.status, error: err.message };
    }
    return { ok: false, status: 500, error: "Couldn't store that picture." };
  }
}

export function authorizeFrameDelete(input: {
  signedIn: boolean;
  role: string | null;
  frameId: string;
}): { ok: true; id: number } | { ok: false; status: number; error: string } {
  const auth = memorabiliaAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (!/^[1-9]\d{0,15}$/.test(input.frameId)) {
    return { ok: false, status: 400, error: "That frame isn't on the page." };
  }
  return { ok: true, id: Number(input.frameId) };
}

export function authorizeFrameMove(input: {
  signedIn: boolean;
  role: string | null;
  frameId: string;
  direction: string;
}):
  | { ok: true; id: number; direction: "earlier" | "later" }
  | { ok: false; status: number; error: string } {
  const auth = memorabiliaAdminDecision({ signedIn: input.signedIn, role: input.role });
  if (!auth.ok) return auth;
  if (input.direction !== "earlier" && input.direction !== "later") {
    return { ok: false, status: 400, error: "That frame isn't on the page." };
  }
  const target = authorizeFrameDelete({
    signedIn: true,
    role: "admin",
    frameId: input.frameId,
  });
  if (!target.ok) return target;
  return { ok: true, id: target.id, direction: input.direction };
}

/** New id order, or null when the frame is missing or already at that end. */
export function movedIds(
  ids: readonly number[],
  id: number,
  direction: "earlier" | "later",
): number[] | null {
  const index = ids.indexOf(id);
  if (index < 0) return null;
  const next = direction === "earlier" ? index - 1 : index + 1;
  if (next < 0 || next >= ids.length) return null;
  const copy = ids.slice();
  const item = copy[index];
  if (item == null) return null;
  copy.splice(index, 1);
  copy.splice(next, 0, item);
  return copy;
}

/** Crew copy when Position # is blank, not a whole number, or out of range. */
export function framePositionMessage(max?: number): string {
  if (max == null || !Number.isInteger(max) || max < 1) {
    return "Position # has to be a whole number.";
  }
  return `Position # has to be a whole number from 1 to ${max}.`;
}

/**
 * Position # is the 1-based slot in the current display order.
 * Blank appends when `allowBlank` is set. `max` is the last legal slot:
 * the frame count for a move, or count + 1 for an insert.
 */
export function parseFramePosition(
  raw: unknown,
  options?: { max?: number; allowBlank?: boolean },
): { ok: true; position: number | null } | { ok: false; error: string } {
  const message = framePositionMessage(options?.max);
  if (raw == null || (typeof raw === "string" && raw.trim() === "")) {
    return options?.allowBlank ? { ok: true, position: null } : { ok: false, error: message };
  }
  const text = positionToken(raw);
  if (text == null || !/^(0|[1-9]\d{0,8})$/.test(text)) return { ok: false, error: message };
  const position = Number(text);
  const max = options?.max;
  if (position < 1 || (max != null && position > max)) return { ok: false, error: message };
  return { ok: true, position };
}

function positionToken(raw: unknown): string | null {
  if (typeof raw === "number") {
    if (!Number.isSafeInteger(raw) || raw < 0) return null;
    return String(raw);
  }
  if (typeof raw !== "string") return null;
  return raw.trim();
}

/** Ids after inserting `newId` at a 1-based position. Null when that slot is outside 1..count+1. */
export function orderAfterInsert(
  ids: readonly number[],
  position: number,
  newId: number,
): number[] | null {
  if (!Number.isInteger(position) || position < 1 || position > ids.length + 1) return null;
  if (!Number.isInteger(newId) || newId <= 0 || ids.includes(newId)) return null;
  const next = ids.slice();
  next.splice(position - 1, 0, newId);
  return next;
}

/**
 * Ids after moving `id` to a 1-based position.
 * Null when `id` is missing or the position is outside 1..count.
 * The frame's current position is a no-op (`changed: false`).
 */
export function orderAfterMove(
  ids: readonly number[],
  id: number,
  position: number,
): { ids: number[]; changed: boolean } | null {
  const index = ids.indexOf(id);
  if (index < 0) return null;
  if (!Number.isInteger(position) || position < 1 || position > ids.length) return null;
  if (index === position - 1) return { ids: ids.slice(), changed: false };
  const next = ids.slice();
  const item = next[index];
  if (item == null) return null;
  next.splice(index, 1);
  next.splice(position - 1, 0, item);
  return { ids: next, changed: true };
}
