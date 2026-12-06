import { describe, expect, it } from "vitest";
import { serviceRelated, solutionRelated } from "@/lib/v52/related-links";
import { v52Catalog } from "@/lib/v52/catalog";
import { knownLocalePaths } from "@/lib/pages";
import { v52ProductIds } from "@/lib/v52/routes";
import { services } from "@/content/services";

const known = new Set(knownLocalePaths());
const locales = ["en", "zh-hant", "zh-hans"] as const;
const ids = Object.keys(v52Catalog().pages);
const serviceSlugs = ids.filter((id) => id.startsWith("services/") && known.has(`/en/${id}`)).map((id) => id.slice("services/".length));
const solutionSlugs = ids.filter((id) => id.startsWith("solutions/")).map((id) => id.slice("solutions/".length));

describe("service and solution related links", () => {
  it("gives every routed service page and every solution page at least one link in every locale", () => {
    expect(serviceSlugs.length).toBeGreaterThanOrEqual(14);
    expect(solutionSlugs).toHaveLength(6);
    for (const locale of locales) {
      for (const slug of serviceSlugs) expect(serviceRelated(slug, locale).length, `${locale} service ${slug}`).toBeGreaterThan(0);
      for (const slug of solutionSlugs) expect(solutionRelated(slug, locale).length, `${locale} solution ${slug}`).toBeGreaterThan(0);
    }
  });

  it("links only rendered pages, and only the 12 official product pages", () => {
    for (const locale of locales) {
      const groups = [...serviceSlugs.flatMap((s) => serviceRelated(s, locale)), ...solutionSlugs.flatMap((s) => solutionRelated(s, locale))];
      for (const group of groups) {
        for (const link of group.links) {
          expect(link.label.trim()).not.toBe("");
          expect(known.has(`/${locale}${link.href}`), `${locale} ${link.href}`).toBe(true);
          if (group.key === "products") expect(link.href.slice("/products/".length) in v52ProductIds, link.href).toBe(true);
        }
      }
    }
  });

  it("follows the registry and the solutions hub", () => {
    const seo = services.find((s) => s.id === "seo-aeo")!;
    expect(seo.products).toContain("aiso");
    expect(serviceRelated("seo-aeo", "en").find((g) => g.key === "products")?.links.map((l) => l.href)).toContain("/products/geo");
    expect(solutionRelated("property", "en")[0].links.map((l) => l.href)).toEqual(["/products/geo", "/products/crm-ops", "/products/ai-ops"]);
    expect(solutionRelated("management", "en")[0].links.map((l) => l.href)).toEqual(["/products/aip"]);
    expect(serviceRelated("no-such-service", "en")).toEqual([]);
  });
});
