/**
 * Analytics persistence and summary queries. Callers pass a SQL runner so
 * tests can use an in-memory database without booting the app pool.
 */

import { createHash } from "node:crypto";
import {
  ANALYTICS_TOP_LIMIT,
  analyticsDay,
  clampDurationMs,
  classifyClick,
  coarseUaFamily,
  normalizeReferrer,
  rangeBounds,
  type AnalyticsRange,
  type ClickPayload,
  type DurationPayload,
  type VisitPayload,
} from "./analytics.ts";

export type AnalyticsSql = {
  <T = Record<string, unknown>>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T[]>;
};

export type PeriodTotals = {
  visitors: number;
  pageViews: number;
  clicks: number;
  avgDurationMs: number | null;
};

export type TopPage = {
  path: string;
  pageViews: number;
  visitors: number;
  avgDurationMs: number | null;
};

export type TopClick = {
  href: string;
  label: string;
  category: string;
  clicks: number;
};

export type TopReferrer = {
  host: string;
  visits: number;
  visitors: number;
};

export type DailyPoint = {
  day: string;
  pageViews: number;
  visitors: number;
  clicks: number;
};

export type AnalyticsPeriod = PeriodTotals & {
  topPages: TopPage[];
  topClicks: TopClick[];
  topReferrers: TopReferrer[];
  daily: DailyPoint[];
};

export type AnalyticsSummary = {
  range: AnalyticsRange;
  day: string;
  current: AnalyticsPeriod;
  prior: AnalyticsPeriod | null;
};

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function avgMs(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(n);
}

export function analyticsSalt(day: string, secret?: string | null): string {
  const base = secret?.trim() || "spacebat-analytics";
  return `${day}|${base}`;
}

export function visitorHash(input: {
  day: string;
  dailyToken: string;
  userAgent?: string | null;
  secret?: string | null;
}): string {
  const salt = analyticsSalt(input.day, input.secret);
  const family = coarseUaFamily(input.userAgent);
  return createHash("sha256")
    .update(`${salt}|${input.dailyToken}|${family}`)
    .digest("hex")
    .slice(0, 32);
}

