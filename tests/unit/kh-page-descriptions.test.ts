import { describe, expect, it } from "vitest";
import { knowledgeHubMetadata } from "@/app/[locale]/knowledge-hub/hub";
import { knowledgePageCount } from "@/lib/resources";

// 6 Dec 2026: /knowledge-hub/page/2 … /page/N repeated the hub's description (7 English, 20 zh-Hant and
// 18 zh-Hans pages shared one each).
describe("Knowledge Hub listing pages", () => {
  for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
    it(`give each ${locale} page its own description, starting from the hub's lead`, () => {
      const total = knowledgePageCount(locale);
      expect(total).toBeGreaterThan(1);
      const descriptions = Array.from({ length: total }, (_, i) => String(knowledgeHubMetadata(locale, i + 1).description));
      expect(new Set(descriptions).size).toBe(total);
      for (const d of descriptions.slice(1)) expect(d.endsWith(descriptions[0]), d).toBe(true);
      expect(descriptions[1]).toContain(locale === "en" ? `Page 2 of ${total}.` : locale === "zh-hant" ? `第 2 頁，共 ${total} 頁。` : `第 2 页，共 ${total} 页。`);
    });
  }
});
