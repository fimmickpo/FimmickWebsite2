import { describe, expect, it } from "vitest";
import { fitTitle } from "@/lib/seo";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { locales } from "@/lib/i18n";

/** The <title> as served: a plain string gets the layout template's " | FIMMICK". */
const served = (title: string) => {
  const fitted = fitTitle(title);
  return typeof fitted === "string" ? `${fitted} | FIMMICK` : (fitted as { absolute: string }).absolute;
};

describe("fitTitle (8.1.2, one brand format)", () => {
  it("rewrites the other trailing brand forms to the template's", () => {
    expect(served("Cases — How the work gets done ｜ FIMMICK")).toBe("Cases — How the work gets done | FIMMICK");
    expect(served("Talk to us — FIMMICK")).toBe("Talk to us | FIMMICK");
    expect(served("Privacy Policy | FIMMICK")).toBe("Privacy Policy | FIMMICK");
  });
  it("keeps a title that names FIMMICK elsewhere", () => {
    expect(served("About FIMMICK — AI Solutions for the AI Age")).toBe("About FIMMICK — AI Solutions for the AI Age");
  });
  it("drops the brand rather than cutting a title that fits 65 without it", () => {
    expect(served("GEO / AI SEO — Ready to be found and recommended by AI search ｜ FIMMICK")).toBe("GEO / AI SEO — Ready to be found and recommended by AI search");
  });
  it("drops a subtitle rather than ending in an ellipsis", () => {
    expect(served("AI Social Listening / Insight Discovery — A social listening platform, run for you ｜ FIMMICK")).toBe("AI Social Listening / Insight Discovery | FIMMICK");
  });

  it.each(locales)("no %s catalog title is cut, over 65 characters or in another brand format", (locale) => {
    const bad = Object.keys(v52Catalog().pages).flatMap((id) => {
      const title = served(v52Doc(locale, id).title);
      const problems = [];
      if (title.length > 65) problems.push(`${id}: ${title.length} characters`);
      if (title.endsWith("…")) problems.push(`${id}: ends in an ellipsis`);
      if (/[｜—–-]\s*FIMMICK$/.test(title) || /\s\|\s*FIMMICK.+FIMMICK/.test(title)) problems.push(`${id}: brand format "${title}"`);
      return problems;
    });
    expect(bad).toEqual([]);
  });
});
