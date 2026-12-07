import { describe, expect, it } from "vitest";
import data from "@/content/v52/pages/solutions.json";
import type { TreeNode } from "@/lib/v52/pages/tree";
import { isWriterNote, parseSolution } from "@/components/v52/pages/SolutionLanding";
import { isSolutionLanding } from "@/lib/v52/pages/solutions";

const pages = data as unknown as Record<string, Partial<Record<"en" | "zh-hant" | "zh-hans", TreeNode[]>>>;
const all = Object.entries(pages).flatMap(([slug, byLocale]) => Object.entries(byLocale).map(([locale, tree]) => ({ slug, locale, tree: tree! })));

describe("solution landing layout", () => {
  it("reads every solution copy into the layout's parts, leaving nothing unplaced", () => {
    expect(all.length).toBe(18);
    for (const { slug, locale, tree } of all) {
      const p = parseSolution(tree);
      const where = `${locale}/${slug}`;
      expect(p.name, where).not.toBe("");
      expect(p.headline, where).not.toBe("");
      expect(p.intro, where).not.toBe("");
      expect(p.pains?.items.length, where).toBeGreaterThan(0);
      expect(p.help?.paragraphs.length, where).toBeGreaterThan(0);
      expect(p.faq?.items.length, where).toBeGreaterThan(0);
      expect(p.cta.heading && p.cta.label, where).toBeTruthy();
      expect(p.cta.email, where).toBe("business@fimmick.com");
    }
  });

  it("recognises the writer's note in the property copy and nothing else", () => {
    const notes = all.flatMap(({ slug, locale, tree }) => parseSolution(tree).process.filter(isWriterNote).map(() => `${locale}/${slug}`));
    expect(notes.sort()).toEqual(["en/property", "zh-hans/property", "zh-hant/property"]);
    expect(isWriterNote("The official products below correspond to this work.")).toBe(false);
  });

  it("draws every solution page with its own copy in the landing layout", () => {
    for (const { slug, locale } of all) expect(isSolutionLanding(`solutions/${slug}`, locale as "en"), `${locale}/${slug}`).toBe(true);
    expect(isSolutionLanding("solutions", "en")).toBe(false);
    expect(isSolutionLanding(null, "en")).toBe(false);
  });
});
