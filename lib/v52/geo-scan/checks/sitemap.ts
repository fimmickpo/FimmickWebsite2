import type { CheckResult } from "../types";

export function analyzeSitemapXml(xml: string): CheckResult {
  const urls = (xml.match(/<url>/gi) ?? []).length + (xml.match(/<sitemap>/gi) ?? []).length;
  if (urls >= 10) {
    return { status: "pass", message: "sitemap_good", details: `${urls} URLs` };
  }
  if (urls >= 1) {
    return { status: "warn", message: "sitemap_sparse", details: `${urls} URLs` };
  }
  return { status: "fail", message: "sitemap_missing" };
}
