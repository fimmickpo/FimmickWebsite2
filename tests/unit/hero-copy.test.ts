import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CinematicHero } from "@/components/home/sections";
import { hero, heroBrandText, heroHans, heroTitle, homeDocumentTitle, homeMetaDescription } from "@/content/home";
import { fitDescription } from "@/lib/seo";
import type { Locale } from "@/lib/i18n";

function heroCopy(locale: Locale) {
  const html = renderToStaticMarkup(createElement(CinematicHero, { locale }));
  const copy = html.slice(html.indexOf("cine-hero__copy"), html.indexOf("cine-hero__media"));
  return { html: copy, text: copy.replace(/<[^>]+>/g, "") };
}

describe("homepage hero copy", () => {
  it("is the tagline, the brand line, and the two calls to action", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const { html, text } = heroCopy(locale);
      expect(html.match(/<p /g)?.length ?? 0, locale).toBe(1);
      expect(html.match(/<a /g)?.length ?? 0, locale).toBe(2);
      expect(text).toContain(heroTitle(locale));
      expect(text).toContain(heroBrandText(locale));
      expect(html).not.toContain("cine-hero__body");
      expect(html).not.toContain("scroll-cue");
    }
    expect(heroTitle("zh-hans")).toBe(heroHans.title);
    expect(heroBrandText("zh-hans")).toBe(heroHans.brand);
    expect(heroBrandText("en")).toBe("AI prepares the work, your people decide.");
    expect(heroBrandText("zh-hant")).toBe("AI 負責準備，決定權在您的團隊。");
    expect(homeDocumentTitle("zh-hans")).toBe(`FIMMICK｜${heroHans.title}`);
    expect(homeDocumentTitle("en")).toBe("FIMMICK | AI solutions for the AI age");
    expect(homeDocumentTitle("zh-hant")).toBe(`FIMMICK｜${hero.title.zh}`);
  });

  it("does not render a supporting paragraph, the retired lines, or a confirmation marker", () => {
    const gone = [
      "AI products for the work that wins customers",
      "為贏得客戶的關鍵工作而設的 AI 產品",
      "为赢得客户的关键工作而设的 AI 产品",
      "AI prepares the work. Your people decide.",
      "Insight briefs, launch content",
      "AI 準備工作，由你的人決定。",
      "由 AI 準備，由您決定。",
      "由 AI 准备，由您决定。",
      "AI 根據已確認的資料草擬",
      "待確認",
      "合作夥伴",
    ];
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const { text } = heroCopy(locale);
      for (const phrase of gone) expect(text, phrase).not.toContain(phrase);
    }
  });

  it("uses the two hero lines as the search description", () => {
    expect(homeMetaDescription("en")).toBe("AI solutions for the AI age. AI prepares the work, your people decide.");
    expect(homeMetaDescription("zh-hant")).toBe("為 AI 時代而設的 AI 方案。AI 負責準備，決定權在您的團隊。");
    expect(homeMetaDescription("zh-hans")).toBe(`${heroHans.title}。${heroHans.brand}`);
    const description = fitDescription(homeMetaDescription("en"));
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).not.toContain("Insight briefs");
  });
});
