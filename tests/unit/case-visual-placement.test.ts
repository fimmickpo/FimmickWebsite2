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

import { CaseDetail } from "@/components/v52/pages/CaseDetail";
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
      // The next heading (if any) comes after the visual, so it sits inside the products section.
      const nextH2 = html.indexOf("<h2", visual);
      if (nextH2 !== -1) expect(nextH2, locale).toBeGreaterThan(visual);
      expect(visual, locale).toBeLessThan(html.indexOf("btn-primary"));
      expect(html.indexOf("vl-case-photo", visual + 1), locale).toBe(-1);
    }
  });
});
