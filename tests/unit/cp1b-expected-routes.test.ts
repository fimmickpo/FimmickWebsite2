import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { products } from "@/content/products";
import { locales } from "@/lib/i18n";
import { DRAFT_PATHS, knownLocalePaths, publicPages } from "@/lib/pages";
import { articleIndex, eventCopyOf, hasEnglish, knowledgePageCount, legacyEvents } from "@/lib/resources";
import { paths } from "@/lib/routes";
import { knowledgeCategories } from "@/app/[locale]/knowledge-hub/categories";
import { categoryLocales } from "@/lib/archive-jsonld";

/** Locale URLs the build must emit. This does not read .next. */
export function expectedPublicRoutes(): string[] {
  return knownLocalePaths();
}

/** Routes that publicPages plus pagination and events do not already name. */
export function explicitRouteDelta(routes: string[]) {
  const base = new Set<string>();
  for (const page of publicPages()) {
    for (const locale of page.locales) {
      const suffix = page.path === "/" ? "" : page.path;
      base.add(decodeURIComponent(`/${locale}${suffix}`));
    }
  }
  for (const locale of locales) {
    for (let n = 2; n <= knowledgePageCount(locale); n += 1) base.add(`/${locale}/knowledge-hub/page/${n}`);
  }
  for (const event of legacyEvents) {
    for (const locale of locales) base.add(`/${locale}/events/${event.id}`);
  }
  const extra = routes.filter((route) => !base.has(route));
  // Built, but outside the sitemap: an English article whose canonical is its event page (eventCopyOf).
  const eventCopies = extra.filter((route) => route.startsWith("/en/knowledge-hub/") && !route.includes("/category/"));
  const zhHansKnowledgeFallback = extra.filter((route) => route.startsWith("/zh-hans/knowledge-hub/"));
  const zhHantEnglishWithoutHantRecord = extra.filter((route) => route.startsWith("/zh-hant/knowledge-hub/"));
  // Served for review but noindex and outside the sitemap (lib/pages DRAFT_PATHS); a draft product page is a draft, not an unpromoted product.
  const drafts = extra.filter((route) => (DRAFT_PATHS as readonly string[]).some((path) => route.endsWith(path)));
  const unpromotedProducts = extra.filter((route) => route.includes("/products/") && !drafts.includes(route));
  // Built, but outside the sitemap: a category page in a locale where it lists no articles.
  const emptyCategories = extra.filter((route) => route.includes("/knowledge-hub/category/"));
  const named = new Set([...emptyCategories, ...eventCopies, ...zhHansKnowledgeFallback, ...zhHantEnglishWithoutHantRecord, ...unpromotedProducts, ...drafts]);
  return {
    zhHansKnowledgeFallback,
    zhHantEnglishWithoutHantRecord,
    unpromotedProducts,
    drafts,
    emptyCategories,
    eventCopies,
    unclassified: extra.filter((route) => !named.has(route)),
  };
}

const fixturePath = "scripts/v52/fixtures/expected-routes.json";

describe("CP1b expected routes", () => {
  it("matches the page registries, including the explicit extra routes", () => {
    const routes = expectedPublicRoutes();
    const delta = explicitRouteDelta(routes);
    expect(delta.unclassified).toEqual([]);
    expect(delta.zhHansKnowledgeFallback).toEqual(articleIndex.filter((article) => !article.locales["zh-hans"]).map((article) => `/zh-hans/knowledge-hub/${article.slug}`).sort());
    expect(delta.zhHantEnglishWithoutHantRecord).toEqual(articleIndex.filter((article) => hasEnglish(article) && !article.locales["zh-hant"]).map((article) => `/zh-hant/knowledge-hub/${article.slug}`).sort());
    expect(delta.emptyCategories).toEqual(knowledgeCategories.flatMap((c) => locales.filter((l) => !categoryLocales(c.sections).includes(l)).map((l) => `/${l}/knowledge-hub/category/${c.slug}`)).sort());
    expect(delta.emptyCategories).toHaveLength(3);
    expect(delta.eventCopies).toEqual(articleIndex.filter((article) => eventCopyOf(article)).map((article) => `/en/knowledge-hub/${article.slug}`).sort());
    expect(delta.eventCopies).toHaveLength(5);
    expect(delta.drafts).toEqual(DRAFT_PATHS.flatMap((path) => locales.map((locale) => `/${locale}${path}`)).sort());
    expect(delta.unpromotedProducts).toEqual(products.filter((product) => product.promoted === false).flatMap((product) => locales.map((locale) => `/${locale}${paths.product(product.id)}`)).sort());
    if (process.env.CP1B_WRITE_ROUTES === "1") {
      writeFileSync(fixturePath, `${JSON.stringify({
        provenance: {
          source: "publicPages(), knowledge-hub pages from 2, legacy events in every locale, zh-hans knowledge-hub fallbacks, zh-hant pages for English-labelled records with no zh-hant record, unpromoted product slugs, English articles whose canonical is their event page, and category pages in locales where they list no articles",
          independentOfEmittedHtml: true,
          independentOfMarkerBaseline: true,
        },
        delta,
        routes,
      }, null, 2)}\n`);
    }
    const doc = JSON.parse(readFileSync(fixturePath, "utf8"));
    expect(doc.routes).toEqual(routes);
    expect(doc.delta).toEqual(delta);
    expect(doc.routes.some((route: string) => route.includes("*"))).toBe(false);
    expect(doc.provenance.independentOfMarkerBaseline).toBe(true);
  });
});
