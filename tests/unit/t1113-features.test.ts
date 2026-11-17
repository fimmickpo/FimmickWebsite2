import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { v52Chrome, v52Doc } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";

const locales = ["en", "zh-hant", "zh-hans"] as const;

function block(html: string, id: string, end: string) {
  const start = html.indexOf(`id="${id}"`);
  expect(start, id).toBeGreaterThanOrEqual(0);
  const stop = html.indexOf(end, start);
  return html.slice(start, stop);
}

describe("13 Nov product features and R1 copy", () => {
  // HELD: t1113 --check fails on the missing AI Ops new-client availability hold after approved Home and GEO supersessions (Willy decision pending)
  it.skip("is applied", () => {
    expect(() => execFileSync("node", ["scripts/v52/t1113-features-apply.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("uses an R1 service label verbatim on the Traditional services page", () => {
    expect(v52Doc("zh-hant", "services").main).toContain("統籌各渠道推廣");
  });

  it("uses an R1 Simplified chrome label verbatim", () => {
    expect(v52Chrome("zh-hans").header).toContain("吸引合适的受众");
    expect(v52Chrome("zh-hans").header).not.toContain("Reach and attract the right people");
  });

  for (const locale of locales) {
    it(`${locale}: launched products list their approved features`, () => {
      const geo = block(v52Doc(locale, "products/geo").main, "product-features-geo", "</section>");
      const crm = block(v52Doc(locale, "products/crm-ops").main, "product-features-crm", "</section>");
      const studio = block(v52Doc(locale, "products/aip").main, "product-features-studio", "</section>");
      const listening = block(v52Doc(locale, "products/social-listening").main, "product-features-listening", "</section>");
      const products = v52Doc(locale, "products").main;
      const calendar = block(products, "product-features-calendar", "</ul>");
      const ads = block(products, "product-features-ads", "</ul>");

      expect(geo).toMatch(/Pro plans are available on some products\.|部分產品設有 Pro 方案。|部分产品设有 Pro 方案。/);
      expect(geo).toMatch(/client reports|客戶報告|客户报告/);
      expect(geo).not.toMatch(/Share-of-Voice|history over time|一段時間內的歷史|一段时间内的历史/);
      expect(geo).not.toMatch(/\$|HK\$|USD|trial/);
      expect(crm).toContain("CSV");
      expect(crm.match(/AI Review/g)?.length).toBe(1);
      // R2.5 delta: Content Calendar is unchanged (no rows); the catalog localises 简 labels.
      expect(calendar).toContain(locale === "zh-hans" ? "草稿状态：灵感、草稿、已发布。" : "Inspiration");
      expect(calendar).not.toMatch(/before it is scheduled|排程前|定时发布前/);
      expect(ads).not.toMatch(/Meta|Facebook/);
      expect(ads).toMatch(/Google Ads/);
      expect(ads).not.toMatch(/keyword-plan template|Keyword plan 模板|完整的對話模板|完整的对话模板|alerts|Alerts/);
      expect(ads).toMatch(/Performance Max/);
      expect(studio).not.toMatch(/not claimed|不聲稱|不声称|successfully generated|export succeeded|已成功生成|已成功匯出|已成功导出/);
      expect(listening).not.toMatch(/WhatsApp|whatsapp|私人群|private group|私人訊息|私人消息/i);
    });
  }

  it("keeps the AI Ops member portal and operational report features", () => {
    for (const locale of locales) {
      const ops = block(v52Doc(locale, "products/property-tools").main, "product-features-ops", "</section>");
      expect(ops).toContain({ en: "A member entry point and member tools.", "zh-hant": "會員入口及會員工具。", "zh-hans": "会员入口及会员工具。" }[locale]);
      expect(ops).toMatch(/Operational reports|營運報告|运营报告/);
    }
  });

  it("keeps the locked hero and removes the superseded GEO scoring detail", () => {
    // R2.4 GEO-03 n=9 removes the scoring allocation from the GEO page.
    expect(v52Doc("en", "products/geo").main).not.toContain("Core 45 points");
    expect(v52Doc("en", "home").main).toContain("AI prepares the work, your people decide.");
  });

  // HELD: new-client availability, PDPO and location notes require decisions (Willy decision pending)
  it.skip("keeps the new-client and other held notes", () => {
    expect(v52Doc("en", "products/property-tools").main).toContain("待確認：new-client availability");
    expect(v52Doc("en", "products/crm-ops").main).toContain("待確認：PDPO wording, legal check");
    expect(v52Doc("en", "about").main).toContain("待確認：地點公開描述；法律地位待確認");
  });

  it("does not render status badges, hold chips or sample sections", () => {
    const pages = ["products", "products/geo", "products/crm-ops", "products/property-tools", "products/ai-website", "products/aip", "about", "home", "solutions"] as const;
    for (const locale of locales) {
      for (const id of pages) {
        const html = presentPublicHtml(v52Doc(locale, id).main, locale);
        expect(html, `${locale} ${id}`).not.toMatch(/class="tag tag-(?:live|soon|concept)"/);
        expect(html, `${locale} ${id}`).not.toMatch(/class="tbc"/);
        expect(html, `${locale} ${id}`).not.toMatch(/<h2>[^<]*(?:Sample|示例 Sample|示意方案)/);
        expect(html, `${locale} ${id}`).not.toMatch(/Illustrative solution · Proposed work|示意方案 · 擬議工作|示意方案 · 拟议工作/);
      }
      const chrome = presentPublicHtml(v52Chrome(locale).header, locale);
      expect(chrome).not.toMatch(/class="tag tag-/);
      expect(chrome).not.toContain("connects the products through MCP");
      expect(chrome).not.toContain("連接各產品");
      expect(chrome).not.toContain("连接各产品");
    }
  });
});
