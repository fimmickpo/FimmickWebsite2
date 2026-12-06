import { describe, expect, it } from "vitest";
import { hubChildren } from "@/components/v52/V52Screen";
import { publicPages } from "@/lib/pages";
import { v52Catalog, v52Route } from "@/lib/v52/catalog";

const LOCALES = ["en", "zh-hant", "zh-hans"] as const;

// 6 Dec 2026: the /services CollectionPage named "AI Training & Enablement" at /services/ai-training, a
// catalog page with no route (it redirects to /seminars) that the visible hub does not show.
describe("hub ItemLists", () => {
  for (const locale of LOCALES) {
    it(`name only pages the ${locale} site serves, and every one of those`, () => {
      const routed = new Set(publicPages().filter((p) => p.locales.includes(locale)).map((p) => p.path));
      for (const hub of ["products", "services", "solutions", "cases"]) {
        const listed = hubChildren(locale, hub).map((c) => c.path);
        expect(listed.length, hub).toBeGreaterThan(0);
        for (const path of listed) expect(routed.has(path), `${hub}: ${path}`).toBe(true);
        const expected = Object.keys(v52Catalog().pages).filter((id) => id.startsWith(`${hub}/`) && routed.has(v52Route(id))).map(v52Route);
        expect(listed, hub).toEqual(expected);
      }
      expect(hubChildren(locale, "services").map((c) => c.path)).not.toContain("/services/ai-training");
    });
  }
});
