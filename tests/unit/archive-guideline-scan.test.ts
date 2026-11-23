import { describe, expect, it } from "vitest";
import { isListing, mainText, scanText } from "../../scripts/brand/archive-guideline-scan.mjs";

const rules = (text: string, lang: "en" | "zh") => scanText(text, lang).map((f) => f.rule);

/** The brand-guideline archive report (docs/brand): the rules must flag breaches and leave compliant copy alone. */
describe("archive guideline scan", () => {
  it("flags exclamation marks, hype words, real-time claims, guarantees and FIMMICK casing", () => {
    expect(rules("Join our webinar today! Fimmick will revolutionise marketing with real-time alerts and guarantee results.", "en")).toEqual(
      expect.arrayContaining(["exclamation", "fimmick-case", "hype-en", "realtime-alerts", "guarantee"]),
    );
  });

  it("does not flag what the guideline asks for", () => {
    // The mandatory GEO disclaimer, the legal name, a third-party product, a numbered list item.
    const ok = "It measures readiness; it does not track AI mentions or guarantee citations. Fimmick Limited. Ask Microsoft Copilot. Warning Sign #1.";
    expect(rules(ok, "en")).toEqual([]);
    expect(rules("體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。由您的團隊審批。", "zh")).toEqual([]);
  });

  it("flags retired FIMMICK working names and 繁中 register breaks", () => {
    expect(rules("Try AI Ad Copilot or AISO.", "en")).toContain("retired-name");
    expect(rules("每日忙碌嘅你，我哋幫你保證成效！", "zh")).toEqual(expect.arrayContaining(["exclamation", "cantonese", "ni", "guarantee-zh"]));
  });

  it("reads only the page <main>, and recognises listing pages", () => {
    expect(mainText('<header>Wow!</header><main><p>Plain &amp; calm.</p><script>alert("!")</script></main>')).toBe("Plain & calm.");
    expect(isListing("/en/knowledge-hub/page/3")).toBe(true);
    expect(isListing("/zh-hant/knowledge-hub/category/SMB")).toBe(true);
    expect(isListing("/en/knowledge-hub/some-article")).toBe(false);
  });
});
