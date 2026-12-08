import { describe, expect, it } from "vitest";
import { publicPages } from "@/lib/pages";
import { categoryArticles, categoryLocales } from "@/lib/archive-jsonld";
import { knowledgeCategories } from "@/app/[locale]/knowledge-hub/categories";

// 6 Dec 2026: /en/knowledge-hub/category/{Video, Learning & Culture, Recruitment Marketing} listed
// "0 archived articles" yet sat in the sitemap, the hreflang alternates and the English hub's filter.
describe("Knowledge Hub category pages", () => {
  it("are listed only in the locales where they show articles", () => {
    const pages = new Map(publicPages().map((p) => [p.path, p.locales]));
    for (const c of knowledgeCategories) {
      const listed = pages.get(`/knowledge-hub/category/${encodeURIComponent(c.slug)}`);
      expect(listed, c.slug).toBeDefined();
      for (const l of ["en", "zh-hant", "zh-hans"] as const) expect(listed!.includes(l), `${l} ${c.slug}`).toBe(categoryArticles(c.sections, l).length > 0);
    }
  });

  // Audit phase 7: Career Tips, Instagram and Technology joined them once their "English" articles,
  // Chinese in title, summary and body, were relabelled zh-hant.
  it("leave out only the six English categories without English articles", () => {
    const empty = knowledgeCategories.filter((c) => !categoryLocales(c.sections).includes("en")).map((c) => c.slug);
    expect(empty.sort()).toEqual(["Career Tips", "Instagram", "Learning & Culture", "Recruitment Marketing", "Technology", "Video"]);
    for (const c of knowledgeCategories) expect(categoryLocales(c.sections), c.slug).toEqual(expect.arrayContaining(["zh-hant", "zh-hans"]));
  });
});
