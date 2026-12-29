/**
 * Browser-side GA4 helpers. First-party analytics stay in analytics.ts.
 * The Measurement ID is public and hardcoded so deploys need no extra env.
 */

import { isAdminPath, sanitizePath } from "./analytics.ts";

export const GA_MEASUREMENT_ID_DEFAULT = "G-MHVXJPBY2B";
export const GA_PRODUCTION_HOST = "www.spacebatshow.net";

type GtagFn = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
  }
}

let lastTrackedPath: string | null = null;
let gtagConfigured = false;

export function gaMeasurementId(): string {
  const fromEnv =
    typeof import.meta !== "undefined"
      ? (import.meta.env as { VITE_GA_MEASUREMENT_ID?: string } | undefined)?.VITE_GA_MEASUREMENT_ID
      : undefined;
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim();
  return GA_MEASUREMENT_ID_DEFAULT;
}

export function gaScriptSrc(measurementId: string = gaMeasurementId()): string {
  return `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
}

/** Production hostname guard. Preview and local hosts must not load GA4. */
export function shouldLoadGoogleAnalytics(): boolean {
  return typeof window !== "undefined" && window.location.hostname === "www.spacebatshow.net";
}

/**
 * Public path GA4 may record. Admin/private paths are skipped, and query
 * strings plus hashes are stripped with the first-party sanitizer.
 */
export function gaTrackablePath(rawPath: string): string | null {
  const sanitized = sanitizePath(rawPath);
  if (!sanitized) return null;
  if (isAdminPath(sanitized)) return null;
  return sanitized;
}

export function resetGoogleAnalyticsForTests(): void {
  lastTrackedPath = null;
  gtagConfigured = false;
}

function ensureGtag(): GtagFn | null {
  if (!shouldLoadGoogleAnalytics()) return null;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // gtag.js only processes Arguments objects, matching Google's snippet.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  const src = gaScriptSrc();
  if (typeof document !== "undefined" && !document.querySelector(`script[src="${src}"]`)) {
    const script = document.createElement("script");
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }
  if (!gtagConfigured) {
    window.gtag("js", new Date());
    window.gtag("config", gaMeasurementId(), { send_page_view: false });
    gtagConfigured = true;
  }
  return window.gtag;
}

/** Load gtag.js on the production host. Safe to call more than once. */
export function ensureGoogleAnalytics(): boolean {
  return ensureGtag() != null;
}

/**
 * Send one GA4 page_view for a sanitized public path. Repeat calls for the
 * same consecutive path are ignored so the initial view is not duplicated.
 */
export function trackGoogleAnalyticsPageView(rawPath: string): boolean {
  if (!shouldLoadGoogleAnalytics()) return false;
  const path = gaTrackablePath(rawPath);
  if (!path) {
    lastTrackedPath = null;
    return false;
  }
  if (lastTrackedPath === path) return false;
  const gtag = ensureGtag();
  if (!gtag) return false;
  lastTrackedPath = path;
  gtag("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: typeof document !== "undefined" ? document.title : "",
  });
  return true;
}
