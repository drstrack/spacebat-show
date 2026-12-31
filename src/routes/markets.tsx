import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketsSpread } from "@/components/markets-spread";
import { MARKETS_EMPTY, MARKETS_INTRO, marketsHeadMeta } from "@/lib/markets/charts";
import { loadMarkets } from "@/lib/markets/charts.functions";

export const Route = createFileRoute("/markets")({
  loader: () => loadMarkets(),
  staleTime: 0,
  head: ({ loaderData }) => marketsHeadMeta(loaderData?.charts[0] ?? null),
  component: MarketsPage,
});

function MarketsPage() {
  const { charts, canManage } = Route.useLoaderData();

  return (
    <article>
      <header className="mx-auto max-w-6xl px-3 pt-6 sm:px-5">
        <div className="panel bg-paper p-6 sm:p-10">
          <span className="caption-box w-fit">The show</span>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-none tracking-wide sm:text-6xl">
            Markets
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">{MARKETS_INTRO}</p>
          {canManage ? (
            <p className="mt-4">
              <Link
                to="/admin/markets"
                className="font-display text-xl tracking-wide text-crimson hover:underline"
              >
                Edit markets
              </Link>
            </p>
          ) : null}
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-3 py-6 sm:px-5 sm:py-8">
        {charts.length === 0 ? (
          <p className="text-base text-muted" data-testid="markets-empty">
            {MARKETS_EMPTY}
          </p>
        ) : (
          <MarketsSpread charts={charts} />
        )}
      </section>
    </article>
  );
}
