import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/AppLink", () => ({
  default: ({ href, children }: { href: string; children?: unknown }) => createElement("a", { href }, children as never),
}));

import { ProductContextSection } from "@/components/v52/pages/ProductContextSection";
import { productContext } from "@/lib/v52/product-context";
import { v52ProductIds } from "@/lib/v52/routes";
import type { Locale } from "@/lib/i18n";

const CJK = /[㐀-鿿]/;
const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * T1.2a (Track 1): the "Where it fits" links on product pages reuse English service names where the
 * catalog has no Chinese name. On Chinese pages every English-only label must stay marked lang="en"
 * (and Chinese labels must not be), until the D3 terminology decision says to switch to Chinese names.
 */
describe("ProductContextSection language markers", () => {
  it("marks English-only link labels lang=en on Chinese pages and leaves Chinese labels unmarked", () => {
    let englishOnly = 0;
    let chinese = 0;
    for (const locale of ["zh-hant", "zh-hans"] as Locale[]) {
      for (const slug of Object.keys(v52ProductIds)) {
        const context = productContext(slug, locale);
        const links = [...context.solutions, ...context.scenarios, ...context.services, ...context.cases, ...context.industries];
        if (!links.length) continue;
        const html = renderToStaticMarkup(ProductContextSection({ slug, name: "FIMMICK", locale }));
        for (const link of links) {
          const label = escapeHtml(link.label);
          if (CJK.test(link.label)) {
            chinese += 1;
            expect(html, `${locale} ${slug}: ${link.label}`).not.toContain(`<span lang="en">${label}</span>`);
          } else {
            englishOnly += 1;
            expect(html, `${locale} ${slug}: ${link.label}`).toContain(`<span lang="en">${label}</span>`);
          }
        }
      }
    }
    expect(englishOnly).toBeGreaterThan(0);
    expect(chinese).toBeGreaterThan(0);
  });
});
