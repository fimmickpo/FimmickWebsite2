import { describe, expect, it } from "vitest";
import data from "@/content/v52/pages/services.json";

/**
 * The 7 Dec 2026 service copy (11 production service pages, English and Traditional Chinese) carries fixed
 * sentences that must stay verbatim, and terms it must not show. Copy edits that drop or paraphrase a
 * fixed sentence fail here.
 */
const SLUGS = ["digitalmarketing", "seo-aeo", "crm-sales", "marketing-automation", "data-hub", "customer-experience", "business-intelligence", "koc-community", "digital-experience", "workflow-automation", "social-listening"];
const LOCK = {
  en: { pack: "AI prepares the work, your people decide.", cta: "Book a 20-minute consultation", geo: "It measures readiness; it does not track AI mentions or guarantee citations.", meta: "Meta remains analysis only — no account changes" },
  "zh-hant": { pack: "AI 負責準備，決定權在您的團隊。", cta: "預約 20 分鐘諮詢", geo: "體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。", meta: "它不會把變更寫入 Meta Ads。" },
} as const;
const pages = data as unknown as Record<string, Record<string, { cta: { label: string } }>>;
/** Every visible string of a page, with the inline marks removed and link targets dropped. */
const visible = (page: unknown) =>
  JSON.stringify(page)
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/\*\*/g, "")
    .replace(/[[\]]/g, "");

describe("service pages: approved fixed sentences", () => {
  for (const slug of SLUGS) {
    for (const locale of ["en", "zh-hant"] as const) {
      const page = pages[slug][locale];
      const text = visible(page);
      it(`${slug} ${locale}`, () => {
        if (locale === "en") {
          expect(text).toContain(LOCK.en.pack);
        } else {
          expect(text).not.toContain(LOCK["zh-hant"].pack);
          expect(text).not.toContain(LOCK["zh-hant"].geo);
          expect(text).toContain("告訴我們你現在面對的業務問題，FIMMICK 會說明可以怎樣用服務和旗下 AI 產品幫你。");
        }
        expect(page.cta.label).toBe(LOCK[locale].cta);
        if (locale === "en" && (slug === "seo-aeo" || slug === "business-intelligence")) expect(text).toContain(LOCK[locale].geo);
        // The Meta non-write-back sentence stays on the digital marketing page. Naming AI Ad Copilot
        // on another service (the approved KOC answer) does not add that sentence.
        if (slug === "digitalmarketing") expect(text).toContain(LOCK[locale].meta);
        // 發佈 is the approved Traditional Chinese wording, so the older 發布 is the one rejected here.
        expect(text).not.toMatch(/\bAIP\b|Buyer OS|AISO|GEOAIMax|Book a 20-minute call|運營|發布|待確認|INTERNAL DRAFT|\bSKU\b/);
      });
    }
  }
});
