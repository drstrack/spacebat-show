import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  ensureGoogleAnalytics,
  shouldLoadGoogleAnalytics,
  trackGoogleAnalyticsPageView,
} from "@/lib/google-analytics";

/** Load GA4 on the live host and record client-side route changes. */
export function GoogleAnalytics() {
  const href = useRouterState({ select: (state) => state.location.href });

  useEffect(() => {
    if (!shouldLoadGoogleAnalytics()) return;
    ensureGoogleAnalytics();
    trackGoogleAnalyticsPageView(href);
  }, [href]);

  return null;
}
