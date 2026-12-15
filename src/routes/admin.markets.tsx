import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketsDesk } from "@/components/markets-desk";
import { loadMarkets } from "@/lib/markets/charts.functions";

export const Route = createFileRoute("/admin/markets")({
  loader: () => loadMarkets(),
  staleTime: 0,
  component: AdminMarketsPage,
});

function AdminMarketsPage() {
  const data = Route.useLoaderData();

  if (!data.canManage) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <h1 className="font-display text-5xl tracking-wide">Crew only</h1>
        <p className="mt-3 text-sm text-muted">Sign in as an admin to edit market charts.</p>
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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="caption-box">Back end</p>
      <h1 className="mt-4 font-display text-5xl leading-none tracking-wide">Markets</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">
        Add a chart, fix the title or description, move it, replace the picture, or take one down.
        Visitors only see the public page.
      </p>
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <Link
          to="/admin"
          className="font-display text-2xl tracking-wide text-crimson hover:underline"
        >
          Analytics
        </Link>
        <Link
          to="/markets"
          className="font-display text-2xl tracking-wide text-crimson hover:underline"
        >
          The public page
        </Link>
      </p>
      <div className="mt-8">
        <MarketsDesk charts={data.charts} />
      </div>
    </div>
  );
}
