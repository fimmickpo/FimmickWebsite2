import { describe, expect, it } from "vitest";
import { describeWith, fitDescription } from "@/lib/seo";
import { legalDetail, SUPERSEDED_LEGAL } from "@/lib/v52/pages/legal";
import { cases } from "@/content/cases";
import { t } from "@/lib/i18n";
import { articleDescription } from "@/lib/resources";

const strings = (n: unknown, out: string[] = []): string[] => {
  if (typeof n === "string") out.push(n);
  else if (Array.isArray(n)) n.forEach((x) => strings(x, out));
  else if (n && typeof n === "object") ((n as { c?: unknown[] }).c ?? []).forEach((x) => strings(x, out));
  return out;
};

describe("describeWith", () => {
  it("leaves a description that already says enough", () => {
    const long = "Quotes arrive by email, PDF, spreadsheet and chat, and comparing them by hand is slow and misses detail.";
    expect(describeWith(long, "Anything else.")).toBe(long);
  });

  it("adds the page's supporting sentence to a thin one, without a space in Chinese", () => {
    expect(describeWith("住客意見分散。", "每則回覆都由經理批准。")).toBe("住客意見分散。每則回覆都由經理批准。");
    expect(describeWith("Feedback is scattered.", "Every reply is approved by a manager.")).toBe("Feedback is scattered. Every reply is approved by a manager.");
  });

  it("never repeats copy and skips empty support", () => {
    expect(describeWith("Short.", "", "Short.")).toBe("Short.");
  });

  it("gives every zh-Hans case study a description of at least 45 characters", () => {
    for (const c of cases.filter((x) => !x.seoDescription)) {
      const text = fitDescription(describeWith(t(c.problem, "zh-hans"), t(c.outcome, "zh-hans")));
      expect(text.length, c.slug).toBeGreaterThanOrEqual(45);
      expect(text.length, c.slug).toBeLessThanOrEqual(155);
    }
  });
});

describe("legal pages publish no draft markers", () => {
  it("renders the current English policy where the locale's own text is an older draft", () => {
    for (const [locale, ids] of Object.entries(SUPERSEDED_LEGAL)) {
      for (const id of ids ?? []) {
        expect(legalDetail(id, locale as "zh-hant")).toEqual(legalDetail(id, "en"));
      }
    }
  });

  it("no locale's policy body says 待確認", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      for (const id of ["privacy", "terms", "cookies", "data-deletion"]) {
        const text = strings(legalDetail(id, locale)).join(" ");
        expect(text, `${locale} ${id}`).not.toMatch(/待確認|待确认|pending confirmation/i);
      }
    }
  });
});

describe("language links on Knowledge Hub list pages", () => {
  it("send a page number the other locale does not have to that locale's hub", async () => {
    const { localeSwitchTarget } = await import("@/lib/locale-switch-targets");
    const { knowledgePageCount } = await import("@/lib/resources");
    const en = knowledgePageCount("en");
    const hant = knowledgePageCount("zh-hant");
    expect(hant).toBeGreaterThan(en);
    expect(localeSwitchTarget(`/zh-hant/knowledge-hub/page/${en}`, "en")).toBe(`/en/knowledge-hub/page/${en}`);
    expect(localeSwitchTarget(`/zh-hant/knowledge-hub/page/${en + 1}`, "en")).toBe("/en/knowledge-hub");
    expect(localeSwitchTarget(`/zh-hant/knowledge-hub/page/${hant}`, "zh-hans")).toBe(hant > knowledgePageCount("zh-hans") ? "/zh-hans/knowledge-hub" : `/zh-hans/knowledge-hub/page/${hant}`);
  });
});

describe("post-build language links agree with the rendered ones", () => {
  it("switchHref (scripts/v52/locale-html-artifacts.mjs) matches localeSwitchTarget on every list page", async () => {
    const { switchHref } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const { localeSwitchTarget } = await import("@/lib/locale-switch-targets");
    const { knowledgePageCount } = await import("@/lib/resources");
    for (const from of ["en", "zh-hant", "zh-hans"] as const) {
      for (let n = 2; n <= knowledgePageCount(from); n += 1) {
        for (const code of ["en", "zh-hant", "zh-hans"] as const) {
          expect(switchHref(code, `/knowledge-hub/page/${n}`), `${from} ${n} → ${code}`).toBe(localeSwitchTarget(`/${from}/knowledge-hub/page/${n}`, code));
        }
      }
    }
  });
});

