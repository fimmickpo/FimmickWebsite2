/**
 * POST /api/csp-report: receives Content-Security-Policy violation reports.
 *
 * The full policy ships report-only (next.config.ts). Without a reporting destination WebKit
 * ignores a report-only policy and logs a console error, so the policy names this endpoint
 * through both report-uri (application/csp-report) and report-to (Reporting API,
 * application/reports+json). Each report is logged as one short line (document, directive, blocked
 * resource) for the server logs, so the release owner can read a production week of violations
 * before enforcing the policy. The body is capped, and nothing is stored or forwarded.
 */
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const MAX_LOG_PER_REQUEST = 10;

type Report = Record<string, unknown>;

const str = (value: unknown) => (typeof value === "string" ? value.slice(0, 200) : "");

/** One line per violation, from either report format. */
function summarise(report: Report) {
  const legacy = (report["csp-report"] ?? null) as Report | null;
  const body = (legacy ?? (report.body as Report | undefined) ?? {}) as Report;
  return {
    document: str(body["document-uri"] ?? body.documentURL),
    directive: str(body["effective-directive"] ?? body["violated-directive"] ?? body.effectiveDirective),
    blocked: str(body["blocked-uri"] ?? body.blockedURL),
    disposition: str(body.disposition),
  };
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return new Response(null, { status: 413 });
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (raw.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const reports = (Array.isArray(data) ? data : [data]).filter((item): item is Report => !!item && typeof item === "object");
  for (const report of reports.slice(0, MAX_LOG_PER_REQUEST)) {
    console.warn(`csp-report ${JSON.stringify(summarise(report))}`);
  }
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}

export function GET() {
  return new Response("Method Not Allowed", { status: 405, headers: { allow: "POST" } });
}
