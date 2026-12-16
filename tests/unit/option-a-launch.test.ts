import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { v52MetaDoc } from "@/lib/v52/catalog";
import { serviceJsonLd } from "@/lib/v52/structured-data";
import { toHansDeep } from "@/lib/hans";
import type { Locale } from "@/lib/i18n";
import forms from "@/content/v52/pages/forms.json";
import { ScanPageBody } from "@/components/v52/scan/ScanPageBody";
import { publishedMain } from "../helpers/published";

const LOCALES: Locale[] = ["en", "zh-hant", "zh-hans"];
const SCAN_CTA: Record<Locale, string> = {
  en: "Run the free GEO scan",
  "zh-hant": "免費執行 GEO 掃描",
  "zh-hans": "免费执行 GEO 扫描",
};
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

const scanHtml = (locale: Locale) =>
  renderToStaticMarkup(createElement(ScanPageBody, { locale }));

describe("Phase 2A scan launch scope", () => {
  it("stores the Simplified scan tree as the runtime conversion of Traditional copy", () => {
    expect(forms.scan["zh-hans"]).toEqual(toHansDeep(forms.scan["zh-hant"]));
  });

  it.each(LOCALES)("%s /scan contains the free scanner and consultation form", (locale) => {
    const html = scanHtml(locale);
    expect(html).toContain('id="geo-scan"');
    expect(html).toContain('id="geo-scan-form"');
    expect(html).toContain('id="geo-scan-url"');
    expect(html).toContain('action="/api/scan"');
    expect(html).toContain('id="scan-lead"');
    expect(html).toContain('data-lead-form="scan"');
    expect(html).toContain('id="results-call"');
    expect(html).toContain('href="#geo-scan"');
    expect(html).toContain(`>${SCAN_CTA[locale]}<`);
    expect(html).toContain(`>${CTA[locale]}<`);
    expect(html).toMatch(/<details class="gs-options">/);
    expect(html).not.toMatch(/<button[^>]*\bdisabled\b/);
    expect(html).not.toContain('aria-disabled="true"');
    expect(html).not.toMatch(/not an instant scan|並非即時掃描|并非即时扫描/i);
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

  it("catalog metadata describes the free scan and optional consultation", () => {
    for (const locale of LOCALES) {
      const doc = v52MetaDoc(locale, "scan");
      expect(doc.title, locale).toMatch(/readiness scan|就緒度掃描|就绪度扫描/i);
      expect(doc.description, locale).toMatch(/free|免費|免费/i);
      expect(doc.description, locale).not.toMatch(/not an instant scan|並非即時掃描|并非即时扫描/i);
    }
  });

  it("the scan Service JSON-LD describes the free scan and optional consultation", () => {
    const node = serviceJsonLd("en", "scan", "/scan", "GEO readiness consultation | FIMMICK", "Talk to FIMMICK.");
    expect(node?.serviceType).toBe("Free GEO readiness scan and consultation");
    expect(node).not.toHaveProperty("isAccessibleForFree");
  });
});
