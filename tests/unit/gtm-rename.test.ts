import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { knownLocalePaths } from "@/lib/pages";
import { localeMoves, resolveMove } from "@/lib/redirects";
import { v52Catalog, v52Route } from "@/lib/v52/catalog";
import { publishedChrome, publishedMain } from "../helpers/published";

/**
 * Sales pass (4 Dec 2026, CLAUDE-CODE-BATCH-MANIFEST §3): AI Buyer OS is now AI GTM OS. The old
 * /products/ai-buyer-os answers 301 to /products/ai-gtm-os in en, zh-hant and zh-hans, the new path is a
 * page, and no page, menu or catalog entry shows the old name or links the old path.
 */
const locales = ["en", "zh-hant", "zh-hans"] as const;

describe("AI GTM OS rename", () => {
  it("301s the old slug in every locale, and from the old zh-hk / zh-cn prefixes, in one hop", async () => {
    const rules = await nextConfig.redirects!();
    const expected: [string, string][] = [
      ...locales.map((l): [string, string] => [`/${l}/products/ai-buyer-os`, `/${l}/products/ai-gtm-os`]),
      ["/zh-hk/products/ai-buyer-os", "/zh-hant/products/ai-gtm-os"],
      ["/zh-cn/products/ai-buyer-os", "/zh-hans/products/ai-gtm-os"],
    ];
    for (const [from, to] of expected) {
      const first = rules.find((r) => r.source === from);
      expect(first, from).toBeDefined();
      expect(first, from).toMatchObject({ destination: to, statusCode: 301 });
      // The exact rule precedes any pattern that could also match the old path.
      expect(rules.indexOf(first!), from).toBeLessThan(rules.findIndex((r) => r.source.startsWith("/zh-hk/:path") || r.source.startsWith("/:locale")));
    }
    expect(resolveMove("/products/ai-buyer-os")).toBe("/products/ai-gtm-os");
    expect(localeMoves.filter((m) => m.from === "/products/ai-gtm-os")).toEqual([]);
  });

  it("serves the new slug as a page in every locale and retires the old one", () => {
    const known = new Set(knownLocalePaths());
    for (const l of locales) {
      expect(known.has(`/${l}/products/ai-gtm-os`), l).toBe(true);
      expect(known.has(`/${l}/products/ai-buyer-os`), l).toBe(false);
    }
    expect(v52Route("products/ai-gtm-os")).toBe("/products/ai-gtm-os");
    expect(v52Catalog().pages["products/ai-buyer-os"]).toBeUndefined();
  });

  it("shows AI GTM OS, never the retired name, on the product page, the hub, Home and the menus", () => {
    for (const l of locales) {
      const texts = [publishedMain(l, "products/ai-gtm-os"), publishedMain(l, "products"), publishedMain(l, "home"), publishedChrome(l).header, publishedChrome(l).footer];
      for (const text of texts) {
        expect(text).not.toContain("AI Buyer OS");
        expect(text).not.toContain(`/${l}/products/ai-buyer-os`);
      }
      // The retired buying-and-merchandising pitch stays off the GTM page, the hub and the Products menu
      // (the Solutions menu's own "buying and merchandising teams" scenario is a different page).
      const header = publishedChrome(l).header;
      const productsMenu = header.slice(header.indexOf('id="dd0"'), header.indexOf('id="dd1"')) + header.slice(header.indexOf('id="mms0"'), header.indexOf('id="mms1"'));
      for (const text of [publishedMain(l, "products/ai-gtm-os"), publishedMain(l, "products"), productsMenu]) {
        expect(text).not.toMatch(/buying and merchandising|採購及商品|采购及商品/i);
      }
      expect(publishedMain(l, "products")).toContain(`/${l}/products/ai-gtm-os`);
      expect(publishedChrome(l).header).toContain(`/${l}/products/ai-gtm-os`);
      expect(publishedChrome(l).header).toContain("AI GTM OS");
      expect(publishedChrome(l).header).not.toMatch(/>BUY</);
    }
  });

  it("keeps the retired pitch and 'free' scan wording out of every locale's catalog metadata", () => {
    // zh-Hans metadata comes from catalog.hans; a stale override there would keep the old pitch (D3, rename).
    const cat = v52Catalog();
    const meta = (id: string) => [
      ...(["en", "zh-hant"] as const).flatMap((l) => [cat.pages[id]?.[l]?.title, cat.pages[id]?.[l]?.description]),
      cat.hans[id]?.title,
      cat.hans[id]?.description,
    ].filter(Boolean).join("\n");
    expect(meta("products/ai-gtm-os")).not.toMatch(/AI Buyer OS|buying and merchandising|採購及商品|采购及商品/i);
    for (const id of Object.keys(cat.pages)) {
      if (id === "scan") {
        expect(meta(id), id).toMatch(/free GEO readiness scan|免費 GEO 就緒度掃描|免费 GEO 就绪度扫描/i);
        continue;
      }
      expect(meta(id), id).not.toMatch(/免費|免费|for free|free GEO|free scan/i);
    }
  });

  it("keeps /products/aip live with the full Platform name and no bare AIP chip", () => {
    const known = new Set(knownLocalePaths());
    for (const l of locales) {
      expect(known.has(`/${l}/products/aip`), l).toBe(true);
      expect(publishedChrome(l).header).not.toMatch(/>AIP</);
      expect(publishedMain(l, "products")).toContain("FIMMICK AI Platform");
    }
  });
});
