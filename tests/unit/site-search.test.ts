import { describe, expect, it } from "vitest";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { publicPages } from "@/lib/pages";
import { routeFor, SEARCH_ROUTES, searchIndex } from "@/lib/search";
import { highlight, queryWords, searchEntries } from "@/lib/search/match";
import type { SearchEntry } from "@/lib/search/types";

const locales = ["en", "zh-hant", "zh-hans"] as const;

// 8 Dec 2026: the site search (/search) lists every public page under the title and description it publishes.
describe("site search index", () => {
  it("routes every page under app/[locale] that the search covers", () => {
    const pages: string[] = [];
    const walk = (dir: string, route: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path, `${route}/${name}`);
        else if (name === "page.tsx") pages.push(route || "/");
      }
    };
    walk("app/[locale]", "");
    // Not in the search: the catch-all 404, the Knowledge Hub list pages 2+, the draft methodology page and the search page itself.
    const skipped = ["/[...rest]", "/knowledge-hub/page/[n]", "/geo/methodology", "/search"];
    expect(SEARCH_ROUTES.map(([pattern]) => pattern).sort()).toEqual(pages.filter((p) => !skipped.includes(p)).sort());
  });

  it("matches a static route before a dynamic one", () => {
    expect(SEARCH_ROUTES.find(([p]) => p === "/platform/pricing")?.[1]).toBe(routeFor("/platform/pricing")?.module);
    expect(routeFor("/platform/intelligence")?.params).toEqual({ capability: "intelligence" });
    expect(routeFor("/privacy")?.params).toEqual({ legal: "privacy" });
    expect(routeFor("/knowledge-hub/category/Career%20Tips")?.params).toEqual({ category: "Career Tips" });
    expect(routeFor("/no/such/page")).toBeNull();
  });

  for (const locale of locales) {
    it(`${locale}: lists every public page once, each with a title and description`, async () => {
      const index = await searchIndex(locale);
      const expected = publicPages()
        .filter((p) => p.locales.includes(locale) && p.path !== "/search")
        .map((p) => `/${locale}${p.path === "/" ? "" : p.path}`);
      expect(index.map((e) => e.u)).toEqual(expected);
      for (const entry of index) {
        expect(entry.t, entry.u).not.toBe("");
        expect(entry.d, entry.u).not.toBe("");
        expect(entry.t, entry.u).not.toMatch(/[|｜]\s*(FIMMICK|Case|案例)\s*$/);
      }
      const text = JSON.stringify(index);
      expect(text).not.toMatch(/\bAISO\b|AI Buyer OS|GEOAIMax|free GEO scan|WTIA|INTERNAL DRAFT|Not Approve|待確認|待确认/);
    }, 60000);
  }
});

describe("site search matching", () => {
  const entries: SearchEntry[] = [
    { t: "AI CRM", d: "Follow up every lead.", u: "/en/products/crm-ops", k: "product" },
    { t: "CRM loyalty programmes in Asia", d: "Why points schemes fail.", u: "/en/knowledge-hub/crm", k: "article" },
    { t: "Property", d: "Sales follow-up for property teams with CRM records.", u: "/en/industries/property", k: "industry" },
    { t: "地產", d: "地產團隊的跟進流程。", u: "/zh-hant/industries/property", k: "industry" },
  ];

  it("requires every word and ranks title matches and offer pages first", () => {
    expect(searchEntries(entries, "crm").map((h) => h.u)).toEqual(["/en/products/crm-ops", "/en/knowledge-hub/crm", "/en/industries/property"]);
    expect(searchEntries(entries, "crm property").map((h) => h.u)).toEqual(["/en/industries/property"]);
    expect(searchEntries(entries, "   ")).toEqual([]);
  });

  it("matches Chinese phrases and full-width letters", () => {
    expect(searchEntries(entries, "地產").map((h) => h.u)).toEqual(["/zh-hant/industries/property"]);
    expect(searchEntries(entries, "ＣＲＭ").length).toBe(3);
    expect(queryWords("CRM、地產")).toEqual(["crm", "地產"]);
  });

  it("marks each query word in the text", () => {
    expect(highlight("AI CRM for CRM teams", "crm")).toEqual([
      { text: "AI ", match: false },
      { text: "CRM", match: true },
      { text: " for ", match: false },
      { text: "CRM", match: true },
      { text: " teams", match: false },
    ]);
  });
});

describe("site search in structured data", () => {
  it("names the search page as the WebSite's SearchAction", async () => {
    const { websiteJsonLd } = await import("@/lib/seo");
    for (const locale of locales) {
      const action = (websiteJsonLd(locale) as { potentialAction: { target: { urlTemplate: string }; "query-input": string } }).potentialAction;
      expect(action.target.urlTemplate.endsWith(`/${locale}/search?q={search_term_string}`)).toBe(true);
      expect(action["query-input"]).toBe("required name=search_term_string");
    }
  });
});
