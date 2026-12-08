import { describe, expect, it } from "vitest";
import * as OpenCC from "opencc-js";
import summaryFixes from "@/content/legacy/summary-fixes.json";
import sitemap from "@/app/sitemap";
import { ARCHIVE_DUPLICATE_OF, articleBody, articleBySlug, articleCanonical, articleIndex, articleListing, articleLocales, type ArticleIndexEntry } from "@/lib/resources";
import type { LegacyLocale } from "@/lib/i18n";

const LOCALES: LegacyLocale[] = ["en", "zh-hant", "zh-hans"];
const toHans = OpenCC.Converter({ from: "hk", to: "cn" });

/** Every article page the site builds: its own locales, plus the fallback pages of the other two. */
function pages(entry: ArticleIndexEntry) {
  return LOCALES.map((locale) => ({ locale, source: articleListing(entry, locale).source }));
}

describe("Knowledge Hub archive fixes (Dec 2026)", () => {
  it("renders a body on every article page", async () => {
    const empty: string[] = [];
    for (const entry of articleIndex) {
      for (const { locale, source } of pages(entry)) {
        if ((await articleBody(entry.slug, source)).blocks.length === 0) empty.push(`${locale} ${entry.slug}`);
      }
    }
    expect(empty).toEqual([]);
  });

  it("borrows a body only from the same article or its original, and tags it with the language it is written in", async () => {
    const cases = [
      // The Chinese body sits under the "en" record; the zh records held only the stripped About block.
      { slug: "market-insights-generative-ai-hong-kong-survey-2023-report", source: "zh-hant", from: "en", lang: "zh-hant" },
      // A Simplified page shows the Traditional body verbatim rather than a partial conversion.
      { slug: "crm-customer-journey-map-design-in-8-steps", source: "zh-hans", from: "en", lang: "zh-hant" },
      // An archive duplicate with no body of its own shows its original's.
      { slug: "smb-what-is-tofu-mofu-bofu-sales-funnel-2", source: "zh-hant", from: "zh-hant", lang: "zh-hant" },
    ] as const;
    for (const c of cases) {
      const body = await articleBody(c.slug, c.source);
      expect(body.borrowed, c.slug).toBe(true);
      expect(body.from, c.slug).toBe(c.from);
      expect(body.lang, c.slug).toBe(c.lang);
    }
    const own = await articleBody("brand-localisation-with-stories-and-marketing", "zh-hans");
    expect(own.borrowed).toBe(false);
  });

  it("replaces a summary only with the opening paragraph of the body that page renders", async () => {
    const fixes = summaryFixes as Record<string, Partial<Record<LegacyLocale, string>>>;
    expect(Object.keys(fixes)).toHaveLength(10);
    for (const [slug, byLocale] of Object.entries(fixes)) {
      for (const [locale, text] of Object.entries(byLocale) as [LegacyLocale, string][]) {
        const body = await articleBody(slug, locale);
        const first = body.blocks.find((b) => b.t === "p");
        const opening = first && "x" in first ? first.x.trim() : null;
        // A Simplified record whose page shows a Traditional body: the same paragraph through OpenCC.
        const expected = locale === "zh-hans" && body.lang === "zh-hant" && opening ? toHans(opening) : opening;
        expect(text, `${locale} ${slug}`).toBe(expected);
        expect(articleBySlug(slug)!.locales[locale]!.summary).toBe(text);
      }
    }
    // The four articles that carried another article's summary no longer share one.
    const summary = (slug: string) => articleBySlug(slug)!.locales["zh-hant"]!.summary;
    expect(summary("market-insights-generative-ai-hong-kong-survey-2023-report")).not.toBe(summary("google-analytics-4-ga4-2023-trend"));
    expect(summary("seo-search-keywords")).not.toBe(summary("seo-off-site-seo"));
  });

  it("points each archive duplicate's canonical at a page its original has, and leaves the copy out of the sitemap", () => {
    const urls = new Set(sitemap().map((e) => e.url));
    for (const [copy, original] of Object.entries(ARCHIVE_DUPLICATE_OF)) {
      const entry = articleBySlug(copy)!;
      const target = articleBySlug(original)!;
      expect(entry, copy).toBeTruthy();
      expect(target, original).toBeTruthy();
      for (const locale of LOCALES) {
        const canon = articleCanonical(entry, locale);
        // zh-hans fallback pages are pinned to their source URL by the CP1b gate.
        if (locale === "zh-hans" && !entry.locales["zh-hans"]) {
          expect(canon).toEqual({ locale: articleListing(entry, locale).source, slug: copy, duplicate: false });
          continue;
        }
        expect(canon.duplicate).toBe(true);
        expect(canon.slug).toBe(original);
        expect(articleLocales(target)).toContain(canon.locale);
      }
      expect([...urls].some((u) => u.endsWith(`/knowledge-hub/${copy}`)), copy).toBe(false);
      expect([...urls].some((u) => u.endsWith(`/knowledge-hub/${original}`)), original).toBe(true);
    }
  });
});
