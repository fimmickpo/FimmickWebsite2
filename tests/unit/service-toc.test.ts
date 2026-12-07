import { describe, expect, it } from "vitest";
import data from "@/content/v52/pages/services.json";
import { sectionAnchors } from "@/lib/anchors";

const RESERVED = ["service-body", "related", "service-toc-title"];

type Page = { sections: { heading: string }[] };
const pages = data as unknown as Record<string, Partial<Record<"en" | "zh-hant", Page>>>;

describe("service page section anchors", () => {
  it("slugs Latin headings, numbers Chinese ones, and never repeats", () => {
    expect(sectionAnchors(["What this page refuses", "**Bounded** start", "常見問題", "What this page refuses", "FAQ"], RESERVED)).toEqual([
      "what-this-page-refuses",
      "bounded-start",
      "section-3",
      "what-this-page-refuses-2",
      "faq",
    ]);
    expect(sectionAnchors(["Related"], RESERVED)).toEqual(["related-2"]);
  });

  it("gives every section of every service page a unique, valid id", () => {
    for (const [slug, locales] of Object.entries(pages)) {
      for (const [locale, page] of Object.entries(locales)) {
        if (!page?.sections) continue;
        const ids = sectionAnchors(page.sections.map((s) => s.heading), RESERVED);
        expect(new Set(ids).size, `${slug} ${locale}`).toBe(ids.length);
        for (const id of ids) expect(id, `${slug} ${locale}`).toMatch(/^[a-z][a-z0-9-]*$/);
      }
    }
  });
});
