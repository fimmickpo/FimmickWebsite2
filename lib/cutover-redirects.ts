/**
 * Signed-off redirect map (Mia, 30 Oct 2026, 23:35), in first-match order.
 *
 * A rule is served only when its target page already exists in this repo.
 * The others stay in `CUTOVER_PENDING` and are not passed to `next.config.ts`.
 * `/products/aiso` → `/products/geo` is intentionally absent (another PR).
 *
 * zh-hk and zh-cn copies are generated from the same stems as the :loc rules
 * and are inserted ahead of the `/zh-hk/:path*` and `/zh-cn/:path*` catch-alls.
 * Specific stems come before the wildcards that would otherwise swallow them
 * (retired case slugs before `case-studies/:slug`, cx before the other
 * function/workforce pages, platform capabilities that wait on /products/aip
 * before the pages that already go to /products).
 */
export type CutoverRule = {
  source: string;
  destination: string;
  /** Locale-neutral page that must exist before this rule is served. */
  page: string;
  /** Where next.config inserts the rule once it is active. */
  slot: "prefix" | "prelocale" | "locale";
};

type Stem = { source: string; destination: string; page: string };

const stems: Stem[] = [
  { source: "/platform/:p(creative-studio|data-analysis|intelligence|marketing-strategy|workflow-automation)", destination: "/products/aip", page: "/products/aip" },
  { source: "/platform/:p(agents|architecture|governance|integrations|marketplace|pricing)", destination: "/products", page: "/products" },
  { source: "/platform", destination: "/products", page: "/products" },
  { source: "/products/website-cms", destination: "/products/ai-website", page: "/products/ai-website" },
  { source: "/products/creativemax", destination: "/products/aip", page: "/products/aip" },
  { source: "/fimmick-ecosystem/aip", destination: "/products/aip", page: "/products/aip" },
  { source: "/fimmick-ecosystem/:p(kocmax|adfocate|kinnso|50-add-oil|eldage)", destination: "/about#group", page: "/about" },
  { source: "/fimmick-ecosystem", destination: "/about#group", page: "/about" },
  { source: "/products/:p(customer-ops|whatsapp-aigc)", destination: "/crm-ops", page: "/crm-ops" },
  { source: "/services/crm-sales", destination: "/crm-ops", page: "/crm-ops" },
  { source: "/services/ai-training", destination: "/seminars", page: "/seminars" },
  { source: "/services/ai-transformation", destination: "/products", page: "/products" },
  { source: "/ai-workshop", destination: "/seminars", page: "/seminars" },
  { source: "/industries/property-real-estate", destination: "/industries/property", page: "/industries/property" },
  { source: "/industries/healthcare-wellness", destination: "/industries/healthcare", page: "/industries/healthcare" },
  { source: "/industries/:p(b2b-professional-services|beauty-luxury|financial-services|food-beverage|hospitality-travel|retail-ecommerce)", destination: "/industries", page: "/industries" },
  { source: "/case-studies/:slug(regional-beauty-loyalty-orchestration|asia-operating-footprint)", destination: "/cases", page: "/cases" },
  { source: "/case-studies/:slug", destination: "/cases/:slug", page: "/cases/:slug" },
  { source: "/:p(case-studies|cases-and-demos)", destination: "/cases", page: "/cases" },
  { source: "/:p(events|workshop)", destination: "/seminars", page: "/seminars" },
  { source: "/events/:slug+", destination: "/seminars/past", page: "/seminars/past" },
  { source: "/about/:p+", destination: "/about", page: "/about" },
  { source: "/ai-transformation/:p+", destination: "/products", page: "/products" },
  { source: "/ai-transformation", destination: "/products", page: "/products" },
  { source: "/:f(functions|workforce)/cx", destination: "/crm-ops", page: "/crm-ops" },
  { source: "/:f(functions|workforce)/:p(growth|operations|finance|hr|expansion|executive)", destination: "/products", page: "/products" },
  { source: "/:f(functions|workforce)", destination: "/products", page: "/products" },
  { source: "/solutions/content-production", destination: "/products/aip", page: "/products/aip" },
  { source: "/solutions/customer-engagement", destination: "/crm-ops", page: "/crm-ops" },
  { source: "/solutions/market-intelligence", destination: "/products/social-listening", page: "/products/social-listening" },
  { source: "/solutions/website-operations", destination: "/products/ai-website", page: "/products/ai-website" },
  { source: "/solutions", destination: "/products", page: "/products" },
  { source: "/growth", destination: "/products", page: "/products" },
  { source: "/how-to-start", destination: "/scan", page: "/scan" },
];

function expand(stem: Stem): CutoverRule[] {
  return [
    { source: `/zh-hk${stem.source}`, destination: `/zh-hant${stem.destination}`, page: stem.page, slot: "prefix" },
    { source: `/zh-cn${stem.source}`, destination: `/zh-hans${stem.destination}`, page: stem.page, slot: "prefix" },
    { source: `/:loc(en|zh-hant|zh-hans)${stem.source}`, destination: `/:loc${stem.destination}`, page: stem.page, slot: "locale" },
  ];
}

/** Full map. Order is first-match: every zh-hk rule, then every zh-cn rule, then pre-locale, then :loc. */
export const cutoverRedirects: CutoverRule[] = [
  ...stems.flatMap((stem) => expand(stem).filter((rule) => rule.source.startsWith("/zh-hk"))),
  ...stems.flatMap((stem) => expand(stem).filter((rule) => rule.source.startsWith("/zh-cn"))),
  { source: "/events", destination: "/en/seminars", page: "/seminars", slot: "prelocale" },
  { source: "/events/:slug", destination: "/en/seminars/past", page: "/seminars/past", slot: "prelocale" },
  ...stems.flatMap((stem) => expand(stem).filter((rule) => rule.slot === "locale")),
  { source: "/:p(solutions|platform)", destination: "/en/products", page: "/products", slot: "locale" },
];

/**
 * Target pages this repo already renders. Kept as a literal so `next.config.ts`
 * does not import the content catalogue. Tests check it against `publicPages()`.
 */
const LIVE_PAGES = new Set(["/products", "/products/social-listening", "/about", "/industries"]);

export function ruleIsLive(rule: CutoverRule): boolean {
  return LIVE_PAGES.has(rule.page);
}

/** Not imported by next.config.ts. Each rule waits until `page` is a real route. */
export const CUTOVER_PENDING: CutoverRule[] = cutoverRedirects.filter((rule) => !ruleIsLive(rule));

export function activeCutoverRedirects(slot: CutoverRule["slot"]): { source: string; destination: string; permanent: true }[] {
  return cutoverRedirects
    .filter((rule) => rule.slot === slot && ruleIsLive(rule))
    .map(({ source, destination }) => ({ source, destination, permanent: true as const }));
}
