import { parseRum } from "@/lib/monitoring/rum";

/**
 * POST /api/rum: field Core Web Vitals and same-origin script errors from the site's own pages
 * (components/analytics/FieldMonitor.tsx). Each accepted report becomes one log line, `rum {json}`,
 * in the runtime logs; nothing is stored or forwarded, and nothing identifies the visitor
 * (docs/monitoring.md). Bodies are capped and strictly validated; anything else is dropped.
 */
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2 * 1024;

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
  let report = null;
  try {
    report = parseRum(JSON.parse(raw));
  } catch {
    report = null;
  }
  if (!report) return new Response(null, { status: 400, headers: { "cache-control": "no-store" } });
  (report.k === "e" ? console.warn : console.log)(`rum ${JSON.stringify(report)}`);
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}

export function GET() {
  return new Response("Method Not Allowed", { status: 405, headers: { allow: "POST" } });
}
