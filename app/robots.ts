import type { MetadataRoute } from "next";
import { canonicalOrigin, isProduction } from "@/lib/env";

/**
 * Crawl policy.
 *
 * One switch decides indexability: SITE_ENV=production (lib/env.ts), the same one
 * that drops the pages' noindex and X-Robots-Tag. Every other build, including a
 * Vercel production-target deployment without SITE_ENV, serves "Disallow: /"
 * (decided 12 Nov 2026, release runbook R2). The release runbook sets SITE_ENV for
 * the production scope at go-live. The Sitemap line (runbook R1) is written on
 * production builds only, so it first goes out with the go-live build; review
 * builds disallow everything and carry no Sitemap line.
 *
 * Allowed builds crawl the public site and disallow `/api/` — the only private
 * route. There is no admin, draft, or preview path.
 */
const AI_AND_SEARCH_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Googlebot",
  "Google-Extended",
  "Bingbot",
  "Applebot",
  "Applebot-Extended",
  "Amazonbot",
  "Meta-ExternalAgent",
  "Meta-ExternalFetcher",
  "MistralAI-User",
  "DuckAssistBot",
  "YouBot",
  "cohere-ai",
  "CCBot",
  "Bytespider",
  "LinkedInBot",
  "Twitterbot",
  "FacebookBot",
];

export default function robots(): MetadataRoute.Robots {
  if (!isProduction()) return { rules: { userAgent: "*", disallow: "/" } };
  const rule = { allow: "/", disallow: ["/api/"] };
  return {
    rules: [
      { userAgent: "*", ...rule },
      { userAgent: AI_AND_SEARCH_CRAWLERS, ...rule },
    ],
    sitemap: `${canonicalOrigin}/sitemap.xml`,
  };
}
