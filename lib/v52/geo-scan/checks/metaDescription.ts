import type { CheckResult } from "../types";

export function checkMetaDescription(html: string, _baseUrl: string): CheckResult {
  void _baseUrl;
  const match =
    html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']{1,500})["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']{1,500})["'][^>]*name=["']description["']/i);

  if (!match?.[1]) return { status: "fail", message: "meta_desc_missing" };

  const length = match[1].trim().length;
  if (length >= 50 && length <= 160) {
    return { status: "pass", message: "meta_desc_good", details: `${length} chars` };
  }
  return {
    status: "warn",
    message: "meta_desc_length",
    details: `${length} chars (target 50–160)`,
  };
}
