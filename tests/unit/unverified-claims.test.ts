import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tidyArticleBlocks } from "@/lib/resources";
import { SECOND_PASS_CUTS, UNSOURCED_BENCHMARK_CUTS, UNVERIFIED_CLAIM_CUTS, stripUnverifiedClaims } from "@/lib/unverified-claims";
import type { LegacyLocale } from "@/lib/i18n";

type Block = { t: "h" | "p"; x: string } | { t: "ul"; items: string[] };
const locales: LegacyLocale[] = ["en", "zh-hant", "zh-hans"];
const bodies = Object.fromEntries(locales.map((l) => [l, JSON.parse(readFileSync(`content/legacy/articles-${l}.json`, "utf8")) as Record<string, Block[]>]));
const text = (b: { t: string; x?: string; items?: string[] }) => (b.t === "ul" ? (b.items ?? []).join(" ") : (b.x ?? ""));

// Agent and brand counts, and the "eight Asian markets" footprint, in all three languages.
const CLAIM = /4,?000\+? ?(AI )?(agents|代理|智能体)|500(\+|-plus| ?多| ?余|余)? ?(個|个)?品牌|500\+? brands|over 500 brands|逾 ?500 ?個品牌|eight (Asian )?markets|8 Asian markets|八個(亞洲)?市場|八个(亚洲)?市场|八大市场|亞洲八|亚洲八/i;