describe("zh-Hant privacy and data-deletion follow the current English policy", () => {
  type N = string | { el?: string; href?: string; c?: N[] } | N[];
  const shape = (n: N): unknown =>
    typeof n === "string" ? "text" : Array.isArray(n) ? n.map(shape) : { el: n.el, href: n.href?.replace(/^\/(en|zh-hant)\//, "/~/"), c: (n.c ?? []).map(shape) };
  for (const id of ["privacy", "data-deletion"]) {
    it(`${id}: same elements and links as the English body, in Traditional Chinese`, () => {
      const hant = legalDetail(id, "zh-hant") as unknown as N;
      expect(shape(hant)).toEqual(shape(legalDetail(id, "en") as unknown as N));
      const text = strings(hant).join("");
      expect(text).toMatch(/30 日/);
      expect(text).toMatch(/新加坡/);
      expect(text).not.toMatch(/待確認|尚未確認/);
    });
  }
});

describe("/llms.txt lists the case-study pages", () => {
  it("names every case study with the title and description its page publishes", async () => {
    const { GET } = await import("@/app/llms.txt/route");
    const { pageMetadata } = await import("@/lib/seo");
    const body = await (await GET(new Request("https://www.fimmick.com/llms.txt", { headers: { host: "www.fimmick.com", "x-forwarded-proto": "https" } }))).text();
    const section = body.slice(body.indexOf("### Case studies"), body.indexOf("## Proof and learning"));
    expect([...section.matchAll(/^- \[/gm)].length).toBe(cases.length);
    for (const c of cases) {
      const meta = pageMetadata({ locale: "en", path: `/case-studies/${c.slug}`, title: t(c.seoTitle ?? c.title, "en"), description: c.seoDescription ? t(c.seoDescription, "en") : describeWith(t(c.problem, "en"), t(c.outcome, "en")) });
      expect(section).toContain(`- [${t(c.seoTitle ?? c.title, "en")}](https://www.fimmick.com/en/case-studies/${c.slug}): ${meta.description}`);
    }
  });
});

describe("Knowledge Hub article descriptions", () => {
  const body = (x: string, borrowed = false, lang: "en" | "zh-hant" | "zh-hans" = "zh-hant") => ({ blocks: [{ t: "h" as const, x: "標題" }, { t: "p" as const, x }], borrowed, lang });
  it("adds the opening paragraph, without markup, to a thin summary", () => {
    expect(articleDescription("短摘要。", body("文章的**第一段**，見[這裡](/x)，內容較長。"))).toBe("短摘要。文章的第一段，見這裡，內容較長。");
  });
  it("uses the paragraph alone when it already starts with the summary", () => {
    expect(articleDescription("短摘要", body("短摘要，然後再多說一點內容。"))).toBe("短摘要，然後再多說一點內容。");
  });
  it("skips a date line and a paragraph that repeats the summary", () => {
    const blocks = { blocks: [{ t: "p" as const, x: "10月30日 (灣仔)" }, { t: "p" as const, x: "短 摘要。" }, { t: "p" as const, x: "這一段才是文章真正的開首內容。" }], borrowed: false, lang: "zh-hant" as const };
    expect(articleDescription("短摘要。", blocks)).toBe("短摘要。這一段才是文章真正的開首內容。");
  });
  it("leaves out a sentence that cites a percentage", () => {
    expect(articleDescription("短摘要。", body("顧客數據比任何時候都重要。根據某調查，品牌生意多出 40%。"))).toBe("短摘要。顧客數據比任何時候都重要。");
  });
  it("drops a whole English sentence with a decimal percentage", () => {
    const en = { blocks: [{ t: "p" as const, x: "Customer data matters more than ever for every brand. One survey found 3.5% more revenue. Brands first need to join it up." }], borrowed: false, lang: "en" as const };
    expect(articleDescription("A short summary.", en)).toBe("A short summary. Customer data matters more than ever for every brand. Brands first need to join it up.");
  });
  it("leaves a percentage out of the summary too, and keeps a summary cut short", () => {
    expect(articleDescription("高達 97% 的受訪者這樣認為。我們需要掌握哪些技能", body("這一段才是文章真正的開首內容。"))).toBe("我們需要掌握哪些技能這一段才是文章真正的開首內容。");
    expect(articleDescription("只有 20% 的一句。", body("這一段才是文章真正的開首內容。"))).toBe("這一段才是文章真正的開首內容。");
  });
  it("leaves out other data figures", () => {
    const one = (x: string) => articleDescription(x, body("這一段才是文章真正的開首內容。"));
    expect(one("你知道全球每天花多少時間在YouTube上嗎？答案是10億小時。")).toBe("你知道全球每天花多少時間在YouTube上嗎？這一段才是文章真正的開首內容。");
    expect(one("即是投放 $1,000 廣告，要額外支付 $ 300 給蘋果。")).toBe("這一段才是文章真正的開首內容。");
    expect(one("CPC 於十年間增加了 4.2 倍。")).toBe("這一段才是文章真正的開首內容。");
    expect(one("調查顯示用戶每月平均只會給 6 個 Like。")).toBe("這一段才是文章真正的開首內容。");
    expect(one("有人說一個貼文要五萬。")).toBe("這一段才是文章真正的開首內容。");
  });
  it("leaves out years and counts too, but keeps names with digits and durations", () => {
    const one = (x: string) => articleDescription(x, body("這一段才是文章真正的開首內容。"));
    expect(one("認識 2024 年數碼營銷的趨勢！品牌要做好準備。")).toBe("品牌要做好準備。這一段才是文章真正的開首內容。");
    expect(one("本文破解自主營銷的 5 大迷思。讓我們分享三個秘密招式！品牌要做好準備。")).toBe("品牌要做好準備。這一段才是文章真正的開首內容。");
    const kept = "歡迎參加我們簡短的 5 分鐘問卷，了解 iOS 14、GA4 及 B2B 營銷的影響。";
    expect(one(kept)).toBe(kept + "這一段才是文章真正的開首內容。");
  });
  it("reads further paragraphs until the description is long enough", () => {
    const blocks = { blocks: [{ t: "p" as const, x: "2019 年是重要的一年。" }, { t: "p" as const, x: "這一段才是文章真正的開首內容。" }, { t: "p" as const, x: "第二段補充更多內容，令描述更完整。" }], borrowed: false, lang: "zh-hant" as const };
    expect(articleDescription("短摘要。", blocks)).toBe("短摘要。這一段才是文章真正的開首內容。第二段補充更多內容，令描述更完整。");
  });
  it("does not repeat a summary whose opening paragraph differs only in spacing and figures", () => {
    expect(articleDescription("你知道每天花多少時間在YouTube上嗎？答案是10億小時。那麼，要怎樣制定策略呢？", body("你知道每天花多少時間在 YouTube 上嗎？答案是10億小時。那麼，要怎樣制定策略呢？"))).toBe("你知道每天花多少時間在YouTube上嗎？那麼，要怎樣制定策略呢？");
  });
  it("drops a sentence the summary already has from the paragraph it adds", () => {
    expect(articleDescription("怎樣獲得更多 Like？讓我們分享秘密招式！", body("怎樣獲得更多 Like？網上有不少小貼士，不過是否每一個都是正確的？"))).toBe("怎樣獲得更多 Like？讓我們分享秘密招式！網上有不少小貼士，不過是否每一個都是正確的？");
  });
  it("keeps the summary for pinned zh-Hans pages, borrowed bodies and another script", () => {
    expect(articleDescription("有 87% 的人。短摘要。", body("第一段。"), { pinned: true, locale: "zh-hans" })).toBe("短摘要。");
    expect(articleDescription("简短摘要。", body("這一段才是文章真正的開首內容。"), { pinned: true, locale: "zh-hans" })).toBe("简短摘要。这一段才是文章真正的开首内容。");
    expect(articleDescription("短摘要。", body("第一段。", true, "zh-hans"), { locale: "zh-hant" })).toBe("短摘要。");
    expect(articleDescription("短摘要。", body("這是借用但同語言的第一段。", true), { locale: "zh-hant" })).toBe("短摘要。這是借用但同語言的第一段。");
    expect(articleDescription("短摘要。", body("An English opening paragraph."))).toBe("短摘要。");
  });
});

describe("thin descriptions get a second sentence from the same page", () => {
  it("keeps a long enough description as it is", () => {
    const long = "這是一段已經足夠長的描述，包含四十五個以上的中文字元，因此不需要再加上其他內容來補充說明網頁的主題。";
    expect(describeWith(long, "另一句。")).toBe(long);
  });
});
