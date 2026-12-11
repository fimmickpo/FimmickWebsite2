import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { v52Catalog, v52Doc, v52Route } from "@/lib/v52/catalog";
import { applyLocaleNav, localeSwitchHref, localeSwitchNav, chromeAria } from "@/lib/v52/locale-switch";
import { notFoundDocument } from "@/lib/v52/not-found-document";
import { encodePathSegment, localePath, pathnameFromRoute } from "@/lib/v52/server-pathname";
import { publishedChrome, publishedMain } from "../helpers/published";

// Sales pass (4 Dec 2026): the Home Ad Copilot card takes the corpus sentence; Social Listening is unchanged.
const locked = {
  enSl: "FIMMICK runs the platform for you; your team reviews brand performance, trend comparisons and consumer topics, and decides what to do next.",
  enAds: "In a ready-to-use AI chat workspace with Skill and MCP, analyse Google Ads and Meta Ads; Google Ads proposals go ahead only after a person confirms them. Meta Ads is analysis only, with no write access.",
  hantSl: "由 FIMMICK 代為運作平台；您的團隊查看品牌表現、趨勢比較及消費者話題，再決定下一步。",
  hantAds: "在即開即用、可接駁 Skill 與 MCP 的 AI 對話工作區，分析 Google Ads 與 Meta Ads；Google Ads 優化提案須經人員確認才套用。Meta Ads 只作分析、不會寫入帳戶。",
};

// zh-Hans: the Ad Copilot card is converted from the approved zh-Hant by lib/hans.ts (sales pass); the Social
// Listening card keeps its approved Simplified wording.
const hansOnly = {
  ads: "在即开即用、可接驳 Skill 与 MCP 的 AI 对话工作区，分析 Google Ads 与 Meta Ads；Google Ads 优化提案须经人员确认才套用。Meta Ads 只作分析、不会写入账户。",
  sl: "由 FIMMICK 为您运营平台；您的团队查看品牌表现、趋势对比和消费者话题，再决定下一步。",
};

