import { describe, expect, it } from "vitest";
import { faqItems, faqJsonLd, isServicePage, serviceJsonLd } from "@/lib/v52/structured-data";
import { organizationJsonLd } from "@/lib/seo";
import { v52Catalog } from "@/lib/v52/catalog";
import { publishedMain } from "../helpers/published";

describe("FAQPage from visible questions only", () => {
  it("reads summary and answer text from faq-item details", () => {
    const html = '<details class="faq-item"><summary>Is the scan free?</summary><p>Yes. The scan is free &amp; needs no sign-up.</p></details><details><summary>Not an FAQ</summary><p>x</p></details>';
    expect(faqItems(html)).toEqual([{ question: "Is the scan free?", answer: "Yes. The scan is free & needs no sign-up." }]);
    expect(faqJsonLd("en", "/scan", "<p>none</p>")).toBeNull();
  });
  it("every question and answer in the markup appears in the page text", () => {
    for (const id of Object.keys(v52Catalog().pages)) {
      const html = publishedMain("en", id);
      const text = html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
      for (const { question, answer } of faqItems(html)) {
        expect(text).toContain(question);
        expect(text).toContain(answer);
      }
    }
    expect(faqJsonLd("en", "/", publishedMain("en", "home"))?.mainEntity.length).toBeGreaterThan(0);
  });
});

describe("Service", () => {
  it("covers product, service, transformation and scan pages, without an Offer", () => {
    expect(isServicePage("products/geo")).toBe(true);
    expect(isServicePage("services/seo-aeo")).toBe(true);
    expect(isServicePage("solutions/content-production")).toBe(true);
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

describe("Page nodes for catalog pages that are not a Service", () => {
  it("types contact, hubs and other pages, and skips Service, home, About and legal pages", async () => {
    const { webPageJsonLd } = await import("@/lib/v52/structured-data");
    const node = (id: string) => webPageJsonLd("en", id, `/${id}`, "Title — subtitle | FIMMICK", "Description.");
    expect(node("contact")?.["@type"]).toBe("ContactPage");
    expect(node("cases")?.["@type"]).toBe("CollectionPage");
    expect(node("cases/b2b-exporter")?.["@type"]).toBe("WebPage");
    expect(node("seminars")?.name).toBe("Title");
    for (const id of ["products/geo", "services/seo-aeo", "solutions/property", "ai-transformation", "scan", "home", "about", "privacy", "terms", "cookies", "data-deletion"]) expect(node(id), id).toBeNull();
  });

  it("lists a hub's catalog pages under their published names, with no price, rating or client", async () => {
    const { webPageJsonLd } = await import("@/lib/v52/structured-data");
    const { v52Catalog, v52MetaDoc, v52Route } = await import("@/lib/v52/catalog");
    const children = Object.keys(v52Catalog().pages)
      .filter((id) => id.startsWith("products/"))
      .map((id) => ({ name: v52MetaDoc("en", id).title, path: v52Route(id) }));
    const hub = webPageJsonLd("en", "products", "/products", v52MetaDoc("en", "products").title, v52MetaDoc("en", "products").description, children)!;
    const items = (hub.mainEntity as { itemListElement: { name: string; url: string }[] }).itemListElement;
    expect(items).toHaveLength(12);
    expect(items.map((item) => item.name)).toContain("AI Creator Studio");
    expect(items.every((item) => item.url.startsWith("https://www.fimmick.com/en/products/"))).toBe(true);
    expect(JSON.stringify(hub)).not.toMatch(/offers|price|aggregateRating|review/i);
  });
});
