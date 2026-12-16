import type { CheckResult } from "../types";

const MONTHS_24 = 24 * 30 * 24 * 60 * 60 * 1000;

function isRecent(dateValue: string): boolean {
  try {
    return Date.now() - new Date(dateValue).getTime() < MONTHS_24;
  } catch {
    return false;
  }
}

export function checkContentFreshness(html: string, _baseUrl: string): CheckResult {
  void _baseUrl;
  const jsonLdBlocks =
    html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) ??
    [];
  for (const block of jsonLdBlocks) {
    try {
      const data = JSON.parse(block.replace(/<[^>]+>/g, "")) as Record<string, unknown>;
      const dateValue = (data.dateModified ?? data.datePublished) as string | undefined;
      if (dateValue) {
        return isRecent(dateValue)
          ? { status: "pass", message: "freshness_recent", details: dateValue }
          : { status: "warn", message: "freshness_stale", details: dateValue };
      }
    } catch {}
  }

  const ogMatch =
    html.match(/property=["']article:modified_time["'][^>]*content=["']([^"']+)["']/i) ??
    html.match(/property=["']article:published_time["'][^>]*content=["']([^"']+)["']/i);
  if (ogMatch?.[1]) {
    return isRecent(ogMatch[1])
      ? { status: "pass", message: "freshness_recent", details: ogMatch[1] }
      : { status: "warn", message: "freshness_stale", details: ogMatch[1] };
  }

  const timeMatch = html.match(/<time[^>]+datetime=["']([^"']+)["']/i);
  if (timeMatch?.[1]) {
    return {
      status: "warn",
      message: "freshness_stale",
      details: `<time> ${timeMatch[1]}`,
    };
  }

  return { status: "fail", message: "freshness_missing" };
}
