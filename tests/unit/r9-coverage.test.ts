import { describe, expect, it } from "vitest";
import { v52Catalog } from "@/lib/v52/catalog";
import { serviceDetail } from "@/lib/v52/pages/services";
import { caseDetail } from "@/lib/v52/pages/cases";
import { productDetail } from "@/lib/v52/pages/products";
import { solutionDetail } from "@/lib/v52/pages/solutions";
import { legalDetail } from "@/lib/v52/pages/legal";
import { hubDetail } from "@/lib/v52/pages/hubs";
import { formPageDetail } from "@/lib/v52/pages/forms";
import { homeDetail } from "@/lib/v52/pages/home";
import type { Locale } from "@/lib/i18n";

/**
 * R9: every v5.2 catalog page body renders from typed content (docs/v52/R9-MIGRATION.md), in every locale
 * the catalog has it, so V52Screen's dangerouslySetInnerHTML fallback is never used for a catalog page.
 * A new catalog page fails here until its family's extractor covers it.
 */
const content = (id: string, locale: Locale) =>
  serviceDetail(id, locale) ?? caseDetail(id, locale) ?? productDetail(id, locale) ?? solutionDetail(id, locale) ?? legalDetail(id, locale) ?? hubDetail(id, locale) ?? formPageDetail(id, locale) ?? homeDetail(id, locale);

describe("R9 coverage", () => {
  const catalog = v52Catalog();
  const pairs: [string, Locale][] = [];
  for (const id of Object.keys(catalog.pages)) {
    pairs.push([id, "en"], [id, "zh-hant"]);
    if (catalog.hans[id]) pairs.push([id, "zh-hans"]);
  }

  it("covers all catalog pages", () => expect(pairs.length).toBeGreaterThan(100));

  it.each(pairs)("%s (%s) renders from typed content", (id, locale) => {
    expect(content(id, locale)).not.toBeNull();
  });
});
