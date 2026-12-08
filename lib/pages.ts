import { solutions } from "@/content/solutions";
import { products, promotedProducts } from "@/content/products";
import { workstreams } from "@/content/transformation";
import { services } from "@/content/services";
import { industries } from "@/content/industries";
import { cases } from "@/content/cases";
import { members } from "@/content/ecosystem";
import { aboutPages } from "@/content/company";
import { businessFunctions } from "@/content/functions";
import { capabilities } from "@/content/platform-pages";
import { knowledgeCategories } from "@/app/[locale]/knowledge-hub/categories";
import { articleIndex, articleIndexedLocales, eventCopyOf, hasEnglish, knowledgePageCount, legacyEvents } from "./resources";
import { locales, type LegacyLocale } from "./i18n";
import { DRAFT_PATHS } from "./draft-paths.mjs";
import { categoryLocales } from "./archive-jsonld";
import { paths } from "./routes";

/** Release date of the rebuilt pages (genuine modification date for sitemaps). */
export const REBUILD_DATE = "2026-09-28";

export type PublicPage = { path: string; lastModified: string; locales: LegacyLocale[]; kind: string };

/** Every canonical public page, locale-neutral. Used by the sitemap and tests. */
export function publicPages(): PublicPage[] {
  const all: LegacyLocale[] = ["en", "zh-hant", "zh-hans"];
  const page = (path: string, kind: string, lastModified = REBUILD_DATE, locales = all): PublicPage => ({ path, kind, lastModified, locales });
  const list: PublicPage[] = [
    page("/", "home"),
    page("/solutions", "hub"),
    ...solutions.map((s) => page(`/solutions/${s.id}`, "solution")),
    page("/products", "hub"),
    // AI Content Studio is a section of /products/aip (listed below), not a page of its own.
    ...promotedProducts.filter((p) => p.id !== "creativemax").map((p) => page(paths.product(p.id), "product")),
    page("/platform", "platform"),
    page("/platform/integrations", "platform"),
    page("/platform/governance", "platform"),
    page("/platform/architecture", "platform"),
    page("/platform/agents", "platform"),
    page("/platform/marketplace", "platform"),
    page("/platform/pricing", "platform"),
    ...capabilities.map((c) => page(`/platform/${c.id}`, "capability")),
    page("/functions", "hub"),
    ...businessFunctions.map((f) => page(`/functions/${f.id}`, "function")),
    page("/ai-transformation", "hub"),
    ...workstreams.map((w) => page(`/ai-transformation/${w.id}`, "workstream")),
    page("/services", "hub"),
    page("/growth", "hub"),
    ...services.filter((s) => !s.canonicalPath).map((s) => page(`/services/${s.id}`, "service")),
    page("/industries", "hub"),
    ...industries.map((i) => page(`/industries/${i.id}`, "industry")),
    ...cases.map((c) => page(`/case-studies/${c.slug}`, "case")),
    page("/resources", "hub"),
    page("/insights", "resource"),
    page("/resources/guides", "resource"),
    page("/resources/videos", "resource"),
    page("/knowledge-hub", "hub"),
    // A category page is listed only in the locales where it shows articles (6 Dec 2026: three English pages showed none).
    ...knowledgeCategories.map((c) => page(`/knowledge-hub/category/${encodeURIComponent(c.slug)}`, "category", REBUILD_DATE, categoryLocales(c.sections))),
    page("/events", "hub"),
    page("/fimmick-ecosystem", "hub"),
    ...members.map((m) => page(`/fimmick-ecosystem/${m.id}`, "member")),
    page("/about", "hub", "2026-12-05"),
    ...aboutPages.map((a) => page(`/about/${a}`, "about", "2026-12-05")),
    page("/how-to-start", "conversion"),
    page("/contact", "conversion"),
    page("/privacy", "legal", "2026-05-01"),
    page("/terms", "legal", "2026-05-01"),
    page("/cookies", "legal", "2026-05-01"),
    page("/data-deletion", "legal", "2026-11-07"),
    page("/cases", "hub", "2026-12-05"),
    ...["property", "b2b-exporter", "education", "food-and-beverage", "hospitality", "cross-border-ecommerce"].map((slug) => page(`/cases/${slug}`, "case", "2026-11-07")),
    page("/partners", "hub", "2026-11-07"),
    page("/seminars", "hub", "2026-11-07"),
    page("/scan", "conversion", "2026-11-07"),
    page("/search", "utility", "2026-12-08"),
    page("/products/aip", "product", "2026-11-07"),
    page("/products/ai-ops", "product", "2026-12-02"),
    page("/products/content-studio", "product", "2026-12-02"),
    page("/products/content-calendar", "product", "2026-11-30"),
    page("/products/ad-copilot", "product", "2026-11-30"),
    page("/products/ai-gtm-os", "product", "2026-12-04"),
    page("/products/ai-sme-solution", "product", "2026-12-02"),
    page("/products/ai-creator-studio", "product", "2026-12-02"),
    page("/solutions/property", "solution", "2026-11-07"),
    page("/solutions/management", "solution", "2026-11-07"),
  ];
  for (const article of articleIndex) {
    // Chinese "en" records have no /en page (8.1.1).
    // An English event copy is listed under its event page instead (eventCopyOf).
    const locales = articleIndexedLocales(article);
    list.push({ path: `/knowledge-hub/${article.slug}`, kind: "article", lastModified: article.modified || article.published, locales });
  }
  // The legacy events exist in English only; their Chinese URLs point their canonical at English (8.1.6).
  for (const event of legacyEvents) list.push(page(`/events/${event.id}`, "event", REBUILD_DATE, ["en"]));
  const refreshed = new Set([
    "/",
    "/products",
    "/solutions",
    "/services",
    "/about",
    "/scan",
    ...["geo", "ai-website", "content-studio", "content-calendar", "ad-copilot", "social-listening", "crm-ops", "ai-ops", "aip", "ai-gtm-os", "ai-sme-solution", "ai-creator-studio"].map((slug) => `/products/${slug}`),
    ...["content-production", "customer-engagement", "market-intelligence", "website-operations", "property", "management"].map((slug) => `/solutions/${slug}`),
  ]);
  // A refresh date only moves a page's date forward: /products/ai-gtm-os (4 Dec) kept 2 Dec before.
  const touch = (paths: Set<string>, date: string) => {
    for (const item of list) if (paths.has(item.path) && item.lastModified < date) item.lastModified = date;
  };
  touch(refreshed, "2026-12-02");
  // 8 Dec 2026, phase 2 copy pass: the pages whose published copy changed (the R9 golden keys that moved).
  touch(
    new Set([
      "/",
      "/products",
      "/solutions",
      "/services",
      ...["ad-copilot", "ai-creator-studio", "ai-gtm-os", "ai-ops", "ai-sme-solution", "ai-website", "aip", "content-studio", "crm-ops", "geo"].map((slug) => `/products/${slug}`),
      ...["content-production", "customer-engagement", "management", "market-intelligence", "property", "website-operations"].map((slug) => `/solutions/${slug}`),
      ...["business-intelligence", "crm-sales", "customer-experience", "data-hub", "digital-experience", "digitalmarketing", "ecommerce-growth", "koc-community", "marketing-automation", "seo-aeo", "social-listening", "workflow-automation"].map((slug) => `/services/${slug}`),
    ]),
    "2026-12-08",
  );
  return list;
}

