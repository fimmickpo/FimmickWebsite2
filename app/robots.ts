import type { MetadataRoute } from "next";

/**
 * Crawl policy.
 *
 * The live production deployment does not set SITE_ENV, so that variable cannot
 * be the only gate. A Vercel production deployment sets VERCEL_ENV=production;
 * preview sets VERCEL_ENV=preview, and a local build sets neither, so both
 * still disallow everything.
 *
 * SITE_ENV=production is still honoured. CI builds with it. The Sitemap line
 * is omitted until domain cutover: the sitemap lists another host's URLs.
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
  };
}
