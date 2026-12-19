import { describe, expect, it } from "vitest";
import table from "@/lib/v52/cv-heights.json";
import { CV_SECTIONS, cvHeightStyle } from "@/lib/v52/cv-heights";
import { v52ProductIds } from "@/lib/v52/routes";

/** Phase 12: each product page reserves its own measured section heights (scripts/v52/cv-heights.mjs). */
type Heights = Record<string, number[]>;
const pages = table.pages as Record<string, Record<string, Heights>>;

describe("cv heights", () => {
  it("measures at the ten width points the CSS chooses between", () => {
    expect(table.points).toEqual([360, 390, 430, 600, 720, 820, 900, 980, 1024, 1280]);
  });

  it("has an entry for every v5.2 product, in English and Traditional Chinese", () => {
    for (const slug of Object.keys(v52ProductIds)) {
      expect(pages[slug], slug).toBeDefined();
      expect(pages[slug].en, slug).toBeDefined();
      expect(pages[slug]["zh-hant"], slug).toBeDefined();
    }
  });

  it("gives GEO one --cv-p-<section>-<i> px value per section and point the CSS reads", () => {
    const style = cvHeightStyle("geo", "en") as Record<string, string>;
    expect(style).toBeDefined();
    const expected: string[] = [];
    for (const [section, values] of Object.entries(pages.geo.en)) {
      expect(CV_SECTIONS).toContain(section);
      expect(values).toHaveLength(table.points.length);
      values.forEach((v, i) => { if (v > 0) expected.push(`--cv-p-${section.replace(/^(?:p-|buyer-)/, "")}-${i + 1}`); });
    }
    expect(Object.keys(style).sort()).toEqual(expected.sort());
    for (const value of Object.values(style)) expect(value).toMatch(/^\d+px$/);
    // #p-flow is the second section and always renders. #p-sim is the third and renders from 1024 px.
    expect(Object.keys(style).filter((k) => k.startsWith("--cv-p-flow-"))).toHaveLength(0);
    expect(Object.keys(style).filter((k) => k.startsWith("--cv-p-sim-")).sort()).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"].map((i) => `--cv-p-sim-${i}`));
    expect(Object.keys(style).filter((k) => k.startsWith("--cv-p-who-"))).toHaveLength(table.points.length);
    expect(Object.keys(style).filter((k) => k.startsWith("--cv-p-how-"))).toHaveLength(table.points.length);
    expect(Object.keys(style).filter((k) => k.startsWith("--cv-p-answers-"))).toHaveLength(table.points.length);
  });

  it("only reserves sections the CSS reserves: #p-flow never, #p-sim below 1024 px, the others at every point", () => {
    for (const [slug, byLocale] of Object.entries(pages)) for (const [locale, heights] of Object.entries(byLocale)) for (const [section, values] of Object.entries(heights)) {
      values.forEach((v, i) => {
        const lazy = section !== "p-flow" && (section !== "p-sim" || table.points[i] < 1024);
        expect(v > 0, `${slug} ${locale} ${section} @${table.points[i]}`).toBe(lazy);
        expect(Number.isInteger(v), `${slug} ${locale} ${section} @${table.points[i]}`).toBe(true);
      });
    }
  });

  it("gives Simplified Chinese the Traditional values unless it was measured apart", () => {
    for (const slug of Object.keys(v52ProductIds)) {
      const hans = cvHeightStyle(slug, "zh-hans");
      expect(hans, slug).toEqual(pages[slug]["zh-hans"] ? styleOf(pages[slug]["zh-hans"]) : cvHeightStyle(slug, "zh-hant"));
    }
  });

  it("returns undefined for a page without measurements", () => {
    expect(cvHeightStyle("no-such-product", "en")).toBeUndefined();
  });
});

function styleOf(heights: Heights) {
  const out: Record<string, string> = {};
  for (const [section, values] of Object.entries(heights)) values.forEach((v, i) => { if (v > 0) out[`--cv-p-${section.replace(/^(?:p-|buyer-)/, "")}-${i + 1}`] = `${v}px`; });
  return out;
}