export async function insertVisit(
  sql: AnalyticsSql,
  payload: VisitPayload,
  input: { userAgent?: string | null; requestHost?: string | null; secret?: string | null; now?: Date },
): Promise<number | null> {
  const day = analyticsDay(input.now);
  const hash = visitorHash({
    day,
    dailyToken: payload.dailyToken,
    userAgent: input.userAgent,
    secret: input.secret,
  });
  const referrer = normalizeReferrer(payload.referrer, input.requestHost);
  const rows = await sql<{ id: number | string | bigint }>`
    insert into analytics_visit (visitor_hash, session_id, path, referrer_host, referrer_url, duration_ms, day)
    values (${hash}, ${payload.sessionId}, ${payload.path}, ${referrer.host}, ${referrer.url}, ${null}, ${day})
    returning id
  `;
  const id = Number(rows[0]?.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function insertClick(
  sql: AnalyticsSql,
  payload: ClickPayload,
  input: { userAgent?: string | null; requestHost?: string | null; secret?: string | null; now?: Date },
): Promise<boolean> {
  const classified = classifyClick({
    href: payload.href,
    inNav: payload.inNav,
    requestHost: input.requestHost,
  });
  if (!classified) return false;
  const day = analyticsDay(input.now);
  const hash = visitorHash({
    day,
    dailyToken: payload.dailyToken,
    userAgent: input.userAgent,
    secret: input.secret,
  });
  const label = payload.label || classified.href;
  await sql`
    insert into analytics_click (visitor_hash, session_id, path, target_href, target_label, category, day)
    values (${hash}, ${payload.sessionId}, ${payload.path}, ${classified.href}, ${label.slice(0, 120)}, ${classified.category}, ${day})
  `;
  return true;
}

export async function updateVisitDuration(sql: AnalyticsSql, payload: DurationPayload): Promise<boolean> {
  const durationMs = clampDurationMs(payload.durationMs);
  if (durationMs == null) return false;
  const rows = await sql<{ id: number }>`
    update analytics_visit
    set duration_ms = case
      when duration_ms is null or duration_ms < ${durationMs} then ${durationMs}
      else duration_ms
    end
    where id = ${payload.visitId} and session_id = ${payload.sessionId}
    returning id
  `;
  return rows.length > 0;
}

async function periodTotals(
  sql: AnalyticsSql,
  start: string | null,
  end: string,
): Promise<PeriodTotals> {
  const visits = start
    ? await sql<{ views: unknown; visitors: unknown; avg_ms: unknown }>`
        select count(*) as views,
               count(distinct visitor_hash) as visitors,
               avg(duration_ms) as avg_ms
        from analytics_visit
        where day >= ${start} and day <= ${end}
      `
    : await sql<{ views: unknown; visitors: unknown; avg_ms: unknown }>`
        select count(*) as views,
               count(distinct visitor_hash) as visitors,
               avg(duration_ms) as avg_ms
        from analytics_visit
        where day <= ${end}
      `;
  const clicks = start
    ? await sql<{ n: unknown }>`
        select count(*) as n from analytics_click
        where day >= ${start} and day <= ${end}
      `
    : await sql<{ n: unknown }>`
        select count(*) as n from analytics_click
        where day <= ${end}
      `;
  return {
    visitors: num(visits[0]?.visitors),
    pageViews: num(visits[0]?.views),
    clicks: num(clicks[0]?.n),
    avgDurationMs: avgMs(visits[0]?.avg_ms),
  };
}

async function topPages(sql: AnalyticsSql, start: string | null, end: string): Promise<TopPage[]> {
  const rows = start
    ? await sql<{ path: string; views: unknown; visitors: unknown; avg_ms: unknown }>`
        select path,
               count(*) as views,
               count(distinct visitor_hash) as visitors,
               avg(duration_ms) as avg_ms
        from analytics_visit
        where day >= ${start} and day <= ${end}
        group by path
        order by views desc, path asc
        limit ${ANALYTICS_TOP_LIMIT}
      `
    : await sql<{ path: string; views: unknown; visitors: unknown; avg_ms: unknown }>`
        select path,
               count(*) as views,
               count(distinct visitor_hash) as visitors,
               avg(duration_ms) as avg_ms
        from analytics_visit
        where day <= ${end}
        group by path
        order by views desc, path asc
        limit ${ANALYTICS_TOP_LIMIT}
      `;
  return rows.map((row) => ({
    path: row.path,
    pageViews: num(row.views),
    visitors: num(row.visitors),
    avgDurationMs: avgMs(row.avg_ms),
  }));
}

async function topClicks(sql: AnalyticsSql, start: string | null, end: string): Promise<TopClick[]> {
  const rows = start
    ? await sql<{ href: string; label: string; category: string; n: unknown }>`
        select target_href as href,
               max(target_label) as label,
               max(category) as category,
               count(*) as n
        from analytics_click
        where day >= ${start} and day <= ${end}
        group by target_href
        order by n desc, href asc
        limit ${ANALYTICS_TOP_LIMIT}
      `
    : await sql<{ href: string; label: string; category: string; n: unknown }>`
        select target_href as href,
               max(target_label) as label,
               max(category) as category,
               count(*) as n
        from analytics_click
        where day <= ${end}
        group by target_href
        order by n desc, href asc
        limit ${ANALYTICS_TOP_LIMIT}
      `;
  return rows.map((row) => ({
    href: row.href,
    label: row.label || row.href,
    category: row.category,
    clicks: num(row.n),
  }));
}

async function topReferrers(
  sql: AnalyticsSql,
  start: string | null,
  end: string,
): Promise<TopReferrer[]> {
  const rows = start
    ? await sql<{ host: string | null; visits: unknown; visitors: unknown }>`
        select referrer_host as host,
               count(*) as visits,
               count(distinct visitor_hash) as visitors
        from analytics_visit
        where day >= ${start} and day <= ${end}
        group by referrer_host
        order by visits desc, host asc
        limit ${ANALYTICS_TOP_LIMIT}
      `
    : await sql<{ host: string | null; visits: unknown; visitors: unknown }>`
        select referrer_host as host,
               count(*) as visits,
               count(distinct visitor_hash) as visitors
        from analytics_visit
        where day <= ${end}
        group by referrer_host
        order by visits desc, host asc
        limit ${ANALYTICS_TOP_LIMIT}
      `;
  return rows.map((row) => ({
    host: row.host && row.host.trim() ? row.host : "Direct",
    visits: num(row.visits),
    visitors: num(row.visitors),
  }));
}

async function dailyTrend(
  sql: AnalyticsSql,
  start: string | null,
  end: string,
): Promise<DailyPoint[]> {
  const trendStart = start ?? addFallbackStart(end);
  const visits = await sql<{ day: string; views: unknown; visitors: unknown }>`
    select day, count(*) as views, count(distinct visitor_hash) as visitors
    from analytics_visit
    where day >= ${trendStart} and day <= ${end}
    group by day
    order by day asc
  `;
  const clicks = await sql<{ day: string; n: unknown }>`
    select day, count(*) as n
    from analytics_click
    where day >= ${trendStart} and day <= ${end}
    group by day
    order by day asc
  `;
  const clickByDay = new Map(clicks.map((row) => [String(row.day).slice(0, 10), num(row.n)]));
  const visitByDay = new Map(
    visits.map((row) => [
      String(row.day).slice(0, 10),
      { pageViews: num(row.views), visitors: num(row.visitors) },
    ]),
  );
  const days: DailyPoint[] = [];
  let cursor = trendStart;
  while (cursor <= end) {
    const visit = visitByDay.get(cursor);
    days.push({
      day: cursor,
      pageViews: visit?.pageViews ?? 0,
      visitors: visit?.visitors ?? 0,
      clicks: clickByDay.get(cursor) ?? 0,
    });
    const next = nextDay(cursor);
    if (next === cursor) break;
    cursor = next;
  }
  return days;
}

function nextDay(day: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return day;
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1);
  return new Date(utc).toISOString().slice(0, 10);
}

function addFallbackStart(end: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(end);
  if (!match) return end;
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) - 29);
  return new Date(utc).toISOString().slice(0, 10);
}

async function loadPeriod(
  sql: AnalyticsSql,
  start: string | null,
  end: string,
): Promise<AnalyticsPeriod> {
  const [totals, pages, clicks, referrers, daily] = await Promise.all([
    periodTotals(sql, start, end),
    topPages(sql, start, end),
    topClicks(sql, start, end),
    topReferrers(sql, start, end),
    dailyTrend(sql, start, end),
  ]);
  return { ...totals, topPages: pages, topClicks: clicks, topReferrers: referrers, daily };
}

export async function loadAnalyticsSummary(
  sql: AnalyticsSql,
  range: AnalyticsRange,
  today: string = analyticsDay(),
): Promise<AnalyticsSummary> {
  const bounds = rangeBounds(range, today);
  const current = await loadPeriod(sql, bounds.start, bounds.end);
  const prior =
    bounds.priorStart && bounds.priorEnd
      ? await loadPeriod(sql, bounds.priorStart, bounds.priorEnd)
      : null;
  return { range, day: today, current, prior };
}
