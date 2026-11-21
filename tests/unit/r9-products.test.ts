import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductDetail } from "@/components/v52/pages/ProductDetail";
import { migratedProductSlugs, productDetail, productFaqItems } from "@/lib/v52/pages/products";
import { faqItems } from "@/lib/v52/structured-data";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import type { Locale } from "@/lib/i18n";

/**
 * R9 (product detail): the component renders the same document as the catalog's locked HTML (after the public
 * render pass), for every product and locale. Compared as a token stream: tags with sorted attributes
 * and decoded, whitespace-collapsed text. Whitespace between tags and the meaningless data-static
 * attribute are ignored.
 */
const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
function tokens(html: string): string[] {
  const out: string[] = [];
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      const m = part.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*)>$/);
      if (!m) throw new Error(`bad tag ${part}`);
      const attrs = [...m[3].matchAll(/([a-zA-Z-:]+)="([^"]*)"/g)].filter(([, k]) => k !== "data-static").map(([, k, v]) => `${k}=${decode(v)}`).sort();
      out.push(`<${m[1]}${m[2].toLowerCase()}${attrs.length ? " " + attrs.join(" ") : ""}>`);
    } else {
      const text = decode(part).replace(/\s+/g, " ").trim();
      if (text) out.push(text);
    }
  }
  return out;
}

const cases: [string, Locale][] = [];
for (const id of Object.keys(v52Catalog().pages).filter((i) => i.startsWith("products/"))) {
  cases.push([id, "en"], [id, "zh-hant"]);
  if (v52Catalog().hans[id]) cases.push([id, "zh-hans"]);
}

describe("R9: product detail pages as components", () => {
  it("covers every product page in the catalog", () => {
    expect(migratedProductSlugs().sort()).toEqual(Object.keys(v52Catalog().pages).filter((i) => i.startsWith("products/")).map((i) => i.slice(9)).sort());
    expect(cases.length).toBeGreaterThanOrEqual(18);
  });

  it.each(cases)("%s (%s) renders the same document as the catalog", (id, locale) => {
    const content = productDetail(id, locale);
    expect(content).not.toBeNull();
    const fromComponent = renderToStaticMarkup(createElement(ProductDetail, { content: content!, locale }));
    const fromCatalog = presentPublicHtml(v52Doc(locale, id).main, locale);
    expect(tokens(fromComponent)).toEqual(tokens(fromCatalog));
  });

  it("the extracted content is in step with the catalog", () => {
    expect(() => execFileSync("node", ["scripts/v52/extract-products.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
});

describe("R9: product FAQ items come from data", () => {
  it.each(cases)("%s (%s) has the same FAQ items as its HTML", (id, locale) => {
    expect(productFaqItems(productDetail(id, locale)!)).toEqual(faqItems(presentPublicHtml(v52Doc(locale, id).main, locale)));
  });
});