describe("unverified company claims in the 2026 guides", () => {
  const pieces = (blocks: Block[]) => blocks.flatMap((b) => (b.t === "ul" ? b.items : [b.x]));
  const count = (blocks: Block[], cut: string) => pieces(blocks).reduce((n, p) => n + p.split(cut.replace(/…$/, "")).length - 1, 0);

  it("lists claim cuts that each match their source exactly once", () => {
    for (const [slug, byLocale] of [...Object.entries(UNVERIFIED_CLAIM_CUTS), ...Object.entries(SECOND_PASS_CUTS)]) {
      for (const l of locales) {
        expect(byLocale[l]?.length, `${slug} ${l}`).toBeTruthy();
        for (const cut of byLocale[l]!) expect(count(bodies[l][slug] ?? [], cut), `${slug} ${l}: ${cut.slice(0, 40)}`).toBe(1);
      }
    }
  });

  it("lists benchmark cuts that each match their source", () => {
    for (const [slug, byLocale] of Object.entries(UNSOURCED_BENCHMARK_CUTS)) {
      for (const l of locales) {
        expect(byLocale[l]?.length, `${slug} ${l}`).toBeTruthy();
        // A section heading can also be a table-of-contents item; both go.
        for (const cut of byLocale[l]!) expect(count(bodies[l][slug] ?? [], cut), `${slug} ${l}: ${cut.slice(0, 40)}`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("leaves no company-scale claim in any rendered article body", () => {
    const left: string[] = [];
    for (const l of locales) {
      for (const [slug, blocks] of Object.entries(bodies[l])) {
        for (const b of tidyArticleBlocks(blocks, slug, l)) {
          if (b.t === "rel") continue;
          const t = text(b);
          // Third-party counts that happen to match: daily ad exposure (zippia) and YouTube's subscriber threshold.
          if (/zippia|訂閱者/.test(t)) continue;
          if (CLAIM.test(t)) left.push(`${l} ${slug}: ${t.slice(0, 80)}`);
        }
      }
    }
    expect(left).toEqual([]);
  });

  it("keeps the rest of each paragraph and its links", () => {
    const tidy = (slug: string, l: LegacyLocale) => tidyArticleBlocks(bodies[l][slug], slug, l).map((b) => (b.t === "rel" ? "" : text(b)));
    const aeo = tidy("answer-engine-optimization-complete-guide", "en");
    expect(aeo).toContain("[The SEO/AEO service](/services/seo-aeo) covers technical AEO auditing, schema implementation, content restructuring, external citation strategy, and ongoing AI mention monitoring.");
    expect(tidy("generative-engine-optimization-guide", "en")).toContain(
      "FIMMICK works with brands across Hong Kong to build AI-ready digital presences. [Our SEO/AEO service](/services/seo-aeo) covers technical audit, structured content strategy, entity optimization, and multilingual GEO.",
    );
    expect(tidy("fimmick-vs-sprinklr", "zh-hant")).toContain(
      "FIMMICK 是一家成立於 2008 年、總部位於香港的 AI 商業轉型機構。Sprinklr 是出售平台的軟件公司，而 FIMMICK 則是結合自研 AI 產品與實戰落地、策略顧問的轉型夥伴。",
    );
    expect(tidy("koc-marketing-hong-kong-playbook", "zh-hans")).toContain("[FIMMICK 的 KOC 与社群服务](/services/koc-community)将上述所有要素整合在内。");
  });

  it("drops a block only when a cut is the whole block", () => {
    for (const table of [UNVERIFIED_CLAIM_CUTS, UNSOURCED_BENCHMARK_CUTS, SECOND_PASS_CUTS]) {
      for (const slug of Object.keys(table)) {
        for (const l of locales) {
          const cuts = [UNVERIFIED_CLAIM_CUTS, UNSOURCED_BENCHMARK_CUTS, SECOND_PASS_CUTS].flatMap((t) => t[slug]?.[l] ?? []).map((c) => c.trim());
          const before = bodies[l][slug];
          const whole = before.filter((b) => (b.t === "ul" ? b.items.every((i) => cuts.includes(i.trim())) : cuts.includes(b.x.trim()))).length;
          expect(before.length - stripUnverifiedClaims(before, slug, l).length, `${slug} ${l}`).toBe(whole);
        }
      }
    }
  });

  it("removes the section C benchmarks and prices, keeping the surrounding text", () => {
    const FIGURE = /\d\s?%|\d\s?x\b|\d\s?倍|HKD|港幣|港元|港币|七成|兩成|eight loyalty|八個忠誠度|八个忠诚度/;
    for (const l of locales) {
      for (const slug of Object.keys(UNSOURCED_BENCHMARK_CUTS)) {
        const before = UNSOURCED_BENCHMARK_CUTS[slug][l]!;
        const rendered = pieces(stripUnverifiedClaims(bodies[l][slug], slug, l));
        for (const cut of before) expect(rendered.some((p) => p.includes(cut.trim())), `${slug} ${l}: ${cut.slice(0, 40)}`).toBe(false);
        // Figures the review flagged are gone; worked examples elsewhere in the ROI guide are allowed.
        if (slug !== "marketing-automation-roi-calculation" && slug !== "state-of-ai-marketing-asia-2026") {
          const left = rendered.filter((p) => FIGURE.test(p) && !/2 billion|20 億|20 亿|500 (and|至)|1,000 (and|至)|10,000|30,000/.test(p));
          expect(left, `${slug} ${l}`).toEqual([]);
        }
      }
    }
    const tidy = (slug: string, l: LegacyLocale) => tidyArticleBlocks(bodies[l][slug], slug, l).map((b) => (b.t === "rel" ? "" : text(b)));
    expect(tidy("crm-loyalty-programs-asia", "en")[1]).toBe("In a market like Hong Kong, the competition for wallet share is fierce.");
    expect(tidy("whatsapp-marketing-automation-hong-kong", "zh-hant")[0]).toBe("WhatsApp 全球月活躍用戶超過 20 億，在香港更是個人及商業通訊的主流平台。對於在港經營的品牌而言，這是一條電郵和社交媒體都無法比擬的直接客戶渠道。");
    const kol = tidy("kol-vs-koc-marketing-hong-kong", "zh-hant");
    expect(kol).not.toContain("費用結構");
    expect(kol).toContain("品牌適配性：哪種方式更適合您？");
    expect(tidy("marketing-automation-roi-calculation", "en").join(" ")).not.toContain("Benchmarks for Asia-Pacific");
    expect(tidy("state-of-ai-marketing-asia-2026", "zh-hans").join(" ")).not.toContain("行业基准");
  });

  it("removes the two results credited to unnamed clients", () => {
    for (const l of locales) {
      for (const [slug, figure] of [["state-of-ai-marketing-asia-2026", "23%"], ["marketing-automation-roi-calculation", "22%"]] as const) {
        const rendered = tidyArticleBlocks(bodies[l][slug], slug, l).map((b) => (b.t === "rel" ? "" : text(b)));
        expect(bodies[l][slug].some((b) => text(b).includes(figure)), `${slug} ${l} source`).toBe(true);
        expect(rendered.some((t) => t.includes(figure)), `${slug} ${l}`).toBe(false);
      }
    }
    // The method paragraph before the case stays.
    expect(tidyArticleBlocks(bodies.en["marketing-automation-roi-calculation"], "marketing-automation-roi-calculation", "en").some((b) => b.t === "p" && b.x.startsWith("Randomly exclude 5 to 10 percent"))).toBe(true);
  });

  it("removes the two survey figures with no source found", () => {
    const tidy = (slug: string, l: LegacyLocale) => tidyArticleBlocks(bodies[l][slug], slug, l).map((b) => (b.t === "rel" ? "" : text(b)));
    for (const l of locales) {
      for (const slug of ["corporate-ai-training-hong-kong", "generative-engine-optimization-guide"]) {
        expect(bodies[l][slug].some((b) => /60 ?%/.test(text(b))), `${slug} ${l} source`).toBe(true);
        expect(tidy(slug, l).some((t) => /60 ?%/.test(t)), `${slug} ${l}`).toBe(false);
      }
    }
    expect(tidy("corporate-ai-training-hong-kong", "en")[0]).toBe("Corporate AI adoption in Hong Kong is accelerating faster than most workforces can absorb it.");
    expect(tidy("generative-engine-optimization-guide", "zh-hant")).toContain(
      "香港、新加坡和台灣的城市消費者採用 AI 輔助搜尋的速度，已超前許多西方市場。B2B 採購團隊在展開任何人工接觸之前，愈來愈多地使用 Perplexity 或 Copilot 來篩選供應商名單。",
    );
  });

  it("removes the second-pass competitor prices, multiple and Edelman attribution", () => {
    const tidy = (slug: string, l: LegacyLocale) => tidyArticleBlocks(bodies[l][slug], slug, l).map((b) => (b.t === "rel" ? "" : text(b))).join("\n");
    for (const l of locales) {
      expect(tidy("fimmick-vs-sprinklr", l)).not.toMatch(/100,000|10 萬|10 万/);
      expect(tidy("fimmick-vs-salesforce-marketing-cloud", l)).not.toMatch(/1,250|500,000/);
      expect(tidy("first-party-data-strategy-asia", l)).not.toMatch(/two to three times|兩至三倍|两到三倍/);
      expect(tidy("koc-marketing-hong-kong-playbook", l)).not.toMatch(/Edelman|愛德曼|爱德曼|branded content|品牌內容|品牌内容/);
    }
    expect(tidy("fimmick-vs-sprinklr", "zh-hant")).toContain("Sprinklr 採用企業級 SaaS 定價模式，落地實施一般需時六至十二個月。");
    expect(tidy("fimmick-vs-salesforce-marketing-cloud", "en")).toContain("Implementation for a mid-market brand in Asia commonly runs six to eighteen months.");
    expect(tidy("first-party-data-strategy-asia", "en")).toContain("A well-designed consent flow is a value exchange.");
    // The "…" cut ends the paragraph at the sentence before it.
    expect(tidy("koc-marketing-hong-kong-playbook", "en")).toContain("Xiaohongshu has become a significant discovery platform for Hong Kong consumers, especially in the 18–35 demographic.\n");
  });

  it("does not touch other articles", () => {
    const other = Object.keys(bodies.en).find((s) => !(s in UNVERIFIED_CLAIM_CUTS) && !(s in UNSOURCED_BENCHMARK_CUTS) && !(s in SECOND_PASS_CUTS))!;
    expect(stripUnverifiedClaims(bodies.en[other], other, "en")).toBe(bodies.en[other]);
  });
});
