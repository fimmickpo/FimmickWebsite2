import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { stripLeakedCss, tidyArticleBlocks, type Block } from "@/lib/resources";

const LOCALES = ["en", "zh-hant", "zh-hans"] as const;
const bodies = (locale: (typeof LOCALES)[number]) => JSON.parse(fs.readFileSync(`content/legacy/articles-${locale}.json`, "utf8")) as Record<string, Block[]>;
const AFFECTED = ["build-a-community-as-a-brand-asset", "ai-agents-reshaping-industry-risks-and-opportunities"];
const sheetText = /custom-comparison-table|border-collapse|font-family\s*:|background-color\s*:|^\s*[{}]\s*$|^\/\*|\*\/$/;
const text = (b: { t: string; x?: string; items?: string[] }) => (b.t === "ul" ? b.items!.join(" ") : b.x ?? "");

describe("stylesheet text left in archived article bodies", () => {
  it.each(LOCALES)("%s: only the two articles with an embedded table lose blocks, and none keep stylesheet text", (locale) => {
    const changed: string[] = [];
    for (const [slug, blocks] of Object.entries(bodies(locale))) {
      const kept = stripLeakedCss(blocks);
      if (kept.length !== blocks.length) changed.push(slug);
      if (AFFECTED.includes(slug)) {
        expect(blocks.some((b) => sheetText.test(text(b))), slug).toBe(true);
        expect(kept.filter((b) => sheetText.test(text(b))).map(text), slug).toEqual([]);
      }
    }
    expect(changed.sort()).toEqual([...AFFECTED].sort());
  });

  it("keeps the comparison table's cells and the text around it", () => {
    const en = bodies("en");
    const community = tidyArticleBlocks(en["build-a-community-as-a-brand-asset"], "build-a-community-as-a-brand-asset", "en").map((b) => ("x" in b ? b.x : ""));
    const at = community.indexOf("Comparison Table");
    expect(community.slice(at, at + 4)).toEqual(["Comparison Table", "Dimension", "Audience Model (Traditional)", "Community Model (New)"]);
    const agents = tidyArticleBlocks(en["ai-agents-reshaping-industry-risks-and-opportunities"], "ai-agents-reshaping-industry-risks-and-opportunities", "en").map((b) => ("x" in b ? b.x : ""));
    const lead = agents.findIndex((x) => x.startsWith("Let's see how these concepts"));
    expect(agents[lead + 1]).toBe("Industry");
  });

  it("leaves code shown in tutorials alone", () => {
    const code: Block[] = [{ t: "p", x: "if (err) {" }, { t: "p", x: "throw err;" }, { t: "h", x: "}" }, { t: "p", x: "color: red;" }];
    expect(stripLeakedCss(code)).toEqual(code);
  });
});
