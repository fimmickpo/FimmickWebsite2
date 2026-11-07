import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { products } from "@/content/products";
import { locales } from "@/lib/i18n";
import { publicPages } from "@/lib/pages";
import { articleIndex, hasEnglish, knowledgePageCount, legacyEvents } from "@/lib/resources";
import { paths } from "@/lib/routes";

/** Locale URLs the build must emit. This does not read .next. */
export function expectedPublicRoutes(): string[] {
  const routes = new Set<string>();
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
  // knowledge-hub/[slug] emits zh-hans for every article. publicPages omits a
  // locale when the article has no record in that locale.
  for (const article of articleIndex) {
    if (!article.locales["zh-hans"]) routes.add(`/zh-hans/knowledge-hub/${article.slug}`);
    if (hasEnglish(article) && !article.locales["zh-hant"]) routes.add(`/zh-hant/knowledge-hub/${article.slug}`);
  }
  // products/[slug] emits every product. publicPages lists promoted products only.
  for (const product of products) {
    if (product.promoted !== false) continue;
    for (const locale of locales) routes.add(`/${locale}${paths.product(product.id)}`);
  }
  return [...routes].sort();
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
  const zhHansKnowledgeFallback = extra.filter((route) => route.startsWith("/zh-hans/knowledge-hub/"));
  const zhHantEnglishWithoutHantRecord = extra.filter((route) => route.startsWith("/zh-hant/knowledge-hub/"));
  const unpromotedProducts = extra.filter((route) => route.includes("/products/"));
  const named = new Set([...zhHansKnowledgeFallback, ...zhHantEnglishWithoutHantRecord, ...unpromotedProducts]);
  return {
    zhHansKnowledgeFallback,
    zhHantEnglishWithoutHantRecord,
    unpromotedProducts,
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
    expect(delta.unpromotedProducts).toEqual(products.filter((product) => product.promoted === false).flatMap((product) => locales.map((locale) => `/${locale}${paths.product(product.id)}`)).sort());
    if (process.env.CP1B_WRITE_ROUTES === "1") {
      writeFileSync(fixturePath, `${JSON.stringify({
        provenance: {
          source: "publicPages(), knowledge-hub pages from 2, legacy events in every locale, zh-hans knowledge-hub fallbacks, zh-hant pages for English-labelled records with no zh-hant record, and unpromoted product slugs",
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
