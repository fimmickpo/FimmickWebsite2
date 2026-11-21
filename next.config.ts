import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import { assertKhPinPayload } from "@/scripts/v52/generate-kh-hans-pins.mjs";
import { localeMoves } from "./lib/redirects";
import { pageCountFor } from "./lib/knowledge-paging";

assertKhPinPayload();

/**
 * Knowledge-hub articles with no English page: their "en" record is Chinese text (8.1.1), or there is
 * no "en" record at all. Either way they live under zh-hant, so /en/knowledge-hub/<slug> (which the
 * language switch links to) goes there instead of answering 404.
 */
const articleIndex = JSON.parse(readFileSync(join(process.cwd(), "content", "legacy", "article-index.json"), "utf8")) as {
  slug: string;
  locales: { en?: { contentLanguage: string }; "zh-hant"?: unknown; "zh-hans"?: unknown };
}[];
const chineseArticles = articleIndex
  .filter((a) => a.locales["zh-hant"] && (!a.locales.en || a.locales.en.contentLanguage !== "en"))
  .map((a) => a.slug);

/**
 * Knowledge Hub page numbers that exist in another locale but not this one (English has fewer
 * pages). The language switch links to the same page number, so those go to the locale's hub.
 */
const knowledgeLocales = ["en", "zh-hant", "zh-hans"] as const;
const maxKnowledgePage = Math.max(...knowledgeLocales.map((l) => pageCountFor(articleIndex, l)));
const missingKnowledgePages = knowledgeLocales.flatMap((locale) => {
  const pages: { source: string; destination: string; permanent: true }[] = [];
  for (let n = pageCountFor(articleIndex, locale) + 1; n <= maxKnowledgePage; n += 1) {
    pages.push({ source: `/${locale}/knowledge-hub/page/${n}`, destination: `/${locale}/knowledge-hub`, permanent: true });
  }
  return pages;
});
/** Moved pages; the two retired case studies answer 410 from their own route instead. */
const moved = localeMoves.filter((move) => !move.gone);

const indexable = process.env.SITE_ENV === "production";

/**
 * Content Security Policy, in two parts.
 *
 * Enforced now: the directives nothing on the site relies on breaking (framing, <base>, plugins,
 * form targets). The scan form posts to /api/scan on this origin, so form-action 'self' holds.
 *
 * Report-only: the full policy. The locked catalog markup still uses inline event handlers
 * (onclick on the menu buttons), Next.js streams inline scripts, ChromeBehavior runs the hero
 * script from a blob: URL and GTM can load further tags in production, so script-src needs
 * 'unsafe-inline' and blob: today. Violations go to /api/csp-report (one log line each); once a production week is
 * clean, move these into the enforced header (release runbook).
 */
