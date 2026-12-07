import { describe, expect, it } from "vitest";
import chrome from "@/content/v52/pages/chrome.json";
import solutions from "@/content/v52/pages/solutions.json";
import hubs from "@/content/v52/pages/hubs.json";
import { industries } from "@/content/industries";

// 7 Dec 2026 menu: every solution, industry and listed service page is one click from the header, on
// desktop and in the mobile drawer, in every locale. Keeps the menu matched to the content as pages change.
const locales = ["en", "zh-hant", "zh-hans"] as const;
type Chrome = Record<(typeof locales)[number], { header: unknown[] }>;
const header = (locale: (typeof locales)[number]) => JSON.stringify((chrome as unknown as Chrome)[locale].header);
const part = (json: string, from: string, to: string) => json.slice(json.indexOf(from), json.indexOf(to, json.indexOf(from)));

const directory = [...JSON.stringify((hubs as Record<string, Record<string, unknown>>).services.en).matchAll(/"href":"\/en(\/[^"#]+)","c":\["[^"]+"\]\},\{"el":"span"/g)].map((m) => m[1]);

const expected = [
  ...Object.keys(solutions).map((slug) => `/solutions/${slug}`),
  ...industries.map((i) => `/industries/${i.id}`),
  ...directory,
  "/insights", "/knowledge-hub", "/cases", "/seminars", "/events", "/resources",
  "/about", "/about/how-we-work", "/about/why-fimmick", "/about/our-story", "/about/team", "/fimmick-ecosystem", "/partners", "/contact",
  "/platform", "/functions", "/industries", "/solutions", "/services", "/products",
];

describe("header menu covers the site's pages", () => {
  it("lists the services directory", () => expect(directory).toHaveLength(13));

  for (const locale of locales) {
    it(`${locale}: every page is in the desktop menu and the mobile drawer`, () => {
      const json = header(locale);
      const desktop = part(json, '"nav-desktop"', '"slot":"lang"');
      const drawer = part(json, '"mm-body"', '"slot":"mm-lang"');
      for (const path of expected) {
        expect(desktop, `${locale} desktop ${path}`).toContain(`"href":"/${locale}${path}"`);
        expect(drawer, `${locale} drawer ${path}`).toContain(`"href":"/${locale}${path}"`);
      }
      // Links go to pages, not to anchors on a hub.
      expect(desktop).not.toMatch(/"href":"\/[a-z-]+\/[a-z-]+#/);
    });

    it(`${locale}: the footer lists the menu's products, solutions, resources and company pages`, () => {
      const json = header(locale);
      const footer = JSON.stringify((chrome as unknown as Record<string, { footer: unknown[] }>)[locale].footer);
      const products = [...part(json, '"dd0"', '"dd1"').matchAll(/"href":"(\/[a-z-]+\/products\/[^"]+)"/g)].map((m) => m[1]);
      expect(products).toHaveLength(12);
      const pages = [
        ...products.map((p) => p.slice(locale.length + 1)),
        ...Object.keys(solutions).map((slug) => `/solutions/${slug}`),
        "/products", "/solutions", "/industries", "/services", "/resources",
        "/insights", "/knowledge-hub", "/cases", "/seminars", "/events",
        "/about", "/about/how-we-work", "/about/why-fimmick", "/about/our-story", "/about/team", "/fimmick-ecosystem", "/partners", "/contact",
      ];
      for (const path of pages) expect(footer, `${locale} footer ${path}`).toContain(`"href":"/${locale}${path}"`);
    });
  }
});
