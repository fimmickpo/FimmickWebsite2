import { describe, expect, it } from "vitest";
import { articleIndex, articleLinkLocale, articleBySlug, hasEnglish, tidyArticleBlocks, getArticleBlocks, type ArticleBlock } from "@/lib/resources";

// 6 Dec 2026: an "Explore Further" card in an English article pointed at /en/knowledge-hub/<slug> for
// articles whose "en" record holds Chinese text. The link showed the Chinese title marked lang="en",
// left out the "· Chinese" label, and its URL answered with a redirect to zh-hant.
describe("Related reading links", () => {
  it("send English pages straight to zh-hant for articles with no English version", () => {
    const chineseOnly = articleIndex.find((a) => a.locales.en && !hasEnglish(a))!;
    const english = articleIndex.find((a) => hasEnglish(a))!;
    expect(articleLinkLocale(chineseOnly.slug, "en")).toBe("zh-hant");
    expect(articleLinkLocale(english.slug, "en")).toBe("en");
    for (const l of ["zh-hant", "zh-hans"] as const) expect(articleLinkLocale(chineseOnly.slug, l)).toBe(l);
  });

  it("label a card's title with the language it is written in", async () => {
    const rels: ArticleBlock[] = [];
    for (const a of articleIndex.filter(hasEnglish)) {
      const blocks = await getArticleBlocks("en", a.slug);
      if (blocks) rels.push(...tidyArticleBlocks(blocks, a.slug, "en").filter((b) => b.t === "rel"));
    }
    expect(rels.length).toBeGreaterThan(0);
    for (const b of rels) {
      if (b.t !== "rel") continue;
      const target = articleBySlug(b.slug)!;
      expect(b.titleLocale === "en", b.slug).toBe(hasEnglish(target));
      if (b.titleLocale !== "en") expect(b.title, b.slug).toMatch(/[\u4e00-\u9fff]/);
    }
    // The case that prompted the fix.
    expect(rels.some((b) => b.t === "rel" && b.slug === "content-marketing-inbound-marketing" && b.titleLocale === "zh-hant")).toBe(true);
  });
});
