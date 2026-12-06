import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { rejoinSplitSentences, tidyArticleBlocks, type ArticleBlock, type Block } from "@/lib/resources";

const LOCALES = ["en", "zh-hant", "zh-hans"] as const;
const bodies = (locale: (typeof LOCALES)[number]) => JSON.parse(fs.readFileSync(`content/legacy/articles-${locale}.json`, "utf8")) as Record<string, Block[]>;
const rendered = (locale: (typeof LOCALES)[number], slug: string) => tidyArticleBlocks(bodies(locale)[slug], slug, locale);
const has = (blocks: ArticleBlock[], t: "h" | "p", x: string) => blocks.some((b) => b.t === t && b.x === x);
const h = (x: string): Block => ({ t: "h", x });
const p = (x: string): Block => ({ t: "p", x });

describe("sentences the export split at bold words", () => {
  it("joins them back into one paragraph", () => {
    const community = rendered("en", "build-a-community-as-a-brand-asset");
    expect(has(community, "p", "Customer involvement is mostly limited to superficial interactions like likes or shares.")).toBe(true);
    expect(has(community, "p", "Beyond the two-way brand ↔ member communication, it crucially fosters a wealth of member ↔ member horizontal connections.")).toBe(true);
    expect(has(community, "h", "likes")).toBe(false);
    expect(community.some((b) => b.t === "p" && b.x.trim() === ".")).toBe(false);
  });

  it("joins a heading split at a bold phrase and keeps it a heading", () => {
    expect(has(rendered("en", "build-a-community-as-a-brand-asset"), "h", "The Bottlenecks of the Audience Model: Why One-Way Communication is Unsustainable")).toBe(true);
    expect(rejoinSplitSentences([h("The Value of the"), h("Community Model"), h(": Building Belonging")])).toEqual([h("The Value of the Community Model: Building Belonging")]);
  });

  it("joins Chinese fragments without adding spaces", () => {
    expect(rejoinSplitSentences([h("時常更換"), p("、"), h("hashtags"), p("。")])).toEqual([p("時常更換、hashtags。")]);
  });

  it("leaves headings that follow one another alone", () => {
    const toc = [h("Summary"), h("Step 1: Detecting Market Demand Signals"), h("Step 2: Building Detailed User Personas"), h("Conclusion")];
    expect(rejoinSplitSentences(toc)).toEqual(toc);
    // A title-case heading ending in "About" is not a sentence cut short.
    expect(rejoinSplitSentences([h("The Bottleneck Nobody Talks About"), p("Fewer than one in three CMOs…")])).toHaveLength(2);
    // A full-width colon ends a Chinese heading.
    expect(rejoinSplitSentences([h("實戰應用框架："), h("第一步：選擇創作者")])).toHaveLength(2);
  });

  it("never joins code shown in tutorials", () => {
    const code = [h("if (err) {"), p("throw err;"), h("}"), p("console.log(done);")];
    expect(rejoinSplitSentences(code)).toEqual(code);
    for (const locale of LOCALES) {
      const all = bodies(locale)["chinese-ont-file-minifier"];
      if (!all) continue;
      const codeLines = all.filter((b) => b.t !== "ul" && /[{};]\s*$/.test(b.x)).length;
      const after = rejoinSplitSentences(all).filter((b) => b.t !== "ul" && /[{};]\s*$/.test(b.x)).length;
      expect(after, locale).toBe(codeLines);
    }
  });

  it.each(LOCALES)("%s: removes most heading-after-heading pairs and loses no text", (locale) => {
    let before = 0;
    let after = 0;
    const squash = (bs: Block[]) => bs.map((b) => (b.t === "ul" ? b.items.join("") : b.x)).join("").replace(/\s+/g, "");
    for (const blocks of Object.values(bodies(locale))) {
      const joined = rejoinSplitSentences(blocks);
      before += blocks.filter((b, i) => b.t === "h" && blocks[i + 1]?.t === "h").length;
      after += joined.filter((b, i) => b.t === "h" && joined[i + 1]?.t === "h").length;
      expect(squash(joined)).toBe(squash(blocks));
    }
    expect(after).toBeLessThan(before * 0.8);
  });
});

describe("summary items the export split at bold words", () => {
  it("finishes a list item cut off at a function word with the heading after it", () => {
    const summary = rendered("en", "build-a-community-as-a-brand-asset").slice(0, 12);
    const items = summary.flatMap((b) => (b.t === "ul" ? b.items : []));
    expect(items).toContain("The Bottlenecks of the Audience Model");
    expect(items).toContain("The Value of the Community Model");
    expect(rejoinSplitSentences([{ t: "ul", items: ["Why it matters"] }, h("Next steps")])).toHaveLength(2);
  });
});

describe("pinned zh-Hans fallback bodies", () => {
  it("are rendered verbatim, as the CP1b source-protection gate pins them", () => {
    const blocks = bodies("en")["build-a-community-as-a-brand-asset"];
    const verbatim = tidyArticleBlocks(blocks, "build-a-community-as-a-brand-asset", "en", { verbatim: true });
    expect(verbatim.some((b) => b.t === "h" && b.x === "likes")).toBe(true);
  });
});
