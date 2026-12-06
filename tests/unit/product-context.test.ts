import { describe, expect, it } from "vitest";
import { productContext } from "@/lib/v52/product-context";
import { v52ProductIds } from "@/lib/v52/routes";
import { knownLocalePaths } from "@/lib/pages";
import { hubDetail } from "@/lib/v52/pages/hubs";

const known = new Set(knownLocalePaths());
const slugs = Object.keys(v52ProductIds);
const locales = ["en", "zh-hant", "zh-hans"] as const;

describe("product page 'Where it fits' links", () => {
  it("gives every one of the 12 products at least one link in every locale", () => {
    expect(slugs).toHaveLength(12);
    for (const locale of locales) {
      for (const slug of slugs) {
        const c = productContext(slug, locale);
        const total = c.solutions.length + c.scenarios.length + c.services.length + c.cases.length + c.industries.length;
        expect(total, `${locale} ${slug}`).toBeGreaterThan(0);
      }
    }
  });

  it("links only pages that exist, and scenario anchors that the solutions hub carries", () => {
    for (const locale of locales) {
      const hub = JSON.stringify(hubDetail("solutions", locale) ?? hubDetail("solutions", "en"));
      for (const slug of slugs) {
        const c = productContext(slug, locale);
        for (const link of [...c.solutions, ...c.scenarios, ...c.services, ...c.cases, ...c.industries]) {
          expect(link.label.trim(), `${locale} ${slug} ${link.href}`).not.toBe("");
          const [path, anchor] = link.href.split("#");
          expect(known.has(`/${locale}${path}`), `${locale} ${slug} -> ${link.href}`).toBe(true);
          if (anchor) expect(hub).toContain(`"id":"${anchor}"`);
        }
      }
    }
  });

  it("is the reverse of a link the solutions hub already makes", () => {
    const hub = JSON.stringify(hubDetail("solutions", "en"));
    for (const slug of slugs) {
      for (const link of productContext(slug, "en").scenarios) {
        const anchor = link.href.split("#")[1];
        const section = hub.slice(hub.indexOf(`"id":"${anchor}"`)).split(/"id":"scenario-/)[1] ?? "";
        expect(section, `${slug} in ${anchor}`).toContain(`/en/products/${slug}"`);
      }
    }
    expect(productContext("ai-sme-solution", "en").scenarios.map((l) => l.href)).toEqual(["/solutions#scenario-sme"]);
    expect(productContext("ai-ops", "en").solutions.map((l) => l.href)).toEqual(["/solutions/property"]);
  });
});