const GOOGLE = "https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com";
const enforcedCsp = ["frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "form-action 'self'"].join("; ");
const reportOnlyCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' blob: ${GOOGLE}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${GOOGLE}`,
  "font-src 'self' data:",
  "media-src 'self' blob:",
  `connect-src 'self' ${GOOGLE}`,
  "frame-src https://www.googletagmanager.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  enforcedCsp,
  // A report-only policy needs a destination: WebKit ignores one without it and logs an error.
  "report-uri /api/csp-report",
  "report-to csp",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=()" },
  // One year, this host only. includeSubDomains and preload are a release-owner decision: other
  // fimmick.com subdomains (for example aip.fimmick.com) would have to be HTTPS-only first.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Content-Security-Policy", value: enforcedCsp },
  { key: "Content-Security-Policy-Report-Only", value: reportOnlyCsp },
  { key: "Reporting-Endpoints", value: 'csp="/api/csp-report"' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    globalNotFound: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: indexable ? securityHeaders : [...securityHeaders, { key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Font files carry their version in the name (renamed when they change), 8.2.4.
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // The v5.2 sheets, the locked hero script and sheet, and the hero media keep stable names (not
        // content hashes), so they are cached for an hour and revalidated in the background, instead
        // of revalidating on every visit (max-age=0).
        source: "/v52/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
      {
        source: "/hero-c2.:ext(css|js)",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
      {
        source: "/assets/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        // The Noto stylesheet keeps a stable name while its contents change (scripts/build-noto-subset.mjs),
        // so it must not take the immutable rule above; this later rule replaces that header.
        source: "/fonts/noto-sans-tc.css",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
      {
        // Brand files keep stable names, so they are cached for a day and revalidated in the background.
        source: "/brand/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  async redirects() {
    const moves = moved.flatMap((move) => {
      const exact = { source: `/:locale(en|zh-hant|zh-hans)${move.from}`, destination: `/:locale${move.to}`, permanent: true as const };
      return move.subpaths ? [exact, { source: `/:locale(en|zh-hant|zh-hans)${move.from}/:path*`, destination: `/:locale${move.to}`, permanent: true as const }] : [exact];
    });
    // Rules run in order and the first match wins, so the specific single-hop rules come first and
    // no old link takes two redirects to reach its page (8.1.5).
    return [
      // Root follows production behaviour (language home). Temporary so a
      // future language-negotiation decision is not cached by clients.
      { source: "/", destination: "/en", permanent: false },
      // An old locale prefix on a moved path goes straight to the final URL.
      // /zh-hk/products/aiso and /zh-cn/products/aiso (and their subpaths) are
      // in this list, ahead of the /zh-hk/:path* and /zh-cn/:path* catch-alls.
      ...moved.flatMap((move) => [
        { source: `/zh-hk${move.from}`, destination: `/zh-hant${move.to}`, permanent: true as const },
        { source: `/zh-cn${move.from}`, destination: `/zh-hans${move.to}`, permanent: true as const },
        ...(move.subpaths
          ? [
              { source: `/zh-hk${move.from}/:path*`, destination: `/zh-hant${move.to}`, permanent: true as const },
              { source: `/zh-cn${move.from}/:path*`, destination: `/zh-hans${move.to}`, permanent: true as const },
            ]
          : []),
      ]),
      // Chinese articles: the /en URL and the old prefix-less URL go straight to zh-hant (308).
      ...chineseArticles.flatMap((slug) => [
        { source: `/en/knowledge-hub/${slug}`, destination: `/zh-hant/knowledge-hub/${slug}`, permanent: true },
        { source: `/knowledge-hub/${slug}`, destination: `/zh-hant/knowledge-hub/${slug}`, permanent: true },
      ]),
      // Knowledge Hub pages are static paths (8.2.1): an old ?page=N link goes to /page/N (N ≥ 2;
      // ?page=1 is the hub itself) and /page/1 to the hub, each in one hop.
      { source: "/:locale(en|zh-hant|zh-hans)/knowledge-hub", has: [{ type: "query", key: "page", value: "(?<page>[2-9]|[1-9]\\d+)" }], destination: "/:locale/knowledge-hub/page/:page", permanent: true },
      { source: "/knowledge-hub", has: [{ type: "query", key: "page", value: "(?<page>[2-9]|[1-9]\\d+)" }], destination: "/en/knowledge-hub/page/:page", permanent: true },
      { source: "/:locale(en|zh-hant|zh-hans)/knowledge-hub/page/1", destination: "/:locale/knowledge-hub", permanent: true },
      ...missingKnowledgePages,
      // Reference-site Traditional Chinese prefix → production convention.
      { source: "/zh-hk", destination: "/zh-hant", permanent: true },
      { source: "/zh-hk/:path*", destination: "/zh-hant/:path*", permanent: true },
      // Simplified Chinese alias used by some older links.
      { source: "/zh-cn", destination: "/zh-hans", permanent: true },
      { source: "/zh-cn/:path*", destination: "/zh-hans/:path*", permanent: true },
      // Pre-locale WordPress URLs still linked from old material.
      { source: "/knowledge-hub", destination: "/en/knowledge-hub", permanent: true },
      { source: "/events", destination: "/en/events", permanent: true },
      { source: "/knowledge-hub/category/:category", destination: "/en/knowledge-hub/category/:category", permanent: true },
      { source: "/events/:slug", destination: "/en/events/:slug", permanent: true },
      { source: "/knowledge-hub/:slug", destination: "/en/knowledge-hub/:slug", permanent: true },
      ...moves,
    ];
  },
};

export default nextConfig;
