import { describe, expect, it } from "vitest";
import { faqItems, faqJsonLd, isServicePage, serviceJsonLd } from "@/lib/v52/structured-data";
import { organizationJsonLd } from "@/lib/seo";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";

describe("FAQPage from visible questions only", () => {
  it("reads summary and answer text from faq-item details", () => {
    const html = '<details class="faq-item"><summary>Is the scan free?</summary><p>Yes. The scan is free &amp; needs no sign-up.</p></details><details><summary>Not an FAQ</summary><p>x</p></details>';
    expect(faqItems(html)).toEqual([{ question: "Is the scan free?", answer: "Yes. The scan is free & needs no sign-up." }]);
    expect(faqJsonLd("en", "/scan", "<p>none</p>")).toBeNull();
  });
  it("every question and answer in the markup appears in the page text", () => {
    for (const id of Object.keys(v52Catalog().pages)) {
      const html = presentPublicHtml(v52Doc("en", id).main, "en");
      const text = html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
      for (const { question, answer } of faqItems(html)) {
        expect(text).toContain(question);
        expect(text).toContain(answer);
      }
    }
    expect(faqJsonLd("en", "/products/geo", presentPublicHtml(v52Doc("en", "products/geo").main, "en"))?.mainEntity.length).toBeGreaterThan(0);
  });
});

describe("Service", () => {
  it("covers product, service, transformation and scan pages, without an Offer", () => {
    expect(isServicePage("products/geo")).toBe(true);
    expect(isServicePage("services/seo-aeo")).toBe(true);
    expect(isServicePage("cases/property")).toBe(false);
    const node = serviceJsonLd("en", "products/geo", "/products/geo", "GEO / AI SEO — Ready to be found ｜ FIMMICK", "Description.");
    expect(node).toMatchObject({ "@type": "Service", name: "GEO / AI SEO", url: "https://www.fimmick.com/en/products/geo", provider: { "@id": "https://www.fimmick.com/#organization" } });
    expect(JSON.stringify(node)).not.toMatch(/offers|price/i);
  });
});

describe("Organization", () => {
  it("lists one contact point per published office and no founding year", () => {
    const org = organizationJsonLd();
    expect(org.contactPoint.length).toBe(6);
    expect(org).not.toHaveProperty("foundingDate");
    expect(org.logo).toEqual({ "@type": "ImageObject", url: "https://www.fimmick.com/logo.png" });
  });
});
