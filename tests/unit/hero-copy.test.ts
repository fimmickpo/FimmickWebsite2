import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CinematicHero } from "@/components/home/sections";
import { hero, heroBrandText, heroC2Line, heroHans, heroTitle, homeDocumentTitle, homeMetaDescription } from "@/content/home";
import { fitDescription } from "@/lib/seo";
import type { Locale } from "@/lib/i18n";

function heroCopy(locale: Locale) {
  const html = renderToStaticMarkup(createElement(CinematicHero, { locale }));
  const copy = html.slice(html.indexOf("cine-hero__copy"), html.indexOf("cine-hero__media"));
  return { html: copy, text: copy.replace(/<[^>]+>/g, "") };
}

function heroCardDrafts(locale: Locale) {
  const html = renderToStaticMarkup(createElement(CinematicHero, { locale }));
  const start = html.indexOf('class="hero-card"');
  const end = html.indexOf("hero-card__notice");
  const card = html.slice(start, end);
  return [...card.matchAll(/class="hero-card__draft"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
}

describe("homepage hero sample caption", () => {
  it("renders only the current locale's caption, with the confirmed wording", () => {
    expect(heroCardDrafts("en")).toEqual([
      "Meet the 750 ml bottle that stays put in your bag. Double-wall stainless steel, a lid that locks, and three colours: Harbour Blue, Stone and Lime. Which one is yours?",
    ]);
    expect(heroCardDrafts("zh-hant")).toEqual([
      "750 毫升，放進袋中也安心。雙層不銹鋼、杯蓋設鎖扣，三款顏色：海港藍、岩石灰、青檸。您會選哪一款？",
    ]);
    expect(heroCardDrafts("zh-hans")).toEqual([
      "750 毫升，放进包里也安心。双层不锈钢、杯盖设锁扣，三款颜色：海港蓝、岩石灰、青柠。您会选哪一款？",
    ]);
  });
});

describe("homepage hero copy", () => {
  it("is the tagline, the brand line, and the two calls to action", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const { html, text } = heroCopy(locale);
      expect(html.match(/<p /g)?.length ?? 0, locale).toBe(2);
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
    expect(homeDocumentTitle("en")).toBe("FIMMICK | AI Solutions for the AI Age");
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

  it("uses Tess's Simplified disclaimer and skip label, and leaves the other Simplified lines", () => {
    expect(heroC2Line("zh-hans", "disclaimer")).toBe("体检衡量的是就绪程度，并非 AI 实际提及次数，也不保证被引用。");
    expect(heroC2Line("zh-hans", "skip")).toBe("跳过动画");
    expect(heroC2Line("zh-hans", "book")).toBe("预约 20 分钟咨询");
    expect(heroC2Line("zh-hans", "scan")).toBe("免费体检您的网站");
    expect(heroC2Line("zh-hans", "pause")).toBe("暂停动画");
    expect(heroC2Line("zh-hans", "play")).toBe("播放动画");
    expect(heroC2Line("zh-hans", "controls")).toBe("开场动画控制");
    expect(heroC2Line("zh-hant", "skip")).toBe("略過動畫");
    expect(heroC2Line("en", "skip")).toBe("Skip animation");
  });

  it("uses the two hero lines as the search description", () => {
    expect(homeMetaDescription("en")).toBe("AI Solutions for the AI Age. AI prepares the work, your people decide.");
    expect(homeMetaDescription("zh-hant")).toBe("為 AI 時代而設的 AI 方案。AI 負責準備，決定權在您的團隊。");
    expect(homeMetaDescription("zh-hans")).toBe(`${heroHans.title}。${heroHans.brand}`);
    const description = fitDescription(homeMetaDescription("en"));
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).not.toContain("Insight briefs");
  });
});
