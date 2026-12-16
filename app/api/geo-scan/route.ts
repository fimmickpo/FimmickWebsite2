import { methodNotAllowed } from "@/lib/lead-handler";
import { isLimited } from "@/lib/rate-limit";
import {
  GEO_SCAN_ERROR_STATUS,
  GeoScanError,
  normalizeGeoScanInput,
  runGeoScan,
} from "@/lib/v52/geo-scan/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_BODY_BYTES = 16 * 1024;

function clientKey(request: Request) {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return null;
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return null;
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return null;
  try {
    const data = JSON.parse(raw);
    return data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return json({ error: "INVALID_BODY" }, 400);

  let normalized: ReturnType<typeof normalizeGeoScanInput>;
  try {
    normalized = normalizeGeoScanInput({
      url: body.url,
      industry: body.industry,
      region: body.region,
    });
  } catch (error) {
    if (error instanceof GeoScanError) {
      return json({ error: error.code }, GEO_SCAN_ERROR_STATUS[error.code]);
    }
    return json({ error: "INVALID_INPUT" }, 400);
  }

  try {
    const limited = await isLimited(clientKey(request), {
      windowMs: WINDOW_MS,
      max: MAX_PER_WINDOW,
      scope: "geo-scan",
    });
    if (limited) return json({ error: "RATE_LIMITED" }, 429);
  } catch {
    return json({ error: "SCAN_UNAVAILABLE" }, 503);
  }

  try {
    const result = await runGeoScan({
      url: normalized.requestedUrl,
      industry: normalized.industry,
      region: normalized.region,
    });
    return json(result);
  } catch (error) {
    if (error instanceof GeoScanError) {
      return json({ error: error.code }, GEO_SCAN_ERROR_STATUS[error.code]);
    }
    return json({ error: "SCAN_UNAVAILABLE" }, 503);
  }
}

export const GET = methodNotAllowed;
