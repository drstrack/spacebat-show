import { createFileRoute, Link } from "@tanstack/react-router";
import { loadSiteAnalyticsReport } from "@/lib/analytics.functions";
import {
  formatDurationMs,
  parseAnalyticsRange,
  periodDelta,
  type AnalyticsRange,
} from "@/lib/analytics";
import type { AnalyticsPeriod, AnalyticsSummary } from "@/lib/analytics-store";

export const Route = createFileRoute("/admin/analytics")({
  validateSearch: (search: Record<string, unknown>) => ({
    range: parseAnalyticsRange(search.range),
  }),
  loaderDeps: ({ search }) => ({ range: search.range }),
  loader: ({ deps }) => loadSiteAnalyticsReport({ data: { range: deps.range } }),
  staleTime: 0,
  preloadStaleTime: 0,
  component: AdminAnalyticsPage,
});

function AdminAnalyticsPage() {
  const summary = Route.useLoaderData();
  const { range } = Route.useSearch();

  if (!summary) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <h1 className="font-display text-5xl tracking-wide">Crew only</h1>
        <p className="mt-3 text-sm text-muted">Sign in as an admin to read site analytics.</p>
        <Link
          to="/login"
          className="mt-6 inline-block font-display text-xl text-crimson hover:underline"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="caption-box">Back end</p>
      <h1 className="mt-4 font-display text-5xl leading-none tracking-wide">Site analytics</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">
        First-party counts for spacebatshow.net. Unique visitors use a daily rotating hash, so a
        person who comes back on another day counts again. No raw addresses are stored.
      </p>
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <Link to="/admin" className="font-display text-2xl tracking-wide text-crimson hover:underline">
          Analytics
        </Link>
        <Link to="/" className="font-display text-2xl tracking-wide text-crimson hover:underline">
          The public site
        </Link>
      </p>
      <RangeNav range={range} />
      <SummaryCards summary={summary} />
      <DailyTrend period={summary.current} />
      <TopPages period={summary.current} />
      <TopClicks period={summary.current} />
      <TopReferrers period={summary.current} />
    </div>
  );
}

function RangeNav({ range }: { range: AnalyticsRange }) {
  const options: { id: AnalyticsRange; label: string }[] = [
    { id: "7d", label: "7 days" },
    { id: "30d", label: "30 days" },
    { id: "all", label: "All time" },
  ];
  return (
    <p className="mt-6 flex flex-wrap gap-2">
      {options.map((option) => (
        <Link
          key={option.id}
          to="/admin/analytics"
          search={{ range: option.id }}
          className={`border-4 border-ink px-3 py-2 font-display text-xl tracking-wide ${
            range === option.id ? "bg-caption" : "bg-paper hover:bg-caption"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </p>
  );
}

function SummaryCards({ summary }: { summary: AnalyticsSummary }) {
  const prior = summary.prior;
  const cards = [
    ["Unique visitors", summary.current.visitors, prior ? prior.visitors : null, String(summary.current.visitors)],
    ["Page views", summary.current.pageViews, prior ? prior.pageViews : null, String(summary.current.pageViews)],
    ["Clicks", summary.current.clicks, prior ? prior.clicks : null, String(summary.current.clicks)],
    [
      "Avg time on page",
      summary.current.avgDurationMs ?? 0,
      prior ? (prior.avgDurationMs ?? 0) : null,
      formatDurationMs(summary.current.avgDurationMs),
    ],
  ] as const;
  const priorLabel = summary.range === "30d" ? "30 days" : "7 days";

  return (
    <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(([label, value, priorValue, display]) => {
        const delta = periodDelta(value, priorValue);
        return (
          <div key={label} className="panel p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">{label}</p>
            <p className="mt-2 font-display text-5xl leading-none">{display}</p>
            {delta != null ? (
              <p className="mt-2 text-sm text-muted">
                {delta > 0 ? "+" : ""}
                {delta}% vs prior {priorLabel}
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted">All recorded days</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function DailyTrend({ period }: { period: AnalyticsPeriod }) {
  const max = Math.max(1, ...period.daily.map((point) => point.pageViews));
  return (
    <section className="mt-10">
      <h2 className="font-display text-3xl tracking-wide">Daily trend</h2>
      {period.daily.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No days in this range yet.</p>
      ) : (
        <ul className="mt-4 divide-y-2 divide-ink border-y-4 border-ink">
          {period.daily.map((point) => (
            <li key={point.day} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-display text-xl tracking-wide">{point.day}</span>
                <span className="text-sm text-muted">
                  {point.pageViews} views · {point.visitors} visitors · {point.clicks} clicks
                </span>
              </div>
              <div className="mt-2 h-3 border-2 border-ink bg-paper">
                <div
                  className="h-full bg-crimson"
                  style={{ width: `${Math.round((point.pageViews / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TopPages({ period }: { period: AnalyticsPeriod }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-3xl tracking-wide">Top pages</h2>
      {period.topPages.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No page views in this range.</p>
      ) : (
        <ul className="mt-4 divide-y-2 divide-ink border-y-4 border-ink">
          {period.topPages.map((page) => (
            <li key={page.path} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <span className="font-display text-xl tracking-wide">{page.path}</span>
              <span className="text-sm text-muted">
                {page.pageViews} views · {page.visitors} visitors · {formatDurationMs(page.avgDurationMs)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TopClicks({ period }: { period: AnalyticsPeriod }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-3xl tracking-wide">Top clicks</h2>
      {period.topClicks.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No clicks in this range.</p>
      ) : (
        <ul className="mt-4 divide-y-2 divide-ink border-y-4 border-ink">
          {period.topClicks.map((click) => (
            <li key={click.href} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <span>
                <span className="font-display text-xl tracking-wide">{click.label}</span>
                <span className="mt-1 block text-sm text-muted">{click.href}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="caption-box">{click.category}</span>
                <span className="text-sm text-muted">{click.clicks}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TopReferrers({ period }: { period: AnalyticsPeriod }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-3xl tracking-wide">Top referrers</h2>
      {period.topReferrers.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No visits in this range.</p>
      ) : (
        <ul className="mt-4 divide-y-2 divide-ink border-y-4 border-ink">
          {period.topReferrers.map((row) => (
            <li key={row.host} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <span className="font-display text-xl tracking-wide">{row.host}</span>
              <span className="text-sm text-muted">
                {row.visits} visits · {row.visitors} visitors
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
