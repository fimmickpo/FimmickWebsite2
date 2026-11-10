import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { v52Chrome, v52Doc, v52Route } from "@/lib/v52/catalog";
import { applyLocaleNav, localeSwitchHref, localeSwitchNav } from "@/lib/v52/locale-switch";
import { encodePathSegment, localePath, pathnameFromRoute } from "@/lib/v52/server-pathname";

const locked = {
  enSl: "A social listening platform we run for you. Public-source scope is assessed per project, subject to permissions, platform rules and confirmed connections.",
  enAds: "A copilot for paid-advertising workflows. Your team reviews recommendations and drafts; the tool does not automatically create, change or publish ads.",
  hantSl: "由我們替您運作的社交聆聽平台。公開來源範圍按項目評估，並以許可、平台規則及已確認接駁為前提。",
  hantAds: "協助付費廣告工作流程的 copilot。您的團隊審閱建議與草稿；工具不會自動建立、更改或發布廣告。",
};

const hansOnly = {
  ads: "面向付费广告工作流程的助手。建议与草稿由您的团队审核；工具不会自动创建、修改或发布广告。",
  sl: "由 FIMMICK 运营的社交聆听平台。公开来源的范围需逐个项目评估，并取决于相关许可、平台规则和已确认的接入情况。",
};

