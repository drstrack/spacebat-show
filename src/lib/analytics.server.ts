import { getSql } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/verify.server";
import {
  analyticsAccess,
  analyticsStatus,
  isBotUserAgent,
  parseAnalyticsPayload,
  parseAnalyticsRange,
  type AnalyticsRange,
} from "@/lib/analytics";
import {
  insertClick,
  insertVisit,
  loadAnalyticsSummary,
  updateVisitDuration,
  type AnalyticsSummary,
} from "@/lib/analytics-store";

function requestHost(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-host");
  const host = forwarded || request.headers.get("host");
  return host?.split(",")[0]?.trim() || null;
}

function analyticsSecret(): string | null {
  return process.env.BETTER_AUTH_SECRET?.trim() || null;
}

async function readPayload(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text || text.length > 4000) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function handleAnalyticsBeacon(request: Request): Promise<Response> {
  try {
    const ua = request.headers.get("user-agent");
    if (isBotUserAgent(ua)) return new Response(null, { status: 204 });
    const payload = parseAnalyticsPayload(await readPayload(request));
    if (!payload) return new Response(null, { status: 204 });
    const sql = await getSql();
    const host = requestHost(request);
    const secret = analyticsSecret();
    if (payload.type === "visit") {
      const visitId = await insertVisit(sql, payload, { userAgent: ua, requestHost: host, secret });
      return Response.json({ ok: true, visitId });
    }
    if (payload.type === "click") {
      await insertClick(sql, payload, { userAgent: ua, requestHost: host, secret });
      return new Response(null, { status: 204 });
    }
    await updateVisitDuration(sql, payload);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 204 });
  }
}

export async function adminRoleForSession(): Promise<{
  session: { id: string; email: string | null } | null;
  role: string | null;
}> {
  const session = await getSessionUser();
  if (!session) return { session: null, role: null };
  const sql = await getSql();
  const rows = await sql<{ role: string }>`
    select role from member_profile where user_id = ${session.id}
  `;
  return { session, role: rows[0]?.role ?? null };
}

export async function requireAnalyticsAdmin(): Promise<
  { ok: true } | { ok: false; status: number }
> {
  const { session, role } = await adminRoleForSession();
  const access = analyticsAccess(session, role);
  if (access !== "ok") return { ok: false, status: analyticsStatus(access) };
  return { ok: true };
}

/** Structured weekly/range summary for the admin page and the Friday routine. */
export async function loadSiteAnalyticsSummary(
  range: AnalyticsRange | string = "7d",
): Promise<AnalyticsSummary | null> {
  const gate = await requireAnalyticsAdmin();
  if (!gate.ok) return null;
  const sql = await getSql();
  return loadAnalyticsSummary(sql, parseAnalyticsRange(range));
}

export async function handleAnalyticsSummary(request: Request): Promise<Response> {
  const gate = await requireAnalyticsAdmin();
  if (!gate.ok) {
    return Response.json({ error: gate.status === 401 ? "Unauthorized" : "Crew only" }, { status: gate.status });
  }
  const url = new URL(request.url);
  const range = parseAnalyticsRange(url.searchParams.get("range"));
  const sql = await getSql();
  const summary = await loadAnalyticsSummary(sql, range);
  return Response.json(summary);
}
