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
    expect(rules("GEO 亦不能保證 AI 助手的回答方式。分數並非保證。不包括 保證排名。", "zh")).toEqual([]);
    expect(rules("Will a better score guarantee AI recommends us? No. Do you guarantee a ranking? No one can.", "en")).toEqual([]);
    expect(rules("分數提升是否保證 AI 會推薦我們？ 不會。此情境不需要或承諾自動回覆或保證服務成果。", "zh")).toEqual([]);
    expect(rules("我們保證排名。", "zh")).toContain("guarantee-zh");
    // A typographic arrow on an external link is not an emoji; a pictograph is.
    expect(rules("Visit Kinnso ↗", "en")).toEqual([]);
    expect(rules("Visit Kinnso 🚀", "en")).toContain("emoji");
  });

  it("leaves a directly negated real-time, alert or 即時 line alone, and still flags the claim", () => {
    // Sales pass (4 Dec 2026): limit lines that deny the claim are what the guideline asks for.
    expect(rules("Risk prompts for your team to judge (this is not a promise of real-time alerts).", "en")).toEqual([]);
    expect(rules("They are not a real-time alert service, and they are not a complete record.", "en")).toEqual([]);
    expect(rules("It does not promise instant alerts, precise share-of-voice percentages, or private messages.", "en")).toEqual([]);
    expect(rules("交由團隊判斷的風險提示（並不承諾即時警報）。風險項目並不是即時警報服務。", "zh")).toEqual([]);
    expect(rules("不承诺即时警报。样本画面中的数字仅供示意，并非即时结果。", "zh")).toEqual([]);
    expect(rules("研究與草稿只供審閱，並不是對管道、成交率或上市所需時間的保證。", "zh")).toEqual([]);
    // The claim itself, and a negation elsewhere in the sentence, are still flagged.
    expect(rules("Get real-time alerts on every mention.", "en")).toContain("realtime-alerts");
    expect(rules("No setup needed: real-time alerts are included.", "en")).toContain("realtime-alerts");
    expect(rules("There is no limit, and leadership gets real-time visibility.", "en")).toContain("realtime-alerts");
    expect(rules("即時警報通知您的團隊。", "zh")).toContain("hype-zh");
    expect(rules("在不同平台即時發佈。", "zh")).toContain("hype-zh");
    expect(rules("回覆非常即時。", "zh")).toContain("hype-zh");
    expect(rules("這是對成交率的保證。", "zh")).toContain("guarantee-zh");
  });

  it("flags retired FIMMICK working names and 繁中 register breaks", () => {
    expect(rules("Try AI Ad Copilot or AISO.", "en")).toContain("retired-name");
    expect(rules("Try FIMMICK Content Copilot.", "en")).toContain("retired-name");
    // AI Ad Copilot is an approved display name (t981u, 11 Nov 2026).
    expect(rules("Review the recommendation in AI Ad Copilot.", "en")).toEqual([]);
    expect(rules("每日忙碌嘅你，我哋幫你保證成效！", "zh")).toEqual(expect.arrayContaining(["exclamation", "cantonese", "ni", "guarantee-zh"]));
  });

  it("reads only the page <main>, and recognises listing pages", () => {
    expect(mainText('<header>Wow!</header><main><p>Plain &amp; calm.</p><script>alert("!")</script></main>')).toBe("Plain & calm.");
    expect(isListing("/en/knowledge-hub/page/3")).toBe(true);
    expect(isListing("/zh-hant/knowledge-hub/category/SMB")).toBe(true);
    expect(isListing("/en/knowledge-hub/some-article")).toBe(false);
  });
});
