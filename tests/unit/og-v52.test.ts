import { describe, expect, it } from "vitest";
import { hasV52ShareImage, v52ShareCard } from "@/lib/og-v52";
import { v52Catalog } from "@/lib/v52/catalog";
import { locales } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

describe("v5.2 share cards", () => {
  it("covers product, case, solution, service and about pages, not legal or contact", () => {
    for (const id of ["products", "products/geo", "cases/property", "solutions", "services/seo-aeo", "about"]) expect(hasV52ShareImage(id)).toBe(true);
    for (const id of ["home", "contact", "privacy", "scan"]) expect(hasV52ShareImage(id)).toBe(false);
  });
  it("splits Name — subtitle into eyebrow and headline", () => {
    expect(v52ShareCard("en", "products/geo")).toEqual({ eyebrow: "Products", title: "GEO / AI SEO" });
    expect(v52ShareCard("en", "cases")).toEqual({ eyebrow: "Cases", title: "How the work gets done" });
  });
  it("publishes share images on www.fimmick.com with the page title as alt", () => {
    const en = pageMetadata({ locale: "en", path: "/solutions", title: "Six solutions", description: "Official solutions.", generatedImage: true });
    const hant = pageMetadata({ locale: "zh-hant", path: "/", title: "為 AI 時代而設的 AI 方案", description: "為 AI 時代而設的 AI 方案。" });
    const images = (meta: ReturnType<typeof pageMetadata>) => (Array.isArray(meta.openGraph?.images) ? meta.openGraph.images : []);
    expect(images(en)[0]).toMatchObject({ url: "https://www.fimmick.com/en/solutions/opengraph-image", alt: "Six solutions" });
    expect(images(hant)[0]).toMatchObject({ url: "https://www.fimmick.com/og.png", alt: "為 AI 時代而設的 AI 方案" });
    expect(en.openGraph?.alternateLocale).toEqual(["zh_HK", "zh_CN"]);
    expect(JSON.stringify(en.openGraph)).not.toMatch(/vercel\.app/);
    const twitter = hant.twitter && typeof hant.twitter === "object" ? hant.twitter.images : undefined;
    expect(twitter).toEqual([{ url: "https://www.fimmick.com/og.png", alt: "為 AI 時代而設的 AI 方案" }]);
  });
  it.each(locales)("every %s card has text and no brand suffix", (locale) => {
    for (const id of Object.keys(v52Catalog().pages).filter(hasV52ShareImage)) {
      const card = v52ShareCard(locale, id);
      expect(card.title, id).toBeTruthy();
      expect(card.title, id).not.toMatch(/[|｜—–-]\s*FIMMICK\s*$|[|｜]\s*$/);
    }
  });
});
