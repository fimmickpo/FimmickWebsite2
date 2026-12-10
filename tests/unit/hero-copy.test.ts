import { describe, expect, it } from "vitest";
import { hero, heroBrandText, heroHans, heroTitle, homeDocumentTitle, homeMetaDescription } from "@/content/home";
import { fitDescription } from "@/lib/seo";

// The served hero is the v5.2 catalog hero, checked byte for byte in t979u.test.ts; these are the
// hero lines that feed the home page's title and search description.
describe("homepage hero copy", () => {
  it("is the tagline and the brand line in every locale", () => {
    expect(heroTitle("zh-hans")).toBe(heroHans.title);
    expect(heroBrandText("zh-hans")).toBe(heroHans.brand);
    expect(heroBrandText("en")).toBe("AI is responsible for preparation; decision rights stay with your team.");
    expect(heroBrandText("zh-hant")).toBe("AI 負責準備，決定權在您的團隊。");
    expect(homeDocumentTitle("zh-hans")).toBe(`FIMMICK｜${heroHans.title}`);
    expect(homeDocumentTitle("en")).toBe("FIMMICK | AI Solutions for the AI Age");
    expect(homeDocumentTitle("zh-hant")).toBe(`FIMMICK｜${hero.title.zh}`);
  });

  it("uses the two hero lines as the search description", () => {
    expect(homeMetaDescription("en")).toBe("AI Solutions for the AI Age. AI is responsible for preparation; decision rights stay with your team.");
    expect(homeMetaDescription("zh-hant")).toBe("為 AI 時代而設的 AI 方案。AI 負責準備，決定權在您的團隊。");
    expect(homeMetaDescription("zh-hans")).toBe(`${heroHans.title}。${heroHans.brand}`);
    const description = fitDescription(homeMetaDescription("en"));
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).not.toContain("Insight briefs");
  });
});
