import type { CheckResult } from "../types";

export function analyzeStructuredData(html: string): CheckResult {
  const jsonLd = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>/gi);
  if (jsonLd?.length) {
    return {
      status: "pass",
      message: "structured_data_found",
      details: `${jsonLd.length} block(s)`,
    };
  }
  if (html.includes("itemtype=") || html.includes("itemscope")) {
    return { status: "warn", message: "structured_data_microdata_only" };
  }
  return { status: "fail", message: "structured_data_missing" };
}
