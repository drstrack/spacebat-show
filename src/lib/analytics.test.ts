import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { createClient, type Client } from "@libsql/client";
import {
  analyticsAccess,
  analyticsStatus,
  clampDurationMs,
  classifyClick,
  formatDurationMs,
  isAdminPath,
  isBotUserAgent,
  normalizeReferrer,
  parseAnalyticsPayload,
  parseAnalyticsRange,
  rangeBounds,
  sanitizePath,
} from "./analytics.ts";
import {
  insertClick,
  insertVisit,
  loadAnalyticsSummary,
  updateVisitDuration,
  visitorHash,
  type AnalyticsSql,
} from "./analytics-store.ts";
import { bindLibsql } from "./sql-bind.ts";
import { bootstrapSqliteSchema, sqlStatements, toSqlite } from "./sqlite-migrate.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function memory(): Client {
  return createClient({ url: ":memory:" });
}

function toSql(client: Client): AnalyticsSql {
  const sql = (async <T = Record<string, unknown>>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T[]> => {
    let text = strings[0] ?? "";
    for (let i = 0; i < values.length; i += 1) text += `$${i + 1}${strings[i + 1] ?? ""}`;
    const bound = bindLibsql(text, values);
    const result = await client.execute({ sql: bound.sql, args: bound.args });
    return result.rows as unknown as T[];
  }) as AnalyticsSql;
  return sql;
}

async function applyAnalyticsSchema(client: Client): Promise<void> {
  const auth = readFileSync(join(root, "migrations/0001_auth.sql"), "utf8");
  const members = readFileSync(join(root, "migrations/0002_members.sql"), "utf8");
  const analytics = readFileSync(join(root, "migrations/0026_site_analytics.sql"), "utf8");
  await bootstrapSqliteSchema(client, [
    { name: "0001_auth.sql", sql: auth },
    { name: "0002_members.sql", sql: members },
    { name: "0026_site_analytics.sql", sql: analytics },
  ]);
}

describe("analytics payload validation", () => {
  it("accepts a bounded visit and rejects admin paths and junk", () => {
    const visit = parseAnalyticsPayload({
      type: "visit",
      path: "/podcast?x=1",
      referrer: "https://news.ycombinator.com/item?id=1",
      sessionId: "sess-123456",
      dailyToken: "day-12345678",
    });
    assert.equal(visit?.type, "visit");
    if (visit?.type === "visit") assert.equal(visit.path, "/podcast");

    assert.equal(
      parseAnalyticsPayload({
        type: "visit",
        path: "/admin",
        sessionId: "sess-123456",
        dailyToken: "day-12345678",
      }),
      null,
    );
    assert.equal(parseAnalyticsPayload({ type: "visit", path: "/" }), null);
    assert.equal(parseAnalyticsPayload("nope"), null);
    assert.equal(sanitizePath("/admin/analytics"), null);
    assert.equal(sanitizePath("https://evil.example/"), null);
  });

  it("clamps duration to 0..30 minutes and drops non-numbers", () => {
    assert.equal(clampDurationMs(-20), 0);
    assert.equal(clampDurationMs(102_000), 102_000);
    assert.equal(clampDurationMs(9_000_000), 1_800_000);
    assert.equal(clampDurationMs("1500"), 1500);
    assert.equal(clampDurationMs("nope"), null);
    assert.equal(formatDurationMs(102_000), "1m 42s");
  });
});

