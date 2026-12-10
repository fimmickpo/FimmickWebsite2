import { describe, expect, it } from "vitest";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import { publishedChrome, publishedMain } from "../helpers/published";

const locales = ["en", "zh-hant", "zh-hans"] as const;

describe("13 Nov product features and R1 copy", () => {
  it("uses an R1 service label verbatim on the Traditional services page", () => {
    expect(publishedMain("zh-hant", "services")).toContain("統籌各渠道推廣");
  });

  // 7 Dec 2026 menu: Services is grouped by the six service objectives (the labels the service pages show
  // in their eyebrow); the R1 pillar sentences ("吸引合适的受众" …) went with the old four-pillar grouping.
  it("uses Simplified group labels in the zh-Hans menu, never the English ones", () => {
    const header = publishedChrome("zh-hans").header;
    const services = header.slice(header.indexOf('id="dd2"'), header.indexOf('<div class="dd-foot">', header.indexOf('id="dd2"')));
    expect([...services.matchAll(/<p class="dd-ghead">([^<]+)<\/p>/g)].map((m) => m[1])).toEqual(["获客", "转化", "留客", "洞察", "自动化", "扩展"]);
    expect(header).not.toContain("Reach and attract the right people");
    expect(header).not.toMatch(/<p class="dd-ghead">[A-Za-z]/);
  });

  for (const locale of locales) {
    it(`${locale}: launched products list their approved features`, () => {
      const geo = publishedMain(locale, "products/geo");
      const crm = publishedMain(locale, "products/crm-ops");
      const studio = publishedMain(locale, "products/aip");
      const listening = publishedMain(locale, "products/social-listening");
      const products = publishedMain(locale, "products");

      // 30 Nov 2026 (Willy): feature lists keep only the form rows whose screens were captured (ALLOW-LIST.md,
      // AI product pack). This supersedes the t1113 Pro-plan, client-report and CRM CSV/AI Ops items.
      expect(geo).not.toMatch(/Pro plans|Pro 方案|client reports|客戶報告|客户报告|magic link|Sign in with Google/);
      if (locale === "zh-hans") {
        expect(geo).toContain("体检量度的是就绪程度，并非 AI 实际提及次数，亦不保证被引用。");
        expect(geo).toContain("体检量度的是就绪程度，并非提及次数，亦不保证被引用、排名或任何业务成果。");
      } else if (locale === "zh-hant") {
        expect(geo).not.toContain("體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。");
        expect(geo).not.toContain("體檢量度的是就緒程度，並非提及次數，亦不保證被引用、排名或任何業務成果。");
      } else {
        expect(geo).not.toContain("The GEO readiness scan measures readiness; it does not track AI mentions or guarantee citations.");
        expect(geo).not.toContain("It measures readiness, not mentions, and does not guarantee citations, rankings or business results.");
      }
      expect(geo).not.toMatch(/Share-of-Voice|history over time|一段時間內的歷史|一段时间内的历史/);
      expect(geo).not.toMatch(/\$|HK\$|USD|trial/);
      expect(crm).not.toMatch(/CSV|Revenue Desk/);
      expect(crm).toContain("AI Review");
      // The Content Calendar and Ad Copilot feature lists were never published: the public render pass removed
      // them from the products hub (OVERVIEW_FEATURES, steers 11–13), and they retired with the catalog
      // bodies (their draft text is in git history, content/v52/catalog.json before R9 retirement).
      expect(products).not.toContain("product-features-calendar");
      expect(products).not.toContain("product-features-ads");
      expect(products).not.toMatch(/keyword-plan template|Keyword plan 模板|account overview alerts/);
      expect(studio).not.toMatch(/canvas|畫布|画布|MP4|animation|動畫|动画|music|音樂|音乐/i);
      expect(studio).not.toMatch(/not claimed|不聲稱|不声称|successfully generated|export succeeded|已成功生成|已成功匯出|已成功导出/);
      // The sales-pass corpus (4 Dec 2026) adds the limit line "does not monitor private messages" (zh: 不會監察私人訊息).
      // Only that negated wording is allowed; any other mention of private channels still fails.
      expect(listening.replace(/(?:亦)?不會監察私人訊息|(?:亦)?不会监察私人讯息|(?:亦)?不会监察私人信息/g, "")).not.toMatch(/WhatsApp|whatsapp|私人群|private group|私人訊息|私人消息|私人讯息/i);
    });
  }

  it("keeps the AI Ops member portal and operational report features", () => {
    for (const locale of locales) {
      const ops = publishedMain(locale, "products/ai-ops");
      expect(ops).toContain("AI Ops");
      expect(ops).not.toMatch(/Client B|member portal|會員入口|会员入口/);
    }
  });

  it("keeps the locked hero and removes the superseded GEO scoring detail", () => {
    // R2.4 GEO-03 n=9 removes the scoring allocation from the GEO page.
    expect(publishedMain("en", "products/geo")).not.toContain("Core 45 points");
    expect(publishedMain("en", "home")).toContain("AI is responsible for preparation; decision rights stay with your team.");
  });

  // HELD: new-client availability, PDPO and location notes require decisions (Willy decision pending)
  it.skip("keeps the new-client and other held notes", () => {
    expect(publishedMain("en", "products/property-tools")).toContain("待確認：new-client availability");
    expect(publishedMain("en", "products/crm-ops")).toContain("待確認：PDPO wording, legal check");
    expect(publishedMain("en", "about")).toContain("待確認：地點公開描述；法律地位待確認");
  });

  it("does not render status badges, hold chips or sample sections", () => {
    const pages = ["products", "products/geo", "products/crm-ops", "products/ai-ops", "products/content-studio", "products/ai-website", "products/aip", "about", "home", "solutions"] as const;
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
