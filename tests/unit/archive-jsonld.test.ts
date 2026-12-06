import { describe, expect, it } from "vitest";
import { categoryItems, eventsHubItems, knowledgeHubItems } from "@/lib/archive-jsonld";
import { knownLocalePaths } from "@/lib/pages";
import { KNOWLEDGE_PAGE_SIZE, knowledgeArticles, knowledgePageCount, legacyEvents } from "@/lib/resources";
import { knowledgeCategories } from "@/app/[locale]/knowledge-hub/categories";

const pages = new Set(knownLocalePaths());
const locales = ["en", "zh-hant", "zh-hans"] as const;

describe("archive hub ItemLists", () => {
  it("lists every Knowledge Hub article once across a locale's pages, each at a page that exists", () => {
    for (const locale of locales) {
      const seen: string[] = [];
      for (let page = 1; page <= knowledgePageCount(locale); page++) {
        const items = knowledgeHubItems(locale, page);
        expect(items.length).toBeGreaterThan(0);
        expect(items.length).toBeLessThanOrEqual(KNOWLEDGE_PAGE_SIZE);
        for (const item of items) {
          expect(item.name.trim()).not.toBe("");
          expect(pages.has(`/${locale}${item.path}`), `${locale} ${item.path}`).toBe(true);
          seen.push(item.path);
        }
      }
      expect(seen.length).toBe(knowledgeArticles(locale).length);
      expect(new Set(seen).size).toBe(seen.length);
    }
  });

  it("lists a category's articles at pages that exist", () => {
    let total = 0;
    for (const locale of locales) {
      for (const c of knowledgeCategories) {
        for (const item of categoryItems(c.sections, locale)) {
          total += 1;
          expect(pages.has(`/${locale}${item.path}`), `${locale} ${c.slug} ${item.path}`).toBe(true);
        }
      }
    }
    expect(total).toBeGreaterThan(100);
  });

  it("lists the English-only event records on the English events hub only", () => {
    const items = eventsHubItems("en");
    expect(items.length).toBe(legacyEvents.length);
    for (const item of items) expect(pages.has(`/en${item.path}`)).toBe(true);
    expect(eventsHubItems("zh-hant")).toEqual([]);
    expect(eventsHubItems("zh-hans")).toEqual([]);
  });
});
