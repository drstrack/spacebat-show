import { createFileRoute } from "@tanstack/react-router";

async function get({ request }: { request: Request }) {
  const { handleAnalyticsSummary } = await import("@/lib/analytics.server");
  return handleAnalyticsSummary(request);
}

export const Route = createFileRoute("/api/analytics/summary")({
  server: {
    handlers: {
      GET: get,
    },
  },
});
