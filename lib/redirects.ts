/**
 * Legacy route migration contract.
 *
 * Every entry records a production (or reference-site) path that moved, the
 * new canonical target and why. `next.config.ts` turns these into HTTP
 * redirects, the legacy-article renderer uses them to rewrite old in-body
 * links, and `docs/redesign/route-migration.csv` is generated from them.
 * Paths are locale-neutral; they apply under `/en`, `/zh-hant` and `/zh-hans`.
 */
import articleIndex from "../content/legacy/article-index.json";

export type LegacyMove = {
  from: string;
  to: string;
  reason: string;
  /** Where the old path was observed. */
  evidence: "production-sitemap" | "production-nav" | "reference-repo" | "production-probe";
  /**
   * Retired rather than moved: the URL answers 410 Gone (award pass 2, 8.1.5). `to` still serves
   * the legacy-article link rewriter, which points old in-body links somewhere useful.
   */
  gone?: true;
  /**
   * Also send `from/:rest` to `to` (the page itself, not a mirrored subpath).
   * `next.config.ts` emits the zh-hk and zh-cn copies of these rules before the
   * `/:path*` catch-alls, so a prefixed subpath does not chain through `/products/aiso`.
   */
  subpaths?: true;
  /**
   * Answer 301 rather than Next's default 308 for `permanent` redirects, in every locale and from the old
   * zh-hk / zh-cn prefixes (next.config.ts). The sales pass (4 Dec 2026) requires a 301 for the AI GTM OS rename.
   */
  status301?: true;
};

export const localeMoves: LegacyMove[] = [
  { from: "/workforce", to: "/functions", reason: "Employment metaphor retired; the same functions are presented as workflows by business function", evidence: "production-sitemap" },
  { from: "/workforce/growth", to: "/functions/growth", reason: "Workforce-team page rebuilt as a function workflow page (same function, no employment metaphor)", evidence: "production-sitemap" },
  { from: "/workforce/operations", to: "/functions/operations", reason: "Workforce-team page rebuilt as a function workflow page (same function, no employment metaphor)", evidence: "production-sitemap" },
  { from: "/workforce/finance", to: "/functions/finance", reason: "Workforce-team page rebuilt as a function workflow page (same function, no employment metaphor)", evidence: "production-sitemap" },
  { from: "/workforce/hr", to: "/functions/hr", reason: "Workforce-team page rebuilt as a function workflow page (same function, no employment metaphor)", evidence: "production-sitemap" },
  { from: "/workforce/cx", to: "/functions/cx", reason: "Workforce-team page rebuilt as a function workflow page (same function, no employment metaphor)", evidence: "production-sitemap" },
  { from: "/workforce/expansion", to: "/functions/expansion", reason: "Workforce-team page rebuilt as a function workflow page (same function, no employment metaphor)", evidence: "production-sitemap" },
  { from: "/workforce/executive", to: "/functions/executive", reason: "Workforce-team page rebuilt as a function workflow page (same function, no employment metaphor)", evidence: "production-sitemap" },
  { from: "/services/ai-transformation", to: "/ai-transformation", reason: "One canonical transformation overview; service entry redirects to the hub", evidence: "production-sitemap" },
  { from: "/ai-workshop", to: "/seminars", reason: "Reference alias for the workshop page, which now resolves to Seminars in one hop (D13)", evidence: "reference-repo" },
  { from: "/workshop", to: "/seminars", reason: "D13 information architecture: workshops and training are presented under Seminars", evidence: "production-sitemap" },
  { from: "/services/ai-training", to: "/seminars", reason: "D13 information architecture: workshops and training are presented under Seminars", evidence: "production-sitemap" },
  { from: "/case-studies", to: "/cases", reason: "D13 information architecture: one case hub at /cases. Individual /case-studies/{slug} pages stay", evidence: "production-sitemap" },
  { from: "/cases-and-demos", to: "/cases", reason: "D13 information architecture: one case hub at /cases", evidence: "production-sitemap" },
  { from: "/products/website-cms", to: "/products/ai-website", reason: "D13 information architecture: product path follows the public name AI Website", evidence: "production-sitemap" },
  { from: "/products/customer-ops", to: "/products/crm-ops", reason: "D13 information architecture: product path follows the public names AI CRM and AI Ops", evidence: "production-sitemap" },
  { from: "/products/creativemax", to: "/products/content-studio", reason: "AI Content Studio is its own product page. The retired anchor is not a public href.", evidence: "production-sitemap" },
  { from: "/products/ai-buyer-os", to: "/products/ai-gtm-os", reason: "Sales pass (4 Dec 2026): the product's public name is AI GTM OS; the old AI Buyer OS path answers 301 in every locale", evidence: "production-nav", status301: true },
  { from: "/products/property-tools", to: "/products/ai-ops", reason: "AI Ops canonical path. The legacy property-tools URL redirects and is not a public name.", evidence: "production-nav" },
  { from: "/case-studies/regional-beauty-loyalty-orchestration", to: "/cases", reason: "Reference-only case with unverified metrics; case library", evidence: "reference-repo", gone: true },
  { from: "/case-studies/asia-operating-footprint", to: "/cases", reason: "Reference-only portfolio claim with unverified figures; case library", evidence: "reference-repo", gone: true },
  {
    from: "/products/aiso",
    to: "/products/geo",
    reason: "Product path renamed from AISO to GEO. The page, and any subpath, resolves to /products/geo in one hop.",
    evidence: "production-nav",
    subpaths: true,
  },
];