/** Locale URLs the build emits. The raw 404 gate uses the same set, so a real page is not treated as unknown. */
/** Draft pages (lib/draft-paths.mjs): served for review, noindex, outside the sitemap and publicPages. */
export { DRAFT_PATHS };

export function knownLocalePaths(): string[] {
  const routes = new Set<string>();
  for (const path of DRAFT_PATHS) for (const locale of locales) routes.add(`/${locale}${path}`);
  for (const page of publicPages()) {
    for (const locale of page.locales) {
      const suffix = page.path === "/" ? "" : page.path;
      routes.add(decodeURIComponent(`/${locale}${suffix}`));
    }
  }
  for (const locale of locales) {
    for (let n = 2; n <= knowledgePageCount(locale); n += 1) routes.add(`/${locale}/knowledge-hub/page/${n}`);
  }
  for (const event of legacyEvents) {
    for (const locale of locales) routes.add(`/${locale}/events/${event.id}`);
  }
  for (const article of articleIndex) {
    if (!article.locales["zh-hans"]) routes.add(`/zh-hans/knowledge-hub/${article.slug}`);
    if (hasEnglish(article) && !article.locales["zh-hant"]) routes.add(`/zh-hant/knowledge-hub/${article.slug}`);
    if (eventCopyOf(article)) routes.add(`/en/knowledge-hub/${article.slug}`);
  }
  // Every category page is still built in every locale (its production URL keeps working); the sitemap
  // lists only the locales where it shows articles.
  for (const c of knowledgeCategories) for (const locale of locales) routes.add(`/${locale}/knowledge-hub/category/${c.slug}`);
  for (const product of products) {
    if (product.promoted !== false) continue;
    for (const locale of locales) routes.add(`/${locale}${paths.product(product.id)}`);
  }
  return [...routes].sort();
}