describe("bot and admin exclusion", () => {
  it("flags crawler user agents and admin paths", () => {
    assert.equal(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
    assert.equal(isBotUserAgent("facebookexternalhit/1.1"), true);
    assert.equal(isBotUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"), false);
    assert.equal(isAdminPath("/admin"), true);
    assert.equal(isAdminPath("/admin/analytics"), true);
    assert.equal(isAdminPath("/podcast"), false);
  });
});

describe("referrer normalization", () => {
  it("keeps external hosts and drops same-origin, localhost, and junk", () => {
    assert.deepEqual(normalizeReferrer("https://www.google.com/search?q=spacebat"), {
      host: "google.com",
      url: "https://www.google.com/search?q=spacebat",
    });
    assert.deepEqual(normalizeReferrer("https://www.spacebatshow.net/podcast"), {
      host: null,
      url: null,
    });
    assert.deepEqual(normalizeReferrer("https://spacebatshow.net/"), { host: null, url: null });
    assert.deepEqual(normalizeReferrer("http://localhost:8080/"), { host: null, url: null });
    assert.deepEqual(normalizeReferrer("http://127.0.0.1:8080/story"), { host: null, url: null });
    assert.deepEqual(normalizeReferrer("not a url"), { host: null, url: null });
    const long = `https://example.com/${"a".repeat(400)}`;
    const normalized = normalizeReferrer(long);
    assert.equal(normalized.host, "example.com");
    assert.ok((normalized.url ?? "").length <= 300);
  });
});

describe("click categorization", () => {
  it("classifies episode, merch, nav, external, and internal targets", () => {
    assert.equal(classifyClick({ href: "/podcast/episode-1" })?.category, "episode");
    assert.equal(classifyClick({ href: "/subscribe" })?.category, "episode");
    assert.equal(
      classifyClick({ href: "https://podcasts.apple.com/us/podcast/spacebat" })?.category,
      "episode",
    );
    assert.equal(classifyClick({ href: "/merch" })?.category, "merch");
    assert.equal(classifyClick({ href: "/story", inNav: true })?.category, "nav");
    assert.equal(classifyClick({ href: "https://x.com/spacebatshow" })?.category, "external");
    assert.equal(classifyClick({ href: "/comic/collection" })?.category, "internal");
    assert.equal(classifyClick({ href: "javascript:alert(1)" }), null);
  });
});

describe("admin auth rejection", () => {
  it("rejects signed-out and non-admin callers", () => {
    assert.equal(analyticsAccess(null, null), "unauthenticated");
    assert.equal(analyticsStatus("unauthenticated"), 401);
    assert.equal(analyticsAccess({ id: "user-1" }, "listener"), "forbidden");
    assert.equal(analyticsStatus("forbidden"), 403);
    assert.equal(analyticsAccess({ id: "user-1" }, "admin"), "ok");
    assert.equal(analyticsStatus("ok"), 200);
  });
});

describe("daily visitor hash", () => {
  it("changes with the day and never needs a raw address", () => {
    const a = visitorHash({ day: "2026-12-27", dailyToken: "token-aaaa", userAgent: "Mozilla/5.0" });
    const b = visitorHash({ day: "2026-12-28", dailyToken: "token-aaaa", userAgent: "Mozilla/5.0" });
    const c = visitorHash({ day: "2026-12-27", dailyToken: "token-aaaa", userAgent: "Mozilla/5.0" });
    assert.equal(a, c);
    assert.notEqual(a, b);
    assert.equal(a.length, 32);
    assert.doesNotMatch(a, /\d+\.\d+\.\d+\.\d+/);
  });
});

describe("summary aggregation", () => {
  it("compares 7 days with the prior 7, and also covers 30 days and all time", async () => {
    const client = memory();
    try {
      await applyAnalyticsSchema(client);
      const sql = toSql(client);
      const today = "2026-12-28";

      await sql`
        insert into analytics_visit (visitor_hash, session_id, path, referrer_host, referrer_url, duration_ms, day)
        values
          ('aaa', 's1', '/', 'google.com', 'https://google.com/', 60000, '2026-12-28'),
          ('aaa', 's1', '/podcast', null, null, 120000, '2026-12-27'),
          ('bbb', 's2', '/', 'news.ycombinator.com', 'https://news.ycombinator.com/', 30000, '2026-12-26'),
          ('ccc', 's3', '/hosts', null, null, 90000, '2026-12-20'),
          ('ddd', 's4', '/', null, null, 10000, '2026-12-10'),
          ('eee', 's5', '/story', null, null, 45000, '2026-11-01')
      `;
      await sql`
        insert into analytics_click (visitor_hash, session_id, path, target_href, target_label, category, day)
        values
          ('aaa', 's1', '/', '/podcast', 'Listen', 'episode', '2026-12-28'),
          ('bbb', 's2', '/', '/merch', 'The shop', 'merch', '2026-12-26'),
          ('ccc', 's3', '/hosts', 'https://x.com/spacebatshow', 'X', 'external', '2026-12-20')
      `;

      const week = await loadAnalyticsSummary(sql, "7d", today);
      assert.equal(week.current.pageViews, 3);
      assert.equal(week.current.visitors, 2);
      assert.equal(week.current.clicks, 2);
      assert.equal(week.current.avgDurationMs, 70000);
      assert.equal(week.prior?.pageViews, 1);
      assert.equal(week.prior?.visitors, 1);
      assert.equal(week.prior?.clicks, 1);
      assert.equal(week.current.topPages[0]?.path, "/");
      assert.equal(week.current.topReferrers.some((row) => row.host === "Direct"), true);
      assert.equal(week.current.daily.length, 7);

      const month = await loadAnalyticsSummary(sql, "30d", today);
      assert.equal(month.current.pageViews, 5);
      assert.equal(month.prior?.pageViews, 1);
      assert.equal(parseAnalyticsRange("30d"), "30d");
      assert.equal(rangeBounds("7d", today).priorEnd, "2026-12-21");

      const all = await loadAnalyticsSummary(sql, "all", today);
      assert.equal(all.current.pageViews, 6);
      assert.equal(all.current.clicks, 3);
      assert.equal(all.prior, null);
    } finally {
      client.close();
    }
  });

  it("records visits, clicks, and clamped duration without touching page_view", async () => {
    const client = memory();
    try {
      await applyAnalyticsSchema(client);
      await client.execute(toSqlite("insert into page_view (path, day) values ('/', '2026-12-28')"));
      const sql = toSql(client);
      const visitId = await insertVisit(
        sql,
        {
          type: "visit",
          path: "/podcast",
          referrer: "https://www.spacebatshow.net/",
          sessionId: "sess-abcdef",
          dailyToken: "token-abcdef",
        },
        { userAgent: "Mozilla/5.0", requestHost: "www.spacebatshow.net", now: new Date("2026-12-28T16:00:00Z") },
      );
      assert.ok(visitId);
      const clicked = await insertClick(
        sql,
        {
          type: "click",
          path: "/podcast",
          sessionId: "sess-abcdef",
          dailyToken: "token-abcdef",
          href: "https://open.spotify.com/show/spacebat",
          label: "Spotify",
          inNav: false,
        },
        { userAgent: "Mozilla/5.0", requestHost: "localhost:8080", now: new Date("2026-12-28T16:00:00Z") },
      );
      assert.equal(clicked, true);
      assert.equal(
        await updateVisitDuration(sql, {
          type: "duration",
          visitId: visitId!,
          sessionId: "sess-abcdef",
          durationMs: 9_000_000,
        }),
        true,
      );
      const duration = await client.execute("select duration_ms, referrer_host from analytics_visit");
      assert.equal(Number(duration.rows[0]?.duration_ms), 1_800_000);
      assert.equal(duration.rows[0]?.referrer_host, null);
      const clicks = await client.execute("select category from analytics_click");
      assert.equal(clicks.rows[0]?.category, "episode");
      const views = await client.execute("select count(*) as n from page_view");
      assert.equal(Number(views.rows[0]?.n), 1);

      const analyticsSql = readFileSync(join(root, "migrations/0026_site_analytics.sql"), "utf8");
      for (const statement of sqlStatements(toSqlite(analyticsSql))) {
        await client.execute(statement);
      }
      const again = await client.execute("select count(*) as n from analytics_visit");
      assert.equal(Number(again.rows[0]?.n), 1);
    } finally {
      client.close();
    }
  });
});
