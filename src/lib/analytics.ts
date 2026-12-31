/**
 * First-party analytics helpers that are safe to import from the browser.
 * Hashing, database writes, and admin session checks live in server modules.
 */

import { nyDateKey } from "./schedule-exceptions.ts";

export const ANALYTICS_PATH_MAX = 180;
export const ANALYTICS_HREF_MAX = 300;
export const ANALYTICS_LABEL_MAX = 120;
export const ANALYTICS_TOKEN_MAX = 80;
export const ANALYTICS_DURATION_MAX_MS = 1_800_000;
export const ANALYTICS_TOP_LIMIT = 12;

export const CLICK_CATEGORIES = ["nav", "episode", "merch", "external", "internal", "other"] as const;
export type ClickCategory = (typeof CLICK_CATEGORIES)[number];

export const ANALYTICS_RANGES = ["7d", "30d", "all"] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

const SITE_HOSTS = new Set(["spacebatshow.net", "www.spacebatshow.net"]);
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const BOT_UA =
  /bot|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|facebot|ia_archiver|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|anthropic|chatgpt|google-inspection|mediapartners|apis-google|duckduckbot|yandex|baidu|sogou|exabot|linkedinbot|twitterbot|applebot|pinterest|redditbot|embedly|quora link preview|whatsapp|telegrambot|discordbot|preview/i;

const EPISODE_HOST =
  /(^|\.)(podcasts\.apple\.com|open\.spotify\.com|podcasters\.spotify\.com|pca\.st|overcast\.fm|pocketcasts\.com|podhome\.fm|feeds\.podhome\.fm|anchor\.fm|music\.amazon\.com)$/i;

const MERCH_HOST = /(^|\.)(shop\.spacebatshow\.net|spacebatshow\.shop)$/i;

const NAV_PATHS = new Set([
  "/",
  "/story",
  "/hosts",
  "/merch",
  "/chat",
  "/account",
  "/podcast",
  "/listen",
  "/subscribe",
  "/movies",
  "/tech",
  "/markets",
]);

export type VisitPayload = {
  type: "visit";
  path: string;
  referrer: string;
  sessionId: string;
  dailyToken: string;
};

export type ClickPayload = {
  type: "click";
  path: string;
  sessionId: string;
  dailyToken: string;
  href: string;
  label: string;
  inNav: boolean;
};

export type DurationPayload = {
  type: "duration";
  visitId: number;
  sessionId: string;
  durationMs: number;
};

export type AnalyticsPayload = VisitPayload | ClickPayload | DurationPayload;

export type ReferrerInfo = {
  host: string | null;
  url: string | null;
};

export function analyticsDay(now: Date = new Date()): string {
  return nyDateKey(now);
}

export function parseAnalyticsRange(value: unknown): AnalyticsRange {
  return value === "30d" || value === "all" ? value : "7d";
}

export function addCalendarDays(day: string, delta: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return day;
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + delta);
  return new Date(utc).toISOString().slice(0, 10);
}

export type RangeBounds = {
  range: AnalyticsRange;
  today: string;
  start: string | null;
  end: string;
  priorStart: string | null;
  priorEnd: string | null;
};

export function rangeBounds(range: AnalyticsRange, today: string = analyticsDay()): RangeBounds {
  if (range === "all") {
    return { range, today, start: null, end: today, priorStart: null, priorEnd: null };
  }
  const days = range === "30d" ? 30 : 7;
  const start = addCalendarDays(today, -(days - 1));
  const priorEnd = addCalendarDays(start, -1);
  const priorStart = addCalendarDays(priorEnd, -(days - 1));
  return { range, today, start, end: today, priorStart, priorEnd };
}

export function isAdminPath(path: string): boolean {
  return path === "/admin" || path.startsWith("/admin/");
}

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  return BOT_UA.test(ua);
}

export function sanitizePath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.split("?")[0]?.split("#")[0]?.trim() ?? "";
  if (!clean.startsWith("/") || clean.startsWith("//")) return null;
  if (clean.length > ANALYTICS_PATH_MAX) return null;
  if (clean.includes("\\") || clean.includes("://")) return null;
  if (isAdminPath(clean) || clean.startsWith("/api/") || clean === "/api") return null;
  return clean;
}

export function sanitizeToken(value: unknown, max = ANALYTICS_TOKEN_MAX): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  if (clean.length < 8 || clean.length > max) return null;
  if (!/^[A-Za-z0-9._:-]+$/.test(clean)) return null;
  return clean;
}

export function clampDurationMs(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 0) return 0;
  if (rounded > ANALYTICS_DURATION_MAX_MS) return ANALYTICS_DURATION_MAX_MS;
  return rounded;
}

export function sanitizeLabel(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, ANALYTICS_LABEL_MAX);
}

function hostnameOf(host: string): string {
  return host.trim().toLowerCase().replace(/\.$/, "");
}

export function normalizeHost(host: string): string {
  const clean = hostnameOf(host);
  return clean.startsWith("www.") ? clean.slice(4) : clean;
}

function isLocalHost(host: string): boolean {
  const clean = hostnameOf(host);
  if (LOCAL_HOSTS.has(clean) || LOCAL_HOSTS.has(normalizeHost(clean))) return true;
  return clean.endsWith(".localhost");
}

function isSiteHost(host: string, requestHost?: string | null): boolean {
  const clean = hostnameOf(host);
  const bare = normalizeHost(clean);
  if (SITE_HOSTS.has(clean) || SITE_HOSTS.has(`www.${bare}`) || bare === "spacebatshow.net") {
    return true;
  }
  if (!requestHost) return false;
  const req = hostnameOf(requestHost.split(":")[0] ?? requestHost);
  return clean === req || bare === normalizeHost(req);
}

