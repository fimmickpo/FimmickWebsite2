import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/content/case-photos", () => ({
  CASE_PHOTOS: [
    {
      case: "b2b-exporter",
      src: "/media/case-photos/test.jpg",
      width: 1200,
      height: 800,
      alt: { en: "A warehouse", "zh-hant": "貨倉" },
      nonIdentifying: true,
      clientPermission: true,
      suppliedBy: "owner",
      suppliedOn: "2026-12-09",
    },
  ],
}));

import { CaseDetail, visualIndex } from "@/components/v52/pages/CaseDetail";
import { caseDetail } from "@/lib/v52/pages/cases";

/** The text of the last h2 before index `at`. */
function headingBefore(html: string, at: number): string {
  const open = html.lastIndexOf("<h2", at);
  return html.slice(html.indexOf(">", open) + 1, html.indexOf("</h2>", open));
}

describe("case visual placement (with a mocked owner photo)", () => {
  it("closes the Products / capabilities used section in every locale, before the CTA", () => {
    const expected = { en: "Products / capabilities used", "zh-hant": "所用產品及能力", "zh-hans": "所用产品及能力" } as const;
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const content = caseDetail("cases/b2b-exporter", locale);
      if (!content) throw new Error(locale);
      const html = renderToStaticMarkup(CaseDetail({ content, locale, slug: "b2b-exporter" }));
      const visual = html.indexOf("vl-case-photo");
      expect(visual, locale).toBeGreaterThan(html.indexOf("</h1>"));
      expect(headingBefore(html, visual), locale).toBe(expected[locale]);
      // The visual sits inside the products section: no heading between the products heading and the visual,
      // and the section closes after it.
      const productsHeading = html.lastIndexOf("<h2", visual);
      expect(html.slice(productsHeading + 1, visual), locale).not.toContain("<h2");
      const sectionEnd = html.indexOf("</section>", productsHeading);
      expect(sectionEnd, locale).toBeGreaterThan(visual);
      expect(visual, locale).toBeLessThan(html.indexOf("btn-primary"));
      expect(html.indexOf("vl-case-photo", visual + 1), locale).toBe(-1);
    }
  });
});

describe("visualIndex without a products section", () => {
  it("places the visual before the next-steps heading in every locale", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const content = caseDetail("cases/b2b-exporter", locale);
      if (!content) throw new Error(locale);
      const sections = content.sections.filter((s) => !/^(Products \/ capabilities used|所用產品及能力|所用产品及能力)$/.test(s.heading));
      const at = visualIndex(sections);
      expect(sections[at].heading, locale).not.toBe("下一步");
      // zh-Hans closes with 下一步; the visual goes under the section before it.
      expect(at, locale).toBe(locale === "zh-hans" ? sections.length - 2 : sections.length - 1);
    }
    expect(visualIndex([{ heading: "下一步" }])).toBe(0);
  });
});
