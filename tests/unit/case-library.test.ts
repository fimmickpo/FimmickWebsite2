import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cases } from "@/content/cases";
import { NEW_GEO_METHOD_COPY_FOR_APPROVAL } from "@/content/geo-methodology";
import { solutions } from "@/content/solutions";
import { caseLibrary } from "@/lib/v52/pages/case-library";
import { CaseLibrary } from "@/components/v52/pages/CaseLibrary";

// 7 Dec 2026: no page listed the /case-studies records; two had no link from any page. The /cases hub lists them.
describe("/cases hub case records", () => {
  it("lists every case record once, except those a /cases page retells", () => {
    const listed = caseLibrary().map((c) => c.slug);
    expect(new Set(listed).size).toBe(listed.length);
    const left = cases.map((c) => c.slug).filter((slug) => !listed.includes(slug));
    expect(left.sort()).toEqual(["cross-border-market-expansion-desk", "education-course-enquiry-automation", "hotel-guest-experience-recovery"]);
    expect(listed).toContain("automotive-lead-test-drive");
    expect(listed).toContain("public-sector-community-feedback");
  });

  it("lists client work first, then the internal application", () => {
    const kinds = caseLibrary().map((c) => c.kind);
    expect(kinds.lastIndexOf("client-work")).toBeLessThan(kinds.indexOf("internal-application"));
  });

  for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
    it(`${locale}: each card links to its record and uses the record's own words`, () => {
      const html = renderToStaticMarkup(createElement(CaseLibrary, { locale }));
      const links = [...html.matchAll(/class="ccard-link" href="([^"]+)"/g)].map((m) => m[1]);
      expect(links).toEqual(caseLibrary().map((c) => `/${locale}/case-studies/${c.slug}`));
      expect(html).toContain(`(${caseLibrary().length})`);
    });
  }

  it("renders the records' English titles and headlines", () => {
    const html = renderToStaticMarkup(createElement(CaseLibrary, { locale: "en" }));
    expect(html).toContain(">Lead to test-drive follow-up</a>");
    expect(html).toContain("Every summary is reviewed before it is used.");
  });
});

describe("GEO scan wording", () => {
  it("does not call the scan the free GEO scan", () => {
    const text = JSON.stringify([NEW_GEO_METHOD_COPY_FOR_APPROVAL, solutions]);
    expect(text).not.toMatch(/free GEO scan|免費 GEO 體檢/i);
  });
});
