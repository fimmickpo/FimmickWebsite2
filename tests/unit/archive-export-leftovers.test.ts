import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { tidyArticleBlocks, tidyExportLeftovers, type Block } from "@/lib/resources";

const bodies = (locale: "en" | "zh-hant" | "zh-hans") => JSON.parse(fs.readFileSync(`content/legacy/articles-${locale}.json`, "utf8")) as Record<string, Block[]>;
const text = (b: { t: string; x?: string; items?: string[] }) => (b.t === "ul" ? (b.items ?? []).join(" ") : (b.x ?? ""));

describe("export leftovers in archived article bodies", () => {
  it("removes page-builder shortcodes and keeps the text inside them", () => {
    const slug = "market-insights-social-media-usage-hong-kong-survey-2023";
    const raw = bodies("en")[slug];
    expect(raw.some((b) => /\[vc_/.test(text(b)))).toBe(true);
    const out = tidyArticleBlocks(raw, slug, "en");
    expect(out.some((b) => /\[\/?vc_/.test(text(b as Block)))).toBe(false);
    expect(out.some((b) => text(b as Block).startsWith("2022 年對品牌來說是充滿變數的一年。"))).toBe(true);
  });

  it("turns a bare URL heading into a paragraph that links to it", () => {
    expect(tidyExportLeftovers([{ t: "h", x: "https://youtu.be/abc?si=1" }])).toEqual([{ t: "p", x: "[https://youtu.be/abc?si=1](https://youtu.be/abc?si=1)" }]);
    expect(tidyExportLeftovers([{ t: "h", x: "Why https://example.com matters" }])).toEqual([{ t: "h", x: "Why https://example.com matters" }]);
    for (const locale of ["en", "zh-hant", "zh-hans"] as const)
      for (const [slug, blocks] of Object.entries(bodies(locale)))
        expect(tidyArticleBlocks(blocks, slug, locale).filter((b) => b.t === "h" && /^https?:\/\/\S+$/.test(b.x)).length, `${locale} ${slug}`).toBe(0);
  });

  it("joins an event detail's label with the value after its colon", () => {
    const out = tidyArticleBlocks([{ t: "h", x: "Intro" }, { t: "h", x: "日期" }, { t: "p", x: "︰2022 年 2 月 24 日 (星期四)" }], "x", "zh-hant");
    expect(out).toContainEqual({ t: "p", x: "日期︰2022 年 2 月 24 日 (星期四)" });
  });
});