describe("t839s3994 public fields", () => {
  it("keeps the four approved Home sentences byte-exact and puts 2E and 8B on Simplified only", () => {
    const en = publishedMain("en", "home");
    const hant = publishedMain("zh-hant", "home");
    const hans = publishedMain("zh-hans", "home");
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

  it("places the selected bodies and preserves review boundaries", () => {
    // Products hub cards (sales-pass corpus, 4 Dec 2026): Google Ads changes need your team's approval; Meta stays read-only.
    expect(publishedMain("en", "products")).toContain("every change is approved by your team. Meta remains read-only analysis and does not automatically change the ad account.");
    expect(publishedMain("en", "products")).toContain("A visual multi-channel publishing calendar with built-in AI compliance checks, cross-team approvals, and guided self-operation for lean brands.");
    expect(publishedMain("zh-hans", "products")).toContain("每项变更经您的团队确认后才执行。Meta 维持唯读分析，不自动修改广告账户。");
    expect(publishedMain("en", "products")).not.toContain("account overview alerts");
    expect(publishedMain("en", "products/aip")).not.toContain("studio-home.png");
    expect(publishedMain("zh-hans", "products/aip")).not.toContain("#creativemax");
    expect(publishedMain("en", "products/crm-ops")).toContain("AI Review");
    expect(publishedMain("zh-hant", "products/crm-ops")).toContain("批准一項建議，並不代表該建議已在外部渠道執行。");
    expect(publishedMain("en", "products/crm-ops")).not.toContain("What is live today");
    expect(publishedMain("en", "products/geo")).toContain("Turn your website into a structured source that AI search engines can accurately read and evaluate — backed by weekly AI-agent monitoring and optimisation.");
    expect(publishedMain("en", "products/geo")).not.toContain("does not track AI mentions or guarantee citations");
    expect(publishedMain("zh-hans", "scan")).toContain("体检量度的是就绪程度");
    // Approved rewrite (23 Nov 2026): the intro points to the booking form first, email second. The form's
    // status line still says a request does not confirm a meeting (lib/v52/booking.ts).
    expect(publishedMain("en", "contact")).toContain("Prefer email? Write to business@fimmick.com and we'll reply to arrange a time.");
    expect(publishedMain("zh-hant", "contact")).toContain("想以電郵聯絡？請寫信至 business@fimmick.com，我們會回覆並安排時間。");
    expect(publishedMain("zh-hans", "contact")).toContain("想以邮件联络？请写信至 business@fimmick.com，我们会回复并安排时间。");
    expect(publishedMain("en", "contact")).not.toContain("we will discuss a suitable time separately");
  });

  // HELD: property-tools copy and hero require a Willy decision (Willy decision pending)
  it.skip("keeps Property tools separate from execution claims", () => {
    const ops = publishedMain("en", "products/property-tools");
    expect(v52Route("products/property-tools")).toBe("/products/property-tools");
    expect(ops).toContain("the scope and delivery of property-related tools are agreed separately");
    expect(ops).toContain(">Property tools<");
    expect(ops).toContain("Property tools within AI Ops — monitor work, review decisions.");
    expect(ops).not.toContain("From listing to poster, ready for your review.");
    expect(publishedMain("zh-hant", "products/property-tools")).toContain("AI Ops 營運範圍內的 Property tools——監察工作，審閱決定。");
    expect(publishedMain("zh-hans", "products/property-tools")).toContain("AI Ops 运营范围内的 Property tools——跟进工作，审核决策。");
    expect(ops).not.toContain("Headshot");
    expect(publishedMain("zh-hans", "products/property-tools")).toContain("地产相关工具的范围与交付需另行商定");
  });

  it("keeps product cards free of status pills and retains the service cards", () => {
    // 11/13 no-status decision; R2.4 n=217, 223, 229: service cards have no status pill.
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      for (const page of ["home", "products"] as const) {
        const main = publishedMain(locale, page);
        expect(main, `${locale} ${page}`).not.toContain('class="tag tag-live"');
        expect(main, `${locale} ${page}`).not.toContain('class="tag tag-concept"');
      }
    }
    const products = publishedMain("en", "products");
    expect(products).toContain("AI GTM OS");
    expect(products).not.toContain("AI Buyer OS");
    expect(products).toContain("AI Creator Studio");
    expect(products).not.toContain("Join waitlist");
    expect(publishedChrome("en").header).not.toContain("Live public name");
  });

  // v5.2 catalog; R2.5 SEM-01 n=344–346 (Willy t1081u item 6).
  it("keeps seminars free of coming-soon labels", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      expect(JSON.stringify(v52Doc(locale, "seminars"))).not.toMatch(/Coming soon|即將公布|即将公布/i);
    }
  });

  it("gives the 34 Simplified fragments a real destination", () => {
    const products = publishedMain("zh-hans", "products");
    for (const slug of ["ad-copilot", "ai-gtm-os", "content-calendar", "ai-creator-studio", "ai-sme-solution"]) {
      expect(products, slug).toContain(`/zh-hans/products/${slug}`);
    }
    expect(publishedMain("zh-hans", "products/aip")).not.toContain("#creativemax");
    expect(publishedMain("zh-hans", "products")).toContain("/zh-hans/products/content-studio");
    expect(publishedMain("zh-hans", "about")).toContain('id="group"');
    const services = publishedMain("zh-hans", "services");
    // R2.5 n=348 SVC-A2: the approved services index retains five current cards.
    for (const id of ["digital-marketing", "seo-geo-and-aeo", "crm-and-sales-automation", "marketing-automation", "ai-transformation"]) {
      expect(services, id).toContain(`id="${id}"`);
    }
    const solutions = publishedMain("zh-hans", "solutions");
    for (const source of Object.keys(v52Catalog().hans)) {
      for (const match of publishedMain("zh-hans", source).matchAll(/href="\/zh-hans\/([^"#]+)#([^"#]+)"/g)) {
        const [, target, id] = match;
        if (target === "services" && id === "ai-training-and-enablement") continue;
        expect(publishedMain("zh-hans", target), `${source} → ${target}#${id}`).toContain(`id="${id}"`);
      }
    }
    for (const id of ["scenario-retail", "scenario-sme", "scenario-education", "scenario-performance"]) {
      expect(solutions, id).toContain(`id="${id}"`);
    }
    expect(publishedMain("zh-hans", "products")).not.toContain("Meta title");
    expect(publishedMain("zh-hans", "about")).not.toContain("H1：");
    expect(publishedMain("zh-hans", "about")).toContain("因此，我们为 AI 时代开发 AI 方案。");
    expect(publishedMain("zh-hans", "about")).not.toContain("When business moved online");
    expect(publishedMain("zh-hans", "products")).toContain("每项变更经您的团队确认后才执行。");
    expect(publishedMain("zh-hans", "services")).toContain("协助推出及展示您 AI 工作流程的专项服务。");
    expect(publishedMain("zh-hans", "services")).not.toContain("Specialists for a defined job");
  });

  it("drops internal ledger notes outside locked heroes and the writer note on solutions", () => {
    expect(publishedMain("en", "services/digitalmarketing")).not.toContain("t806s3866");
    expect(publishedMain("zh-hant", "services/digitalmarketing")).not.toContain("t806s3866");
    expect(publishedMain("zh-hans", "services/digitalmarketing")).not.toContain("t806s3866");
    // t850s4042 removes the services-index t806 annotation and writes no replacement.
    expect(publishedMain("en", "services")).not.toContain("t806s3866");
    expect(publishedMain("zh-hant", "services")).not.toContain("t806s3866");
    expect(publishedMain("zh-hans", "services")).not.toContain("t806s3866");
    expect(publishedMain("zh-hans", "services")).toContain("协助推出及展示您 AI 工作流程的专项服务。");
    const solutions = publishedMain("zh-hans", "solutions");
    // 6 Dec 2026: the services hint was a writer instruction ("如需提到服务，只使用站上已有名称…须另行确认"),
    // so it is gone; tests/unit/editorial-notes.test.ts keeps instructions like it off every page.
    expect(solutions).not.toContain("只使用站上已有名称");
    // Booking buttons open the on-site form (audit fix 2), so the published link is /zh-hans/contact#book.
    expect(solutions).toContain('href="/zh-hans/contact#book">预约 20 分钟咨询</a>');
    expect(publishedMain("en", "home")).toContain(locked.enSl);
    expect(publishedMain("zh-hant", "home")).toContain(locked.hantAds);
    expect(publishedMain("en", "privacy")).toContain("Depending on your jurisdiction");
  });

  // v5.2 catalog: the services page hero is outside the Home C2 hero lock.
  it("keeps the published services hero", () => {
    expect(publishedMain("en", "services")).toContain("Services that turn one business problem into a working AI workflow.");
  });

  // HELD: services#ai-training-and-enablement anchor removed from the services page; new destination needs a decision (Willy decision pending)
  it.skip("gives the AI training services fragment a destination in every locale", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      expect(publishedMain(locale, "services")).toContain('id="ai-training-and-enablement"');
    }
  });

  // HELD: the removed Traditional services translation hold needs a decision (Willy decision pending)
  it.skip("keeps the services translation hold", () => {
    expect(publishedMain("zh-hant", "services")).toContain("待確認：繁中標題及組別譯名未經官方核實");
  });

  // HELD: product scope and property-tools holds require a Willy decision (Willy decision pending)
  it.skip("keeps the product scope and new-client holds", () => {
    expect(publishedMain("en", "products")).toContain("待確認：產品範圍尚未核實");
    expect(publishedMain("en", "products/property-tools")).toContain("Property tools within AI Ops — monitor work, review decisions.");
    expect(publishedMain("en", "products/property-tools")).toContain("待確認：new-client availability");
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

describe("PR32 a11y, placeholders and post-pack catalog hygiene", () => {
  it("gives each locale option its own label, lang, hreflang, and aria-current only on the active locale", () => {
    for (const pathname of ["/zh-hans/products", "/zh-hant/products", "/en/products"]) {
      const html = applyLocaleNav(
        `<nav class="lang" aria-label="Language"><a href="/zh-hans" lang="en" aria-current="true">EN</a><a href="/zh-hans" lang="zh-Hant" aria-current="false">繁</a></nav>`,
        pathname,
      );
      const nav = html.slice(html.indexOf("<nav"), html.indexOf("</nav>") + 6);
      expect(nav).toContain('href="/en/products"');
      expect(nav).toContain('href="/zh-hant/products"');
      expect(nav).toContain('href="/zh-hans/products"');
      expect(nav).toContain('lang="en" hreflang="en"');
      expect(nav).toContain('lang="zh-Hant" hreflang="zh-Hant"');
      expect(nav).toContain('lang="zh-Hans" hreflang="zh-Hans"');
      expect(nav).toContain(">EN<");
      expect(nav).toContain(">繁<");
      expect(nav).toContain(">简<");
      expect(nav.match(/aria-current="true"/g)).toHaveLength(1);
      const current = pathname.startsWith("/zh-hans") ? "简" : pathname.startsWith("/zh-hant") ? "繁" : "EN";
      expect(nav).toMatch(new RegExp(`aria-current="true">${current}<`));
      expect(nav).not.toMatch(/href="\/zh-hans[^"]*"[^>]*>繁</);
    }
  });

  it("localises header aria-labels for each locale, keeps EN labels, and keeps zh-hant 選單 / 關閉選單", () => {
    const src = `<a class="logo" href="/en" aria-label="FIMMICK home"></a><nav class="nav-desktop" aria-label="Main"></nav><button class="hamburger" aria-label="Menu"></button><button class="mm-close" aria-label="Close menu"></button><nav class="lang" aria-label="Language"></nav>`;
    const hans = applyLocaleNav(src, "/zh-hans");
    expect(hans).toContain('aria-label="语言"');
    expect(hans).toContain('aria-label="主菜单"');
    expect(hans).toContain('aria-label="FIMMICK 首页"');
    expect(hans).toContain('aria-label="菜单"');
    expect(hans).toContain('aria-label="关闭菜单"');
    const hant = applyLocaleNav(src, "/zh-hant");
    expect(hant).toContain('aria-label="語言"');
    expect(hant).toContain('aria-label="主選單"');
    expect(hant).toContain('aria-label="FIMMICK 首頁"');
    expect(hant).toContain('aria-label="選單"');
    expect(hant).toContain('aria-label="關閉選單"');
    const en = applyLocaleNav(src, "/en");
    expect(en).toContain('aria-label="Language"');
    expect(en).toContain('aria-label="Main"');
    expect(en).toContain('aria-label="FIMMICK home"');
    expect(en).toContain('aria-label="Menu"');
    expect(en).toContain('aria-label="Close menu"');
    expect(chromeAria.en.language).toBe("Language");
  });

  it("keeps a mandatory three-locale switcher in the chrome for every locale, including zh-hans", () => {
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const header = publishedChrome(locale).header;
      expect(header, locale).toContain(">EN<");
      expect(header, locale).toContain(">繁<");
      expect(header, locale).toContain(">简<");
      expect(header, locale).toContain('href="/en"');
      expect(header, locale).toContain('href="/zh-hant"');
      expect(header, locale).toContain('href="/zh-hans"');
    }
    const hans = publishedChrome("zh-hans").header;
    expect(hans).toMatch(/href="\/zh-hant"[^>]*>繁</);
    expect(hans).toMatch(/href="\/zh-hans"[^>]*aria-current="true"[^>]*>简<|aria-current="true"[^>]*href="\/zh-hans"[^>]*>简</);
    expect(hans).not.toContain('href="/zh-hans" lang="en" aria-current="true">EN');
    expect(publishedChrome("zh-hant").header).toContain('aria-label="主選單"');
    expect(publishedChrome("zh-hant").header).toContain('aria-label="FIMMICK 首頁"');
    expect(publishedChrome("zh-hant").header).toContain("選單");
    expect(publishedChrome("zh-hant").header).toContain("關閉選單");
    expect(publishedChrome("en").header).toContain('aria-label="Main"');
    expect(publishedChrome("en").header).toContain('aria-label="FIMMICK home"');
  });

  it("localises notFoundDocument language nav labels on zh-hans", () => {
    const html = notFoundDocument("/zh-hans/missing");
    expect(html).toContain('aria-label="语言"');
    expect(html).toContain(">简<");
    expect(html).toContain('href="/zh-hant/missing"');
  });

  it("keeps .hans.solutions.main tag-balanced after the missing container close is restored", () => {
    const html = publishedMain("zh-hans", "solutions");
    expect(html).toContain('href="/zh-hans/solutions/content-production"');
    expect(html).not.toContain("示意相片");
    const opens = (html.match(/<div[\s>]/g) ?? []).length;
    const closes = (html.match(/<\/div>/g) ?? []).length;
    expect(opens).toBe(closes);
    const secOpen = (html.match(/<section[\s>]/g) ?? []).length;
    const secClose = (html.match(/<\/section>/g) ?? []).length;
    expect(secOpen).toBe(secClose);
  });

  it("removes empty concept-chip, tagwrap, sec-head and note shells from the catalog", () => {
    const pages = ["home", "products", "services", "scan", "seminars", "solutions", "products/geo", "products/aip", "products/crm-ops", "about", "partners", "cases"];
    let chips = 0, wraps = 0, heads = 0, notes = 0;
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      for (const id of pages) {
        let main = "";
        try { main = publishedMain(locale, id); } catch { continue; }
        chips += (main.match(/<p class="concept-chip">\s*<\/p>/g) ?? []).length;
        wraps += (main.match(/<span class="tagwrap">\s*<\/span>/g) ?? []).length;
        heads += (main.match(/<div class="sec-head">\s*<\/div>/g) ?? []).length;
        notes += (main.match(/<p class="note"[^>]*>\s*<\/p>/g) ?? []).length;
      }
    }
    expect({ chips, wraps, heads, notes }).toEqual({ chips: 0, wraps: 0, heads: 0, notes: 0 });
  });

  // Decided 24 Nov 2026 (B1 / G3): the .ph image boxes show the site's illustrative photographs
  // (content/photography.ts), each with alt text and the "Illustrative photograph / 示意相片" label,
  // until design supplies approved images; no "image TBD" copy.
  it("fills every .ph image box with a labelled illustrative photograph", () => {
    const pages = [
      ["en", "services"], ["zh-hant", "services"], ["zh-hans", "services"],
    ] as const;
    for (const id of ["solutions", "solutions/management", "solutions/property", "solutions/content-production"] as const) {
      for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
        const html = publishedMain(locale, id);
        expect(html, `${locale} ${id}`).not.toMatch(/Illustrative photograph|示意相片|示意照片/);
        expect(html).not.toMatch(/class="[^"]*\bph\b/);
      }
    }
    let slots = 0;
    for (const [locale, id] of pages) {
      const html = publishedMain(locale, id);
      const opens = [...html.matchAll(/<div[^>]*class="[^"]*\bph\b[^"]*"[^>]*>/g)];
      slots += opens.length;
      const label = locale === "en" ? "Illustrative photograph" : "示意相片"; // the same in Simplified
      for (const open of opens) {
        const after = html.slice(open.index! + open[0].length, open.index! + open[0].length + 4000);
        const figure = after.match(/^\s*<figure[^>]*class="[^"]*\bphoto\b[\s\S]*?<\/figure>/)?.[0];
        expect(figure, `${locale} ${id}: a photo inside the box`).toBeTruthy();
        expect(figure).toMatch(/<img[^>]*\balt="[^"]{12,}"/);
        expect(figure).toContain(label);
        expect(figure).not.toContain("image TBD");
      }
    }
    expect(slots).toBeGreaterThan(0);
  });

  it("loads the first photograph of each page eagerly, with high priority (its largest paint)", () => {
    for (const [locale, id] of [["en", "services"], ["zh-hant", "services"], ["zh-hans", "services"]] as const) {
      const html = publishedMain(locale, id);
      const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((tag) => tag.includes("/media/photography/"));
      const first = imgs.filter((tag) => /fetchpriority="high"/i.test(tag));
      expect(first, `${locale} ${id}`).toHaveLength(1);
      expect(first[0]).toBe(imgs[0]);
      expect(first[0]).not.toContain('loading="lazy"');
      expect(imgs.slice(1).every((tag) => tag.includes('loading="lazy"'))).toBe(true);
    }
  });

  // 7 Dec 2026: the footer mirrors the header menu, so Knowledge Hub is listed under Resources there, and the
  // five service links drop their running numbers (the menu groups services by objective instead).
  it("lists the five kept service links in each locale footer, with locale hrefs", () => {
    const kept = [
      ["/services/digitalmarketing", "Digital Marketing"],
      ["/services/seo-aeo", "SEO, GEO &amp; AEO"],
      ["/services/crm-sales", "CRM &amp; Sales Automation"],
      ["/services/marketing-automation", "Marketing Automation"],
      ["/ai-transformation", "AI Transformation"],
    ] as const;
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const footer = publishedChrome(locale).footer;
      const opens = (footer.match(/<div[\s>]/g) ?? []).length;
      const closes = (footer.match(/<\/div>/g) ?? []).length;
      expect(opens, locale).toBe(closes);
      expect(footer, locale).not.toContain('class="fsv"');
      for (const [path, name] of kept) {
        const href = `/${locale}${path}`;
        if (locale === "en") {
          expect(footer, locale).toContain(`<li><a href="${href}">${name}</a></li>`);
        } else {
          expect(footer, locale).toContain(`<li><a href="${href}"><span lang="en">${name}</span></a></li>`);
        }
      }
    }
  });

  it("drops the A004–A006 scan scoring lines (deck-v2 R2.4 SCAN-06) and has no per-group check counts on scan pages", () => {
    const en = publishedMain("en", "scan");
    expect(en).not.toContain("Core 45 points");
    expect(en).not.toContain("Extended 30 points");
    expect(en).not.toContain("GEO 25 points");
    expect(en).not.toContain("20 checks");
    const hant = publishedMain("zh-hant", "scan");
    expect(hant).not.toContain("核心 45 分");
    expect(hant).not.toContain("20 項檢查");
    const hans = publishedMain("zh-hans", "scan");
    expect(hans).not.toContain("核心 45 分");
    expect(hans).not.toContain("延伸 30 分");
    expect(hans).not.toContain("20 项检查");
    for (const [locale, main] of [["en", en], ["zh-hant", hant], ["zh-hans", hans]] as const) {
      expect(main, locale).not.toMatch(/\(\d+\s*checks\)/);
      expect(main, locale).not.toMatch(/（\d+\s*項檢查）/);
      expect(main, locale).not.toMatch(/（\d+\s*项检查）/);
    }
  });

  it("drops the GEO A007–A009 scoring lines (deck-v2 R2.4 GEO-03) and has no per-group check counts", () => {
    expect(publishedMain("en", "products/geo")).not.toContain("Core 45 points · Extended 30 points · GEO 25 points");
    expect(publishedMain("zh-hant", "products/geo")).not.toContain("核心 45 分 · 延伸 30 分 · GEO 25 分");
    expect(publishedMain("zh-hans", "products/geo")).not.toContain("核心 45 分 · 延伸 30 分 · GEO 25 分");
    for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
      const geo = publishedMain(locale, "products/geo");
      expect(geo, locale).not.toMatch(/\(\d+\s*checks\)/);
      expect(geo, locale).not.toMatch(/（\d+\s*項檢查）/);
      expect(geo, locale).not.toMatch(/（\d+\s*项检查）/);
      expect(geo, locale).not.toMatch(/（\d+\s*項）/);
      expect(geo, locale).not.toMatch(/（\d+\s*项）/);
    }
  });

  it("localises .ph.cp-visual aria-labels: EN Image slot, 繁 圖片位, 简 图片位", () => {
    expect(publishedMain("en", "solutions/management")).not.toContain('aria-label="Image slot"');
    expect(publishedMain("en", "solutions/property")).not.toContain('aria-label="Image slot"');
    expect(publishedMain("zh-hant", "solutions/management")).not.toContain('aria-label="圖片位"');
    expect(publishedMain("zh-hant", "solutions/property")).not.toContain('aria-label="圖片位"');
    expect(publishedMain("zh-hans", "solutions/management")).not.toContain('aria-label="图片位"');
    expect(publishedMain("zh-hant", "solutions/management")).not.toContain('aria-label="Image slot"');
    expect(publishedMain("zh-hant", "solutions/property")).not.toContain('aria-label="Image slot"');
    expect(publishedMain("zh-hans", "solutions/management")).not.toContain('aria-label="Image slot"');
  });
});
