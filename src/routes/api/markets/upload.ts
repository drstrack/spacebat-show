import { createFileRoute } from "@tanstack/react-router";
import { handleMarketClientUpload } from "@/lib/markets/charts.server";

export const Route = createFileRoute("/api/markets/upload")({
  server: {
    handlers: {
      POST: ({ request }) => handleMarketClientUpload(request),
    },
  },
});
