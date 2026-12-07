import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import hubs from "@/content/v52/pages/hubs.json";
import { industries } from "@/content/industries";
import { migratedCaseSlugs } from "@/lib/v52/pages/cases";
import type { TreeNode } from "@/lib/v52/pages/tree";
import { CASE_INDUSTRY, CASE_PAGES, casesForIndustry, linkCaseCards, sameCaseTitle, sectorLabels, tagCaseCards } from "@/lib/v52/pages/cases-hub";
import { CaseLibrary } from "@/components/v52/pages/CaseLibrary";
import { CaseCards } from "@/components/blocks";

const locales = ["en", "zh-hant", "zh-hans"] as const;
const tree = (locale: (typeof locales)[number]) => (hubs as unknown as Record<string, Record<string, TreeNode[]>>).cases[locale];

// 7 Dec 2026: the six /cases pages had no link from any other page. The hub cards and the industry pages now link to them.
describe("case pages are linked from the site", () => {
  it("maps every case page, and only case pages, from the hub cards", () => {
    expect(Object.values(CASE_PAGES).sort()).toEqual([...migratedCaseSlugs()].sort());
    expect(Object.keys(CASE_INDUSTRY).sort()).toEqual([...migratedCaseSlugs()].sort());
    for (const industry of Object.values(CASE_INDUSTRY)) if (industry) expect(industries.map((i) => i.id)).toContain(industry);
  });

  for (const locale of locales) {
    it(`${locale}: each hub card links its lead line to its own case page, words unchanged`, () => {
      const before = JSON.stringify(tree(locale));
      const after = JSON.stringify(linkCaseCards(tree(locale), locale));
      const links = [...after.matchAll(/"cls":"ccard-link","href":"([^"]+)"/g)].map((m) => m[1]);
      expect(links).toEqual(["01", "02", "20", "13", "23", "15"].map((n) => `/${locale}/cases/${CASE_PAGES[n]}`));
      // Only the link wrappers are added.
      const strip = (s: string) => s.replace(/\{"el":"a","cls":"ccard-link","href":"[^"]+","c":(\[[^\]]*\])\}/g, (_m, c) => c.slice(1, -1));
      expect(strip(after)).toBe(before);
    });
  }

  it("lists each sector's case page first among an industry page's case cards", () => {
    expect(casesForIndustry("property-real-estate")).toEqual(["property"]);
    expect(casesForIndustry("financial-services")).toEqual([]);
    const html = renderToStaticMarkup(createElement(CaseCards, { locale: "zh-hant", items: [], pages: ["hospitality"] }));
    expect(html).toContain('href="/zh-hant/cases/hospitality"');
    expect(html).toContain("<h3>賓客補救回覆須經經理審閱後方會發出</h3>");
    expect(html).toContain("一家日本酒店營運商・行業：酒店及款待・市場：日本");
  });
});

describe("a case page and the record it retells are not listed twice", () => {
  it("matches a case page to its record by the English title", () => {
    expect(sameCaseTitle("Hotel guest experience recovery | Case | FIMMICK", "Hotel guest experience recovery")).toBe(true);
    expect(sameCaseTitle("How property teams use FIMMICK | Case | FIMMICK", "Property sales follow-up workflow")).toBe(false);
  });
});

// 7 Dec 2026: the hub's Product (first) and Sector (second) chips filter the cards; each card carries its chips' words.
describe("cases hub filters", () => {
  const chipWords = (nodes: TreeNode[], index: 0 | 1): string[] => {
    const groups: string[][] = [];
    const walk = (n: TreeNode) => {
      if (typeof n !== "object" || n === null || !("el" in n)) return;
      if (n.cls === "filter") groups.push((n.c ?? []).flatMap((c) => (typeof c === "object" && "el" in c && c.el === "button" ? [(c.c ?? []).join("")] : [])));
      (n.c ?? []).forEach(walk);
    };
    nodes.forEach(walk);
    expect(groups).toHaveLength(2);
    return groups[index].slice(1);
  };
  const tagged = (locale: (typeof locales)[number]) => [...JSON.stringify(tagCaseCards(tree(locale))).matchAll(/"data-sector":"([^"]*)","data-product":"([^"]*)"/g)].map((m) => ({ sector: m[1], product: m[2] }));

  for (const locale of locales) {
    it(`${locale}: every Sector chip names one case card, and every card's product is a Product chip`, () => {
      const cards = tagged(locale);
      expect(cards).toHaveLength(6);
      expect(cards.map((c) => c.sector)).toEqual(chipWords(tree(locale), 1));
      const products = chipWords(tree(locale), 0);
      for (const c of cards) if (c.product) expect(products).toContain(c.product);
      expect(cards.filter((c) => c.product).map((c) => c.product).sort()).toEqual([...products].sort());
    });

    it(`${locale}: the case records carry the Sector chip of their industry`, () => {
      const labels = sectorLabels(tree(locale));
      expect(Object.keys(labels).sort()).toEqual(Object.values(CASE_INDUSTRY).filter(Boolean).sort());
      const html = renderToStaticMarkup(createElement(CaseLibrary, { locale }));
      const sectors = new Set([...html.matchAll(/data-sector="([^"]*)"/g)].map((m) => m[1]).filter(Boolean));
      for (const s of sectors) expect(Object.values(labels)).toContain(s);
      expect(sectors.size).toBeGreaterThan(0);
    });
  }
});
