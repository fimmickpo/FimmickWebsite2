import { describe, expect, it } from "vitest";
import { v52MetaDoc } from "@/lib/v52/catalog";
import { serviceJsonLd } from "@/lib/v52/structured-data";
import type { Locale } from "@/lib/i18n";
import { publishedMain } from "../helpers/published";

const LOCALES: Locale[] = ["en", "zh-hant", "zh-hans"];
const CTA: Record<Locale, string> = {
  en: "Request a GEO consultation",
  "zh-hant": "預約 GEO 就緒度諮詢",
  "zh-hans": "预约 GEO 就绪度咨询",
};
const OLD_CTA: Record<Locale, string> = {
  en: "Start a GEO readiness scan",
  "zh-hant": "開始 GEO 就緒度體檢",
  "zh-hans": "开始 GEO 就绪度体检",
};

describe("Option A launch scope", () => {
  it.each(LOCALES)("%s /scan is consultation-only, with a working CTA and form", (locale) => {
    const html = publishedMain(locale, "scan");
    expect(html).not.toMatch(/class="[^"]*\bscan-widget\b|id="scan-url"|aria-disabled="true"/);
    expect(html).not.toMatch(/<button[^>]*\bdisabled\b/);
    expect(html).not.toMatch(/Save PDF|one-page result|一頁結果|一页结果|GEO account|GEO 帳戶|GEO 账户/);
    expect(html).toContain('href="#results-call"');
    expect(html).toContain('id="results-call"');
    expect(html).toContain(`>${CTA[locale]}<`);
    expect(html).toContain('action="/api/scan"');
    expect(html).toContain('method="post"');
    expect(html).toContain('data-lead-form="scan"');
    expect(html).toMatch(/<h2>FAQ<\/h2>/);
  });

  it.each(LOCALES)("%s home CTAs all use the consultation label, including the AI GTM OS card", (locale) => {
    const html = publishedMain(locale, "home");
    expect(html).not.toContain(OLD_CTA[locale]);
    const scanLinks = html.match(new RegExp(`href="/${locale}/scan"`, "g")) ?? [];
    expect(scanLinks.length).toBeGreaterThanOrEqual(3);
    const labelled = html.match(new RegExp(`href="/${locale}/scan"[^>]*>\\s*${CTA[locale]}`, "g")) ?? [];
    expect(labelled).toHaveLength(scanLinks.length);
    expect(html).toContain(`<a class="card-title" href="/${locale}/products/ai-gtm-os">AI GTM OS `);
  });

  it.each(LOCALES)("%s consultation links outside home also drop the scan CTA label", (locale) => {
    for (const id of ["products", "cases", "partners", "about"]) {
      const tree = publishedMain(locale, id);
      expect(tree, `${locale} ${id}`).not.toContain(OLD_CTA[locale]);
    }
  });

  it("catalog metadata describes a consultation, not an instant readiness scan", () => {
    for (const locale of LOCALES) {
      const doc = v52MetaDoc(locale, "scan");
      expect(doc.title, locale).toMatch(/consultation|諮詢|咨询/i);
      expect(doc.description, locale).not.toMatch(/readiness scan|就緒度體檢|就绪度体检/i);
      expect(doc.description, locale).toMatch(/consultation|諮詢|咨询/i);
    }
  });

  it("the scan Service JSON-LD is a consultation and does not claim free access", () => {
    const node = serviceJsonLd("en", "scan", "/scan", "GEO readiness consultation | FIMMICK", "Talk to FIMMICK.");
    expect(node?.serviceType).toBe("GEO readiness consultation");
    expect(node).not.toHaveProperty("isAccessibleForFree");
  });
});
