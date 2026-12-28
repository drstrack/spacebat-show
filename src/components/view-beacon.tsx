import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { recordPageView } from "@/lib/account.functions";
import {
  analyticsDay,
  clampDurationMs,
  isAdminPath,
  sanitizePath,
} from "@/lib/analytics";

const SESSION_KEY = "spacebat-analytics-session";
const TOKEN_KEY = "spacebat-analytics-day";

type ActiveVisit = {
  path: string;
  visitId: number | null;
  sessionId: string;
  accumulated: number;
  visibleSince: number | null;
};

function randomToken(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function readSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const next = randomToken();
    sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return randomToken();
  }
}

function readDailyToken(): string {
  const day = analyticsDay();
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { day?: string; token?: string };
      if (parsed.day === day && parsed.token) return parsed.token;
    }
    const token = randomToken();
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ day, token }));
    return token;
  } catch {
    return randomToken();
  }
}

function sendAnalytics(body: unknown, beacon: boolean): Promise<Response | null> {
  const payload = JSON.stringify(body);
  if (beacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([payload], { type: "application/json" });
    if (navigator.sendBeacon("/api/analytics", blob)) return Promise.resolve(null);
  }
  return fetch("/api/analytics", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: payload,
    keepalive: true,
    credentials: "same-origin",
  }).catch(() => null);
}

function activeMs(visit: ActiveVisit): number {
  const extra = visit.visibleSince == null ? 0 : Date.now() - visit.visibleSince;
  return clampDurationMs(visit.accumulated + extra) ?? 0;
}

function flushDuration(visit: ActiveVisit | null, beacon: boolean) {
  if (!visit?.visitId) return;
  const durationMs = activeMs(visit);
  void sendAnalytics(
    {
      type: "duration",
      visitId: visit.visitId,
      sessionId: visit.sessionId,
      durationMs,
    },
    beacon,
  );
}

function clickLabel(el: Element): string {
  const data = el.getAttribute("data-analytics");
  if (data?.trim()) return data.trim();
  const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
  if (text) return text;
  return el.getAttribute("aria-label")?.trim() || el.getAttribute("href") || "";
}

function clickHref(el: Element): string | null {
  if (el instanceof HTMLAnchorElement && el.href) return el.getAttribute("href") || el.href;
  const data = el.getAttribute("data-analytics-href") || el.getAttribute("href");
  return data;
}

/** Count visits, clicks, and time on page. Existing page_view insert stays. */
export function ViewBeacon() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const visitRef = useRef<ActiveVisit | null>(null);

  useEffect(() => {
    const key = `spacebat-view:${pathname}`;
    try {
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        void recordPageView({ data: pathname });
      }
    } catch {
      // Keep the existing beacon quiet when storage is blocked.
    }
  }, [pathname]);

  useEffect(() => {
    if (isAdminPath(pathname) || !sanitizePath(pathname)) {
      flushDuration(visitRef.current, true);
      visitRef.current = null;
      return;
    }

    const sessionId = readSessionId();
    const dailyToken = readDailyToken();
    const visit: ActiveVisit = {
      path: pathname,
      visitId: null,
      sessionId,
      accumulated: 0,
      visibleSince: document.visibilityState === "hidden" ? null : Date.now(),
    };
    visitRef.current = visit;

    void sendAnalytics(
      {
        type: "visit",
        path: pathname,
        referrer: document.referrer || "",
        sessionId,
        dailyToken,
      },
      false,
    ).then(async (response) => {
      if (!response?.ok) return;
      try {
        const body = (await response.json()) as { visitId?: number };
        if (visitRef.current === visit && typeof body.visitId === "number") {
          visit.visitId = body.visitId;
        }
      } catch {
        // Ignore a non-JSON beacon reply.
      }
    });

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (visit.visibleSince != null) {
          visit.accumulated += Date.now() - visit.visibleSince;
          visit.visibleSince = null;
        }
        flushDuration(visit, true);
      } else if (visit.visibleSince == null) {
        visit.visibleSince = Date.now();
      }
    };
    const onPageHide = () => {
      if (visit.visibleSince != null) {
        visit.accumulated += Date.now() - visit.visibleSince;
        visit.visibleSince = null;
      }
      flushDuration(visit, true);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const el = target.closest("a[href], [data-analytics]");
      if (!el) return;
      const href = clickHref(el);
      if (!href) return;
      const inNav = Boolean(el.closest("header, footer, nav"));
      void sendAnalytics(
        {
          type: "click",
          path: pathname,
          sessionId,
          dailyToken,
          href,
          label: clickLabel(el),
          inNav,
        },
        false,
      );
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("click", onClick, true);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("click", onClick, true);
      if (visit.visibleSince != null) {
        visit.accumulated += Date.now() - visit.visibleSince;
        visit.visibleSince = null;
      }
      flushDuration(visit, true);
      if (visitRef.current === visit) visitRef.current = null;
    };
  }, [pathname]);

  return null;
}