describe("t839s3994 public fields", () => {
  it("keeps the four approved Home sentences byte-exact and puts 2E and 8B on Simplified only", () => {
    const en = v52Doc("en", "home").main;
    const hant = v52Doc("zh-hant", "home").main;
    const hans = v52Doc("zh-hans", "home").main;
    expect(en).toContain(locked.enSl);
    expect(en).toContain(locked.enAds);
    expect(hant).toContain(locked.hantSl);
    expect(hant).toContain(locked.hantAds);
    expect(hans).not.toContain(locked.enAds);
    expect(hans).not.toContain(locked.hantAds);
    expect(hans).toContain(hansOnly.ads);
    expect(hans).toContain(hansOnly.sl);
    expect(en).not.toContain(hansOnly.ads);
    expect(hant).not.toContain(hansOnly.sl);
  });

  it("places the selected bodies and keeps Property tools separate from execution claims", () => {
    expect(v52Doc("en", "products").main).toContain("Review advertising analysis, account snapshots and Google Ads weekly reports in one workspace.");
    expect(v52Doc("en", "products").main).toContain("A content workspace with day, week and month views");
    expect(v52Doc("zh-hans", "products").main).toContain("用日、周、月视图、草稿看板及素材筛选");
    const ads = v52Doc("en", "products").main;
    const anchor = ads.slice(ads.indexOf('id="ai-ad-copilot"'), ads.indexOf("</article>", ads.indexOf('id="ai-ad-copilot"')));
    expect(anchor).toContain("Review advertising analysis, account snapshots and Google Ads weekly reports in one workspace.");
    expect(anchor).toContain("Explore analysis conversations, planning templates and account overview alerts.");
    expect(ads.match(/Review advertising analysis, account snapshots/g)).toHaveLength(1);
    expect(v52Doc("en", "products/aip").main).toContain("AI Content Studio is available.");
    expect(v52Doc("zh-hans", "products/aip").main).toContain("AI Content Studio 已推出。");
    expect(v52Doc("en", "products/crm-ops").main).toContain("messages, quotes and other sensitive actions need human confirmation");
    expect(v52Doc("zh-hant", "products/crm-ops").main).toContain("同意與聯絡範圍");
    expect(v52Doc("en", "products/crm-ops").main).not.toContain("What is live today");
    const ops = v52Doc("en", "products/property-tools").main;
    expect(v52Route("products/property-tools")).toBe("/products/property-tools");
    expect(ops).toContain("the scope and delivery of property-related tools are agreed separately");
    expect(ops).toContain(">Property tools<");
    expect(ops).toContain("Property tools within AI Ops — monitor work, review decisions.");
    expect(ops).not.toContain("From listing to poster, ready for your review.");
    expect(v52Doc("zh-hant", "products/property-tools").main).toContain("AI Ops 營運範圍內的 Property tools——監察工作，審閱決定。");
    expect(v52Doc("zh-hans", "products/property-tools").main).toContain("AI Ops 运营范围内的 Property tools——跟进工作，审核决策。");
    expect(ops).not.toContain("Headshot");
    expect(v52Doc("zh-hans", "products/property-tools").main).toContain("地产相关工具的范围与交付需另行商定");
    expect(v52Doc("en", "products/geo").main).toContain("opens your browser’s print preview");
    expect(v52Doc("zh-hans", "scan").main).toContain("另存为 PDF");
    expect(v52Doc("en", "contact").main).toContain("An email enquiry does not confirm a meeting.");
    expect(v52Doc("zh-hant", "contact").main).toContain("電郵查詢不代表會面已獲確認。");
  });

  it("marks the seven products Available and leaves Buyer, Creator, SME and seminars unchanged", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const home = v52Doc(locale, "home").main;
      const word = locale === "en" ? ">Available<" : ">已推出<";
      expect(home, locale).toContain(word);
      expect(home, locale).toContain(">Concept<");
    }
    const products = v52Doc("en", "products").main;
    expect(v52Doc("en", "home").main).toContain('>ADS</span><span class="tagwrap"><span class="tag tag-live">Available</span>');
    expect(v52Doc("zh-hans", "home").main).toContain('>CAL</span><span class="tagwrap"><span class="tag tag-live">已推出</span>');
    expect(v52Doc("en", "home").main).toContain('>BUY</span><span class="tagwrap"><span class="tag tag-concept">Concept</span>');
    expect(v52Doc("en", "home").main).toContain('>WEB</span><span class="tagwrap"><span class="tag tag-live">Live</span>');
    expect(products).toContain("AI Buyer OS");
    expect(products).toContain("AI Creator Studio");
    expect(products).not.toContain("Join waitlist");
    const seminars = v52Doc("en", "seminars").main + v52Doc("zh-hant", "seminars").main + v52Doc("zh-hans", "seminars").main;
    expect(seminars).toContain(">Coming soon<");
    expect(seminars).toContain("即將公布");
    expect(v52Chrome("en").header).not.toContain("Live public name");
  });

  it("gives the 34 Simplified fragments a real destination", () => {
    const products = v52Doc("zh-hans", "products").main;
    for (const id of ["ai-ad-copilot", "ai-buyer-os", "ai-content-calendar", "ai-creator-studio", "ai-sme-solution"]) {
      expect(products, id).toContain(`id="${id}"`);
    }
    expect(v52Doc("zh-hans", "products/aip").main).toContain('id="creativemax"');
    expect(v52Doc("zh-hans", "about").main).toContain('id="group"');
    const services = v52Doc("zh-hans", "services").main;
    for (const id of ["digital-marketing", "social-listening", "ai-training-and-enablement", "whatsapp-automation"]) {
      expect(services, id).toContain(`id="${id}"`);
    }
    const solutions = v52Doc("zh-hans", "solutions").main;
    for (const id of ["scenario-retail", "scenario-sme", "scenario-education", "scenario-performance"]) {
      expect(solutions, id).toContain(`id="${id}"`);
    }
    expect(v52Doc("zh-hans", "products").main).not.toContain("Meta title");
    expect(v52Doc("zh-hans", "about").main).not.toContain("H1：");
    expect(v52Doc("zh-hans", "about").main).toContain("因此，我们为 AI 时代开发 AI 方案。");
    expect(v52Doc("zh-hans", "about").main).not.toContain("When business moved online");
    const ads = v52Doc("zh-hans", "products").main;
    const adsCard = ads.slice(ads.indexOf('id="ai-ad-copilot"'), ads.indexOf("</article>", ads.indexOf('id="ai-ad-copilot"')));
    expect(adsCard).toContain("在同一工作区查看广告分析");
    expect(v52Doc("zh-hans", "services").main).toContain("协助推出及展示您 AI 工作流程的专项服务。");
    expect(v52Doc("zh-hans", "services").main).not.toContain("Specialists for a defined job");
  });

  it("drops internal ledger notes outside locked heroes and keeps the solutions services hint", () => {
    expect(v52Doc("en", "services/digitalmarketing").main).not.toContain("t806s3866");
    expect(v52Doc("zh-hant", "services/digitalmarketing").main).not.toContain("t806s3866");
    expect(v52Doc("zh-hans", "services/digitalmarketing").main).not.toContain("t806s3866");
    // t850s4042 removes the services-index t806 annotation and writes no replacement.
    expect(v52Doc("en", "services").main).not.toContain("t806s3866");
    expect(v52Doc("zh-hant", "services").main).not.toContain("t806s3866");
    expect(v52Doc("zh-hans", "services").main).not.toContain("t806s3866");
    expect(v52Doc("en", "services").main).toContain("Specialists for a defined job.");
    expect(v52Doc("zh-hant", "services").main).toContain("待確認：繁中標題及組別譯名未經官方核實");
    expect(v52Doc("zh-hans", "services").main).toContain("协助推出及展示您 AI 工作流程的专项服务。");
    const solutions = v52Doc("zh-hans", "solutions").main;
    expect(solutions).toContain('<a href="/zh-hans/services">需要专项支持？请参阅我们的服务。</a>');
    expect(solutions).toContain('href="mailto:business@fimmick.com">预约 20 分钟咨询</a>');
    expect(v52Doc("en", "home").main).toContain(locked.enSl);
    expect(v52Doc("zh-hant", "home").main).toContain(locked.hantAds);
    expect(v52Doc("en", "privacy").main).toContain("Depending on your jurisdiction");
    expect(v52Doc("en", "products").main).toContain("待確認：產品範圍尚未核實");
    expect(v52Doc("en", "products/property-tools").main).toContain("Property tools within AI Ops — monitor work, review decisions.");
    expect(v52Doc("en", "products/property-tools").main).toContain("待確認：new-client availability");
  });

  it("fills a route template without a client pathname and encodes each segment once", () => {
    expect(pathnameFromRoute("/[locale]", { locale: "en" })).toBe("/en");
    expect(pathnameFromRoute("/[locale]/contact", { locale: "zh-hant" })).toBe("/zh-hant/contact");
    expect(pathnameFromRoute("/[locale]/products/[slug]", { locale: "en", slug: "geo" })).toBe("/en/products/geo");
    expect(pathnameFromRoute("/[locale]/knowledge-hub/category/[category]", { locale: "en", category: "Career Tips" })).toBe("/en/knowledge-hub/category/Career%20Tips");
    expect(pathnameFromRoute("/[locale]/[...rest]", { locale: "zh-hans", rest: ["a", "b"] })).toBe("/zh-hans/a/b");
    const learning = "/en/knowledge-hub/category/Learning%20%26%20Culture";
    expect(pathnameFromRoute("/[locale]/knowledge-hub/category/[category]", { locale: "en", category: "Learning & Culture" })).toBe(learning);
    expect(pathnameFromRoute("/[locale]/knowledge-hub/category/[category]", { locale: "en", category: "Learning%20%26%20Culture" })).toBe(learning);
    expect(localePath("en", "knowledge-hub", "category", "Learning & Culture")).toBe(learning);
    expect(encodePathSegment("Learning%20%26%20Culture")).toBe("Learning%20%26%20Culture");
    expect(learning).not.toContain("%2520");
    expect(learning).not.toContain("%2526");
    const nav = localeSwitchNav("lang", learning);
    expect(nav).toContain('href="/en/knowledge-hub/category/Learning%20%26%20Culture"');
    expect(nav).toContain('href="/zh-hans/knowledge-hub/category/Learning%20%26%20Culture"');
    expect(nav).not.toContain("%2520");
    expect(nav).not.toContain("%2526");
    expect(nav).not.toContain("Learning & Culture");
  });

  it("does not import Next private render stores", () => {
    const roots = ["app", "components", "lib"];
    const files = roots.flatMap((root) => {
      const found: string[] = [];
      const walk = (dir: string) => {
        for (const name of fs.readdirSync(dir)) {
          const full = path.join(dir, name);
          if (fs.statSync(full).isDirectory()) walk(full);
          else if (/\.(tsx?|mjs)$/.test(name)) found.push(full);
        }
      };
      walk(root);
      return found;
    });
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      expect(text, file).not.toContain("next/dist/");
      expect(text, file).not.toContain("workAsyncStorage");
      expect(text, file).not.toContain("workUnitAsyncStorage");
      expect(text, file).not.toContain("page params were not published");
    }
  });

  it("builds a real three-locale switch for the current path", () => {
    expect(localeSwitchHref("/zh-hans/products/property-tools", "en")).toBe("/en/products/property-tools");
    expect(localeSwitchHref("/en", "zh-hans")).toBe("/zh-hans");
    const nav = localeSwitchNav("lang", "/zh-hant/contact");
    expect(nav).toContain('href="/en/contact"');
    expect(nav).toContain('href="/zh-hans/contact"');
    expect(nav).toContain('lang="zh-Hans"');
    expect(nav).toContain('aria-current="true"');
    expect(nav.match(/aria-current/g)).toHaveLength(1);
  });

  it("replaces the shared chrome placeholders with three same-page links", () => {
    const placeholder = `<nav class="lang" aria-label="Language"><a href="/en" lang="en" aria-current="true">EN</a><a href="/en" lang="zh-Hant" aria-current="false">繁</a></nav><nav class="mm-lang" aria-label="Language"><a href="/en" lang="en" aria-current="true">EN</a><a href="/en" lang="zh-Hant" aria-current="false">繁</a></nav>`;
    const html = applyLocaleNav(placeholder, "/zh-hans/products/geo");
    for (const cls of ["lang", "mm-lang"]) {
      const nav = html.slice(html.indexOf(`<nav class="${cls}"`), html.indexOf("</nav>", html.indexOf(`<nav class="${cls}"`)) + 6);
      expect(nav, cls).toContain('href="/en/products/geo"');
      expect(nav, cls).toContain('href="/zh-hant/products/geo"');
      expect(nav, cls).toContain('href="/zh-hans/products/geo"');
      expect(nav, cls).toContain('lang="zh-Hans"');
      expect(nav, cls).not.toContain('href="/zh-hans"');
    }
  });
});
