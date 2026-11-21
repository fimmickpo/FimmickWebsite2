import { parseScanLead, type ScanLead } from "@/lib/lead";
import { locales } from "@/lib/i18n";

/**
 * POST /api/scan: the scan-call request form on /scan.
 *
 * The form posts here directly (no JavaScript: the answer is a 303 back to the page, to #lead-sent or
 * #lead-error) or through fetch with Accept: application/json (ChromeBehavior shows the same
 * messages in place). A valid request is forwarded as JSON to LEAD_WEBHOOK_URL (a CRM form endpoint,
 * Zapier/Make hook or similar), with LEAD_WEBHOOK_TOKEN as a bearer token when set. Without
 * LEAD_WEBHOOK_URL the route answers 503 and the page points people to business@fimmick.com, so a
 * request is never reported as sent when it went nowhere. robots.txt already disallows /api/.
 */
export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_BODY_BYTES = 16 * 1024;

/** Per-instance limit. It slows a single client down; it is not a distributed guarantee. */
const recent = new Map<string, number[]>();
function limited(key: string, now = Date.now()) {
  const hits = (recent.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(key, hits);
  if (recent.size > 5000) {
    for (const [k, v] of recent) if (v.every((t) => now - t >= WINDOW_MS)) recent.delete(k);
  }
  return hits.length > MAX_PER_WINDOW;
}

function clientKey(request: Request) {
  return request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return null;
  const type = request.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) return null;
      const data = JSON.parse(raw);
      return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
    }
    if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
      const form = await request.formData();
      const out: Record<string, unknown> = {};
      for (const [key, value] of form.entries()) if (typeof value === "string") out[key] = value;
      return out;
    }
  } catch {
    return null;
  }
  return null;
}

async function deliver(lead: ScanLead, request: Request): Promise<"sent" | "unconfigured" | "failed"> {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return "unconfigured";
  const token = process.env.LEAD_WEBHOOK_TOKEN;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({
        type: "scan_call_request",
        submittedAt: new Date().toISOString(),
        page: `/${lead.locale}/scan`,
        userAgent: request.headers.get("user-agent")?.slice(0, 200) ?? "",
        ...lead,
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

function respond(request: Request, locale: string, status: number, body: Record<string, unknown>) {
  if ((request.headers.get("accept") ?? "").includes("application/json")) {
    return Response.json(body, { status, headers: { "cache-control": "no-store" } });
  }
  const safeLocale = (locales as readonly string[]).includes(locale) ? locale : "en";
  const target = new URL(`/${safeLocale}/scan#${body.ok ? "lead-sent" : "lead-error"}`, request.url);
  return new Response(null, { status: 303, headers: { location: target.pathname + target.hash, "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const body = await readBody(request);
  const locale = typeof body?.locale === "string" ? body.locale : "en";
  if (!body) return respond(request, locale, 400, { ok: false, error: "bad_request" });
  if (limited(clientKey(request))) return respond(request, locale, 429, { ok: false, error: "rate_limited" });

  const parsed = parseScanLead(body);
  if (!parsed.ok) return respond(request, locale, 422, { ok: false, error: "invalid", fields: parsed.errors });
  // A bot that filled the hidden field gets the same answer as a person, and nothing is sent.
  if (parsed.spam) return respond(request, locale, 200, { ok: true });

  const outcome = await deliver(parsed.lead, request);
  if (outcome === "sent") return respond(request, locale, 200, { ok: true });
  if (outcome === "unconfigured") console.error("api/scan: LEAD_WEBHOOK_URL is not set; the request was not delivered");
  else console.error("api/scan: lead webhook did not accept the request");
  return respond(request, locale, outcome === "unconfigured" ? 503 : 502, { ok: false, error: outcome });
}

export function GET() {
  return new Response("Method Not Allowed", { status: 405, headers: { allow: "POST" } });
}
