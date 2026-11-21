import { describe, expect, it } from "vitest";
import { hasV52ShareImage, v52ShareCard } from "@/lib/og-v52";
import { v52Catalog } from "@/lib/v52/catalog";
import { locales } from "@/lib/i18n";

describe("v5.2 share cards", () => {
  it("covers product, case, solution, service and about pages, not legal or contact", () => {
    for (const id of ["products", "products/geo", "cases/property", "solutions", "services/seo-aeo", "about"]) expect(hasV52ShareImage(id)).toBe(true);
    for (const id of ["home", "contact", "privacy", "scan"]) expect(hasV52ShareImage(id)).toBe(false);
  });
  it("splits Name — subtitle into eyebrow and headline", () => {
    expect(v52ShareCard("en", "products/geo")).toEqual({ eyebrow: "Products · GEO / AI SEO", title: "Ready to be found and recommended by AI search" });
    expect(v52ShareCard("en", "cases")).toEqual({ eyebrow: "Cases", title: "How the work gets done" });
  });
  it.each(locales)("every %s card has text and no brand suffix", (locale) => {
    for (const id of Object.keys(v52Catalog().pages).filter(hasV52ShareImage)) {
      const card = v52ShareCard(locale, id);
      expect(card.title, id).toBeTruthy();
      expect(card.title, id).not.toMatch(/[|｜—–-]\s*FIMMICK\s*$|[|｜]\s*$/);
    }
  });
});
