import { createFileRoute } from "@tanstack/react-router";
import { saveDirectMarketChart } from "@/lib/markets/charts.server";

/** Local PGLite only. Production uploads go to Blob through /api/markets/upload. */
export const Route = createFileRoute("/api/markets/direct")({
  server: {
    handlers: {
      POST: ({ request }) => saveDirectMarketChart(request),
    },
  },
});
