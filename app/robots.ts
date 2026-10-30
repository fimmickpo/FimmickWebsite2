import type { MetadataRoute } from "next";
import { canonicalOrigin } from "@/lib/env";

/**
 * Crawl policy.
 *
 * The live production deployment does not set SITE_ENV, so that variable cannot
 * be the only gate (it currently ships `Disallow: /`). A Vercel production
 * deployment sets VERCEL_ENV=production; preview sets VERCEL_ENV=preview, and a
 * local build sets neither, so both still disallow everything.
 *
 * SITE_ENV=production is still honoured. CI and the release check build with it
 * and assert an allow-list robots.txt, and this change cannot add an env var
 * to that workflow.
 *
 * Allowed builds crawl the public site and disallow `/api/` — the only private
 * route. There is no admin, draft, or preview path.
 */
const AI_AND_SEARCH_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "PerplexityBot",
  "Google-Extended",
  "Googlebot",
  "Bingbot",
  "Applebot-Extended",
  "CCBot",
];

function allowCrawling(): boolean {
  return process.env.VERCEL_ENV === "production" || process.env.SITE_ENV === "production";
}

export default function robots(): MetadataRoute.Robots {
  if (!allowCrawling()) return { rules: { userAgent: "*", disallow: "/" } };
  const rule = { allow: "/", disallow: ["/api/"] };
  return {
    rules: [
      { userAgent: "*", ...rule },
      { userAgent: AI_AND_SEARCH_CRAWLERS, ...rule },
    ],
    sitemap: `${canonicalOrigin}/sitemap.xml`,
  };
}
