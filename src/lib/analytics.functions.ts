import { createServerFn } from "@tanstack/react-start";
import { parseAnalyticsRange } from "@/lib/analytics";
import { loadSiteAnalyticsSummary } from "@/lib/analytics.server";

export const loadSiteAnalyticsReport = createServerFn({ method: "GET" })
  .validator((input: { range?: string } | undefined) => ({
    range: parseAnalyticsRange(input?.range),
  }))
  .handler(async ({ data }) => {
    return loadSiteAnalyticsSummary(data.range);
  });
