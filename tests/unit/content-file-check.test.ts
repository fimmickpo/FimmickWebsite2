import { describe, expect, it } from "vitest";
import catalog from "@/content/v52/catalog.json";
import map from "@/scripts/v52/content-file-map.json";
import {
  checkContentFile,
  cleanSlot,
  columnLocale,
  diffVersions,
  parseContentFile,
  statusOf,
} from "@/scripts/v52/content-file-check.mjs";
import type { Catalog } from "@/scripts/v52/content-file-check.mjs";
import { publishedChrome, publishedMain } from "../helpers/published";

// Plan E4: scripts/v52/content-file-check.mjs reads a Content File version and reports, per section,
// which public strings the site carries. The real Content File is not committed; this sample uses
// strings that are already on the site, plus one that is not.
const SAMPLE = `# FIMMICK — Content File (sample)

# brand — 品牌區塊

## Tagline
| | EN | 繁中 |
|---|---|---|
| Tagline | AI Solutions for the AI Age | 為 AI 時代而設的 AI 方案 |

## Voice rules（摘要）
- 無驚嘆號、無 emoji

## Names
| Display | Live public | Status |
|---|---|---|
| GEO / AI SEO | An internal live name | Available／已推出 |

## 主 CTA
| Role | EN | 繁中 | Target |
|---|---|---|---|
| Primary | Book a 20-minute consultation | 預約 20 分鐘諮詢 | mailto:business@fimmick.com |

# home — \`/en\`

## Final CTA
- H2: Book a 20-minute consultation, or join a seminar.／預約 20 分鐘諮詢，或報名講座。
- Body: A sentence that is not on the site.
Create a free GEO account to save your result and get a Fix Pack: llms.txt, a robots.txt patch and FAQ JSON-LD.
Banned: something the writer must not say
1. **ai is responsible for preparation; decision rights stay with your team.** 〔待確認〕 → /scan

# banned-claims — 禁寫清單

- Calendly / calendly.com
- automatically create, change or publish ads（相反：必須寫「does not automatically…」）
- Partner 真名／logo

# pending — 〔待確認〕附錄

1. Not checked at all
`;

describe("content-file map (plan E4)", () => {
  it("maps every v5.2 catalog page to a Content File section, and names only real pages", () => {
    const mapped = new Set(Object.values(map.sections).flatMap((s) => s.pages));
    for (const id of mapped) expect(Object.keys(catalog.pages), id).toContain(id);
    for (const id of Object.keys(catalog.pages)) expect([...mapped], `catalog page ${id} is not in content-file-map.json`).toContain(id);
  });
});

describe("content-file parser", () => {
  it("reads only the EN / 繁中 / 简中 columns and the display-name column", () => {
    expect(columnLocale("EN")).toBe("en");
    expect(columnLocale("EN body（公開）")).toBe("en");
    expect(columnLocale("繁中 body")).toBe("zh-hant");
    expect(columnLocale("简中")).toBe("zh-hans");
    expect(columnLocale("Display (t721u mockup)")).toBe("en");
    expect(columnLocale("Live public (t713s3446)")).toBeNull();
    expect(columnLocale("Target")).toBeNull();
  });

  it("drops markers, routes and notes from a slot", () => {
    expect(cleanSlot("Delivered with partners 〔待確認：C15〕.")).toEqual(["Delivered with partners."]);
    expect(cleanSlot("Join a seminar → /seminars")).toEqual(["Join a seminar"]);
    expect(cleanSlot("（繁中可對應：…）")).toEqual([]);
    expect(cleanSlot("Seminars · Partners")).toEqual(["Seminars", "Partners"]);
    expect(cleanSlot("—")).toEqual([]);
  });

  it("extracts public strings and skips notes, internal names and the pending appendix", () => {
    const sections = parseContentFile(SAMPLE);
    const brand = sections.find((s) => s.slug === "brand")!;
    expect(brand.strings.map((s) => s.text)).toEqual([
      "AI Solutions for the AI Age",
      "為 AI 時代而設的 AI 方案",
      "GEO / AI SEO",
      "Book a 20-minute consultation",
      "預約 20 分鐘諮詢",
    ]);
    const home = sections.find((s) => s.slug === "home")!;
    expect(home.strings.map((s) => [s.locale, s.text])).toEqual([
      ["en", "Book a 20-minute consultation, or join a seminar."],
      ["zh-hant", "預約 20 分鐘諮詢，或報名講座。"],
      ["en", "A sentence that is not on the site."],
      ["en", "Create a free GEO account to save your result and get a Fix Pack: llms.txt, a robots.txt patch and FAQ JSON-LD."],
      ["en", "ai is responsible for preparation; decision rights stay with your team."],
    ]);
    const banned = sections.find((s) => s.slug === "banned-claims")!;
    expect(banned.banned.map((b) => b.text)).toEqual(["Calendly", "calendly.com", "Partner 真名"]);
  });
});

/** The published site in the catalog's shape (what siteFromBuild reads from a production build). */
const site = (() => {
  const out: Catalog = { pages: {}, hans: {}, chrome: { en: "", "zh-hant": "", "zh-hans": "" } };
  for (const [id, page] of Object.entries(catalog.pages)) {
    out.pages[id] = { route: page.route, en: { ...page.en, main: publishedMain("en", id) }, "zh-hant": { ...page["zh-hant"], main: publishedMain("zh-hant", id) } };
    const hans = (catalog.hans as Record<string, { title: string; description: string }>)[id];
    if (hans) out.hans![id] = { ...hans, main: publishedMain("zh-hans", id) };
  }
  for (const locale of ["en", "zh-hant", "zh-hans"] as const) out.chrome[locale] = publishedChrome(locale).header + publishedChrome(locale).footer;
  return out;
})();

describe("content-file check against the published site", () => {
  const { results } = checkContentFile(SAMPLE, site, map);
  const rows = (slug: string) => results.find((r) => r.slug === slug)?.rows ?? [];

  it("finds the hero and CTA strings, flags a capitalisation difference and a missing string", () => {
    expect(rows("brand").every((r) => r.status === "exact")).toBe(true);
    expect(rows("home").map((r) => r.status)).toEqual(["missing", "missing", "missing", "missing", "case"]);
  });

  it("finds no banned term on the site", () => {
    const banned = results.find((r) => r.slug === "banned-claims")!;
    expect(banned.hits).toEqual([]);
    expect(results.find((r) => r.slug === "pending")).toBeUndefined();
  });

  it("matches sentence by sentence", () => {
    expect(statusOf("One. Two.", "One. Two. Three.")).toBe("exact");
    expect(statusOf("One. Four.", "One. Two.")).toBe("partial");
    expect(statusOf("ONE.", "One.")).toBe("case");
  });
});

describe("content-file version diff", () => {
  it("lists strings added and removed per section", () => {
    const next = SAMPLE.replace("A sentence that is not on the site.", "A replacement sentence.");
    const diff = diffVersions(next, SAMPLE);
    expect(diff).toHaveLength(1);
    expect(diff[0].slug).toBe("home");
    expect(diff[0].removed.map((s) => s.text)).toEqual(["A sentence that is not on the site."]);
    expect(diff[0].added.map((s) => s.text)).toEqual(["A replacement sentence."]);
    expect(diffVersions(SAMPLE, SAMPLE)).toEqual([]);
  });
});
