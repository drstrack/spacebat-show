import { createFileRoute } from "@tanstack/react-router";

async function post({ request }: { request: Request }) {
  const { handleAnalyticsBeacon } = await import("@/lib/analytics.server");
  return handleAnalyticsBeacon(request);
}

export const Route = createFileRoute("/api/analytics/")({
  server: {
    handlers: {
      POST: post,
    },
  },
});
