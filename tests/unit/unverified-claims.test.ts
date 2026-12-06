import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tidyArticleBlocks } from "@/lib/resources";
import { UNVERIFIED_CLAIM_CUTS, stripUnverifiedClaims } from "@/lib/unverified-claims";
import type { LegacyLocale } from "@/lib/i18n";

type Block = { t: "h" | "p"; x: string } | { t: "ul"; items: string[] };
const locales: LegacyLocale[] = ["en", "zh-hant", "zh-hans"];
const bodies = Object.fromEntries(locales.map((l) => [l, JSON.parse(readFileSync(`content/legacy/articles-${l}.json`, "utf8")) as Record<string, Block[]>]));
const text = (b: { t: string; x?: string; items?: string[] }) => (b.t === "ul" ? (b.items ?? []).join(" ") : (b.x ?? ""));

// Agent and brand counts, and the "eight Asian markets" footprint, in all three languages.
const CLAIM = /4,?000\+? ?(AI )?(agents|代理|智能体)|500(\+|-plus| ?多| ?余|余)? ?(個|个)?品牌|500\+? brands|over 500 brands|逾 ?500 ?個品牌|eight (Asian )?markets|8 Asian markets|八個(亞洲)?市場|八个(亚洲)?市场|八大市场|亞洲八|亚洲八/i;

describe("unverified company claims in the 2026 guides", () => {
  it("lists cuts that each match their source paragraph exactly once", () => {
    for (const [slug, byLocale] of Object.entries(UNVERIFIED_CLAIM_CUTS)) {
      for (const l of locales) {
        const cuts = byLocale[l];
        expect(cuts?.length, `${slug} ${l}`).toBeTruthy();
        const paragraphs = (bodies[l][slug] ?? []).filter((b) => b.t === "p").map(text);
        for (const cut of cuts!) {
          const hits = paragraphs.flatMap((p) => p.split(cut).length - 1);
          expect(hits.reduce((a, n) => a + n, 0), `${slug} ${l}: ${cut.slice(0, 40)}`).toBe(1);
        }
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

  it("drops a paragraph only when the whole paragraph is the claim", () => {
    for (const [slug, byLocale] of Object.entries(UNVERIFIED_CLAIM_CUTS)) {
      for (const l of locales) {
        const before = bodies[l][slug];
        const after = stripUnverifiedClaims(before, slug, l);
        const whole = byLocale[l]!.filter((cut) => before.some((b) => b.t === "p" && b.x.trim() === cut.trim())).length;
        expect(before.length - after.length, `${slug} ${l}`).toBe(whole);
      }
    }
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

  it("does not touch other articles", () => {
    const other = Object.keys(bodies.en).find((s) => !(s in UNVERIFIED_CLAIM_CUTS))!;
    expect(stripUnverifiedClaims(bodies.en[other], other, "en")).toBe(bodies.en[other]);
  });
});
