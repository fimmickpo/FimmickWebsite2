import { describe, expect, it } from "vitest";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import { publishedChrome, publishedMain } from "../helpers/published";

const locales = ["en", "zh-hant", "zh-hans"] as const;

function block(html: string, id: string, end: string) {
  const start = html.indexOf(`id="${id}"`);
  expect(start, id).toBeGreaterThanOrEqual(0);
  const stop = html.indexOf(end, start);
  return html.slice(start, stop);
}

describe("13 Nov product features and R1 copy", () => {
  it("uses an R1 service label verbatim on the Traditional services page", () => {
    expect(publishedMain("zh-hant", "services")).toContain("統籌各渠道推廣");
  });

  it("uses an R1 Simplified chrome label verbatim", () => {
    expect(publishedChrome("zh-hans").header).toContain("吸引合适的受众");
    expect(publishedChrome("zh-hans").header).not.toContain("Reach and attract the right people");
  });

  for (const locale of locales) {
    it(`${locale}: launched products list their approved features`, () => {
      const geo = block(publishedMain(locale, "products/geo"), "product-features-geo", "</section>");
      const crm = block(publishedMain(locale, "products/crm-ops"), "product-features-crm", "</section>");
      const studio = block(publishedMain(locale, "products/aip"), "product-features-studio", "</section>");
      const listening = block(publishedMain(locale, "products/social-listening"), "product-features-listening", "</section>");
      const products = publishedMain(locale, "products");

      // 30 Nov 2026 (Willy): feature lists keep only the form rows whose screens were captured (ALLOW-LIST.md,
      // AI product pack). This supersedes the t1113 Pro-plan, client-report and CRM CSV/AI Ops items.
      expect(geo).not.toMatch(/Pro plans|Pro 方案|client reports|客戶報告|客户报告|magic link|Sign in with Google/);
      expect(geo).toMatch(/does not track AI mentions or guarantee citations|掃描量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。|扫描衡量的是就绪程度/);
      expect(geo).not.toMatch(/Share-of-Voice|history over time|一段時間內的歷史|一段时间内的历史/);
      expect(geo).not.toMatch(/\$|HK\$|USD|trial/);
      expect(crm).not.toMatch(/CSV|AI Ops|Revenue Desk/);
      expect(crm.match(/AI Review/g)?.length).toBe(1);
      // The Content Calendar and Ad Copilot feature lists were never published: the public render pass removed
      // them from the products hub (OVERVIEW_FEATURES, steers 11–13), and they retired with the catalog
      // bodies (their draft text is in git history, content/v52/catalog.json before R9 retirement).
      expect(products).not.toContain("product-features-calendar");
      expect(products).not.toContain("product-features-ads");
      expect(products).not.toMatch(/keyword-plan template|Keyword plan 模板|account overview alerts/);
      expect(studio).not.toMatch(/canvas|畫布|画布|MP4|animation|動畫|动画|music|音樂|音乐/i);
      expect(studio).not.toMatch(/not claimed|不聲稱|不声称|successfully generated|export succeeded|已成功生成|已成功匯出|已成功导出/);
      expect(listening).not.toMatch(/WhatsApp|whatsapp|私人群|private group|私人訊息|私人消息/i);
    });
  }

  it("keeps the AI Ops member portal and operational report features", () => {
    for (const locale of locales) {
      const ops = block(publishedMain(locale, "products/property-tools"), "product-features-ops", "</section>");
      expect(ops).toContain({ en: "A member entry point and member tools.", "zh-hant": "會員入口及會員工具。", "zh-hans": "会员入口及会员工具。" }[locale]);
      expect(ops).toMatch(/Operational reports|營運報告|运营报告/);
    }
  });

  it("keeps the locked hero and removes the superseded GEO scoring detail", () => {
    // R2.4 GEO-03 n=9 removes the scoring allocation from the GEO page.
    expect(publishedMain("en", "products/geo")).not.toContain("Core 45 points");
    expect(publishedMain("en", "home")).toContain("AI prepares the work, your people decide.");
  });

  // HELD: new-client availability, PDPO and location notes require decisions (Willy decision pending)
  it.skip("keeps the new-client and other held notes", () => {
    expect(publishedMain("en", "products/property-tools")).toContain("待確認：new-client availability");
    expect(publishedMain("en", "products/crm-ops")).toContain("待確認：PDPO wording, legal check");
    expect(publishedMain("en", "about")).toContain("待確認：地點公開描述；法律地位待確認");
  });

  it("does not render status badges, hold chips or sample sections", () => {
    const pages = ["products", "products/geo", "products/crm-ops", "products/property-tools", "products/ai-website", "products/aip", "about", "home", "solutions"] as const;
    for (const locale of locales) {
      for (const id of pages) {
        const html = publishedMain(locale, id);
        expect(html, `${locale} ${id}`).not.toMatch(/class="tag tag-(?:live|soon|concept)"/);
        expect(html, `${locale} ${id}`).not.toMatch(/class="tbc"/);
        expect(html, `${locale} ${id}`).not.toMatch(/<h2>[^<]*(?:Sample|示例 Sample|示意方案)/);
        expect(html, `${locale} ${id}`).not.toMatch(/Illustrative solution · Proposed work|示意方案 · 擬議工作|示意方案 · 拟议工作/);
      }
      const chrome = presentPublicHtml(publishedChrome(locale).header, locale);
      expect(chrome).not.toMatch(/class="tag tag-/);
      expect(chrome).not.toContain("connects the products through MCP");
      expect(chrome).not.toContain("連接各產品");
      expect(chrome).not.toContain("连接各产品");
    }
  });
});
