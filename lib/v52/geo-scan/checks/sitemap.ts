import type { PublicUrlFetch } from "../public-url";
import type { CheckResult } from "../types";
import { GEO_SCAN_USER_AGENT } from "../user-agent";

async function findSitemapUrl(
  baseUrl: string,
  fetcher: PublicUrlFetch,
  onFallback: () => void,
): Promise<string> {
  try {
    const response = await fetcher(new URL("/robots.txt", baseUrl).toString(), {
      headers: { "User-Agent": GEO_SCAN_USER_AGENT },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const text = await response.text();
      const match = text.match(/^Sitemap:\s*(.+)$/im);
      if (match?.[1]) return match[1].trim();
    }
  } catch {
    onFallback();
  }
  return new URL("/sitemap.xml", baseUrl).toString();
}

export async function checkSitemap(
  baseUrl: string,
  fetcher: PublicUrlFetch,
): Promise<CheckResult> {
  let fallback = false;
  try {
    const sitemapUrl = await findSitemapUrl(baseUrl, fetcher, () => {
      fallback = true;
    });
    const response = await fetcher(sitemapUrl, {
      headers: { "User-Agent": GEO_SCAN_USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const observedAbsence = response.status === 404 || response.status === 410;
      if (observedAbsence) {
        return fallback
          ? {
              status: "fail",
              message: "sitemap_missing",
              diagnostic: { collection: "failed", reason: "fetch-failed" },
            }
          : { status: "fail", message: "sitemap_missing" };
      }
      return {
        status: "fail",
        message: "sitemap_fetch_error",
        diagnostic: { collection: "failed", reason: "fetch-failed" },
      };
    }
    const result = analyzeSitemapXml(await response.text());
    return fallback
      ? { ...result, diagnostic: { collection: "partial", reason: "fetch-failed" } }
      : result;
  } catch {
    return {
      status: "fail",
      message: "sitemap_fetch_error",
      diagnostic: { collection: "failed", reason: "fetch-failed" },
    };
  }
}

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