/** Knowledge Hub articles with no genuinely English record, as next.config.ts's Chinese-article redirects. */
const noEnglishArticles = new Set(
  (articleIndex as { slug: string; locales: { en?: { contentLanguage?: string }; "zh-hant"?: unknown } }[])
    .filter((a) => a.locales["zh-hant"] && a.locales.en?.contentLanguage !== "en")
    .map((a) => a.slug),
);

/** Resolve a locale-neutral path through the move table (single hop, no chains). */
export function resolveMove(path: string): string {
  const clean = path.replace(/\/+$/, "") || "/";
  const exact = localeMoves.find((m) => m.from === clean);
  if (exact) return exact.to;
  const nested = localeMoves.find((m) => m.subpaths && clean.startsWith(`${m.from}/`));
  return nested ? nested.to : clean;
}

/**
 * Map a link found inside a preserved legacy article to a current URL.
 * External links are returned unchanged.
 */
export function resolveLegacyHref(raw: string, locale: string): string {
  let value = raw.trim();
  const origin = value.match(/^https?:\/\/(www\.)?fimmick\.com(\/.*)?$/i);
  if (origin) value = origin[2] || "/";
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (!value.startsWith("/")) return value;
  const [pathOnly, hash = ""] = value.split("#");
  const localeMatch = pathOnly.match(/^\/(en|zh-hant|zh-hans|zh-hk|zh-cn)(?=\/|$)(.*)$/);
  let target = locale;
  let rest = pathOnly;
  if (localeMatch) {
    const seg = localeMatch[1];
    target = seg === "zh-hk" ? "zh-hant" : seg === "zh-cn" ? "zh-hans" : seg;
    rest = localeMatch[2] || "/";
  }
  const moved = resolveMove(rest);
  // A Chinese-only Knowledge Hub article has no /en page (its /en URL answers 308 to zh-hant), so an
  // English article links straight to the Traditional Chinese page.
  const article = moved.match(/^\/knowledge-hub\/([^/]+)$/);
  if (target === "en" && article && noEnglishArticles.has(decodeURIComponent(article[1]))) target = "zh-hant";
  const suffix = moved === "/" ? "" : moved;
  return `/${target}${suffix}${hash ? `#${hash}` : ""}`;
}
