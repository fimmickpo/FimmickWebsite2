/**
 * Shared POST handling for the site's lead forms (/api/scan and /api/contact).
 *
 * A form posts here directly (no JavaScript: the answer is a 303 back to its page, to #<anchor>-sent
 * or #<anchor>-error) or through fetch with Accept: application/json (ChromeBehavior shows the same
 * messages in place). A valid request is forwarded as JSON to LEAD_WEBHOOK_URL (a CRM form endpoint,
 * Zapier/Make hook or similar), with LEAD_WEBHOOK_TOKEN as a bearer token when set. Without
 * LEAD_WEBHOOK_URL the route answers 503 and the page points people to business@fimmick.com, so a
 * request is never reported as sent when it went nowhere. robots.txt already disallows /api/.
 * JSON success includes `delivered: true` only when the webhook accepted the request; a honeypot
 * submission gets the same `ok: true` response with `delivered: false` and nothing is sent.
 */
import { locales, type Locale } from "@/lib/i18n";
import { isLimited } from "@/lib/rate-limit";
import { sendAutoReply } from "@/lib/auto-reply";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_BODY_BYTES = 16 * 1024;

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

type Parsed<T> = { ok: true; lead: T; spam: boolean } | { ok: false; errors: string[] };

export type LeadForm<T extends { locale: Locale }> = {
  /** Payload type sent to the webhook, e.g. "scan_call_request". */
  type: string;
  /** Page path after the locale, e.g. "/scan". */
  page: string;
  /** Status anchor prefix on that page: "lead" gives #lead-sent and #lead-error. */
  anchor: string;
  /** Name used in server log lines. */
  log: string;
  parse: (input: Record<string, unknown>) => Parsed<T>;
};

async function deliver(payload: Record<string, unknown>): Promise<"sent" | "unconfigured" | "failed"> {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return "unconfigured";
  const token = process.env.LEAD_WEBHOOK_TOKEN;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export function createLeadHandler<T extends { locale: Locale }>(form: LeadForm<T>) {
  const respond = (request: Request, locale: string, status: number, body: Record<string, unknown>) => {
    if ((request.headers.get("accept") ?? "").includes("application/json")) {
      return Response.json(body, { status, headers: { "cache-control": "no-store" } });
    }
    const safeLocale = (locales as readonly string[]).includes(locale) ? locale : "en";
    const target = new URL(`/${safeLocale}${form.page}#${form.anchor}-${body.ok ? "sent" : "error"}`, request.url);
    return new Response(null, { status: 303, headers: { location: target.pathname + target.hash, "cache-control": "no-store" } });
  };

  return async function POST(request: Request) {
    const body = await readBody(request);
    const locale = typeof body?.locale === "string" ? body.locale : "en";
    if (!body) return respond(request, locale, 400, { ok: false, error: "bad_request" });
    // Shared across instances when an Upstash Redis store is configured (lib/rate-limit.ts); per instance otherwise.
    if (await isLimited(clientKey(request), { windowMs: WINDOW_MS, max: MAX_PER_WINDOW, scope: "lead" })) return respond(request, locale, 429, { ok: false, error: "rate_limited" });

    const parsed = form.parse(body);
    if (!parsed.ok) return respond(request, locale, 422, { ok: false, error: "invalid", fields: parsed.errors });
    // A bot that filled the hidden field gets the same answer as a person, and nothing is sent.
    if (parsed.spam) return respond(request, locale, 200, { ok: true, delivered: false });

    const outcome = await deliver({
      type: form.type,
      submittedAt: new Date().toISOString(),
      page: `/${parsed.lead.locale}${form.page}`,
      userAgent: request.headers.get("user-agent")?.slice(0, 200) ?? "",
      ...parsed.lead,
    });
    if (outcome === "sent") {
      // The acknowledgement email (lib/auto-reply.ts), only for a delivered request and only when configured.
      const email = (parsed.lead as { email?: unknown }).email;
      if (typeof email === "string") {
        const reply = await sendAutoReply(email, parsed.lead.locale);
        if (reply === "failed") console.error(`${form.log}: the acknowledgement email was not accepted`);
      }
      return respond(request, locale, 200, { ok: true, delivered: true });
    }
    if (outcome === "unconfigured") console.error(`${form.log}: LEAD_WEBHOOK_URL is not set; the request was not delivered`);
    else console.error(`${form.log}: lead webhook did not accept the request`);
    return respond(request, locale, outcome === "unconfigured" ? 503 : 502, { ok: false, error: outcome });
  };
}

export function methodNotAllowed() {
  return new Response("Method Not Allowed", { status: 405, headers: { allow: "POST" } });
}