function stripUrl(url: URL): string {
  url.username = "";
  url.password = "";
  url.hash = "";
  return url.toString().slice(0, ANALYTICS_HREF_MAX);
}

export function normalizeReferrer(
  raw: unknown,
  requestHost?: string | null,
): ReferrerInfo {
  if (typeof raw !== "string") return { host: null, url: null };
  const trimmed = raw.trim();
  if (!trimmed) return { host: null, url: null };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { host: null, url: null };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { host: null, url: null };
  }
  const host = parsed.hostname;
  if (!host || isLocalHost(host) || isSiteHost(host, requestHost)) {
    return { host: null, url: null };
  }
  return { host: normalizeHost(host), url: stripUrl(parsed) };
}

export function normalizeTargetHref(
  raw: unknown,
  requestHost?: string | null,
): { href: string; external: boolean; path: string | null; host: string | null } | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    const path = trimmed.split("?")[0]?.split("#")[0] ?? trimmed;
    if (path.length > ANALYTICS_HREF_MAX) return null;
    return { href: path.slice(0, ANALYTICS_HREF_MAX), external: false, path, host: null };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed, "https://www.spacebatshow.net");
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  const host = parsed.hostname;
  const internal = !host || isLocalHost(host) || isSiteHost(host, requestHost);
  if (internal) {
    const path = parsed.pathname || "/";
    return {
      href: path.slice(0, ANALYTICS_HREF_MAX),
      external: false,
      path,
      host: null,
    };
  }
  return {
    href: stripUrl(parsed),
    external: true,
    path: null,
    host: normalizeHost(host),
  };
}

function pathCategory(path: string): ClickCategory | null {
  if (path === "/merch" || path.startsWith("/merch/")) return "merch";
  if (
    path === "/podcast" ||
    path.startsWith("/podcast/") ||
    path === "/episodes" ||
    path.startsWith("/episodes/") ||
    path === "/listen" ||
    path === "/subscribe"
  ) {
    return "episode";
  }
  return null;
}

export function classifyClick(input: {
  href: unknown;
  inNav?: unknown;
  requestHost?: string | null;
}): { href: string; category: ClickCategory } | null {
  const target = normalizeTargetHref(input.href, input.requestHost);
  if (!target) return null;
  const inNav = input.inNav === true;
  if (target.path) {
    const special = pathCategory(target.path);
    if (special) return { href: target.href, category: special };
    if (inNav || NAV_PATHS.has(target.path)) return { href: target.href, category: "nav" };
    return { href: target.href, category: "internal" };
  }
  if (target.host && EPISODE_HOST.test(target.host)) {
    return { href: target.href, category: "episode" };
  }
  if (target.host && MERCH_HOST.test(target.host)) {
    return { href: target.href, category: "merch" };
  }
  if (target.external) return { href: target.href, category: inNav ? "nav" : "external" };
  return { href: target.href, category: "other" };
}

export function coarseUaFamily(ua: string | null | undefined): string {
  if (!ua) return "unknown";
  if (/mobile|android|iphone|ipad/i.test(ua)) return "mobile";
  return "desktop";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function parseAnalyticsPayload(value: unknown): AnalyticsPayload | null {
  const body = asRecord(value);
  if (!body) return null;
  const type = body.type;
  if (type === "visit") {
    const path = sanitizePath(body.path);
    const sessionId = sanitizeToken(body.sessionId);
    const dailyToken = sanitizeToken(body.dailyToken);
    if (!path || !sessionId || !dailyToken) return null;
    const referrer = typeof body.referrer === "string" ? body.referrer.slice(0, 500) : "";
    return { type, path, referrer, sessionId, dailyToken };
  }
  if (type === "click") {
    const path = sanitizePath(body.path);
    const sessionId = sanitizeToken(body.sessionId);
    const dailyToken = sanitizeToken(body.dailyToken);
    if (!path || !sessionId || !dailyToken) return null;
    if (typeof body.href !== "string" || !body.href.trim()) return null;
    return {
      type,
      path,
      sessionId,
      dailyToken,
      href: body.href.trim().slice(0, 2000),
      label: sanitizeLabel(body.label),
      inNav: body.inNav === true,
    };
  }
  if (type === "duration") {
    const sessionId = sanitizeToken(body.sessionId);
    const durationMs = clampDurationMs(body.durationMs);
    const visitId = typeof body.visitId === "number" ? body.visitId : Number(body.visitId);
    if (!sessionId || durationMs == null) return null;
    if (!Number.isInteger(visitId) || visitId <= 0) return null;
    return { type, visitId, sessionId, durationMs };
  }
  return null;
}

export function formatDurationMs(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return "0s";
  const total = Math.round(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes <= 0) return `${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

export function periodDelta(current: number, prior: number | null | undefined): number | null {
  if (prior == null) return null;
  if (prior === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - prior) / prior) * 100);
}

export type AnalyticsAccess = "ok" | "unauthenticated" | "forbidden";

export function analyticsAccess(
  session: { id: string } | null | undefined,
  role: string | null | undefined,
): AnalyticsAccess {
  if (!session?.id) return "unauthenticated";
  if (role !== "admin") return "forbidden";
  return "ok";
}

export function analyticsStatus(access: AnalyticsAccess): number {
  if (access === "unauthenticated") return 401;
  if (access === "forbidden") return 403;
  return 200;
}
