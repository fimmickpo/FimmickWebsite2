import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms.txt/route";
import { products } from "@/content/products";
import { knownLocalePaths, publicPages } from "@/lib/pages";
import { localeMoves, resolveMove } from "@/lib/redirects";
import { paths } from "@/lib/routes";
import { v52Catalog, v52Doc, v52Route } from "@/lib/v52/catalog";
import { publishedChrome, publishedMain } from "../helpers/published";

const locales = ["en", "zh-hant", "zh-hans"] as const;

/** Product display names, in the approved order (t981u). */
const ORDER = [
  "GEO / AI SEO",
  "AI Website / AI eCommerce Site",
  "AI Content Studio",
  "AI Content Calendar",
  "AI Ad Copilot",
  "AI Social Listening / Insight Discovery",
  "AI CRM",
  "AI Ops",
  "FIMMICK AI Platform",
  "AI GTM OS",
  "AI SME Solution",
  "AI Creator Studio",
];
// Sales pass (4 Dec 2026, corpus products.md): AI Creator Studio sits with the content products, and AI GTM OS
// and AI SME Solution join FIMMICK AI Platform under "Platform and growth".
const MENU_ORDER = [
  "GEO / AI SEO",
  "AI Website / AI eCommerce Site",
  "AI Content Studio",
  "AI Content Calendar",
  "AI Creator Studio",
  "AI Ad Copilot",
  "AI Social Listening / Insight Discovery",
  "AI CRM",
  "AI Ops",
  "FIMMICK AI Platform",
  "AI GTM OS",
  "AI SME Solution",
];
// 11/13 product-card decision: no status labels. 1 Dec 2026 (Willy, "reorganise the product" menu): groups in
// sentence case, "Sales and operations" and "Core platform", and the three workshop-led offers under their own
// heading (they used to sit headless under Platform). Order is unchanged.
// 4 Dec 2026 (sales-pass corpus): five groups; "Core platform" and "Start with a workshop" become "Platform and growth".
const GROUPS = {
  en: ["Get found", "Create content", "Ads and insight", "Sales and operations", "Platform and growth"],
  "zh-hant": ["被搜尋", "內容創作", "廣告及洞察", "銷售及營運", "平台與增長"],
  "zh-hans": ["被搜索", "内容创作", "广告及洞察", "销售及运营", "平台与增长"],
};
const plain = (text: string) => text.replace(/ /g, " ").replace(/<[^>]+>/g, "").replace(/\s*→\s*$/, "").trim();

describe("t979u product names, order and groups", () => {

  it("uses GEO / AI SEO on the GEO page, and no other AIMax name", () => {
    for (const locale of locales) {
      expect(publishedMain(locale, "products/geo")).not.toContain("GEOAIMax");
      expect(publishedMain(locale, "products/geo")).toContain("GEO / AI SEO");
    }
    const rest = structuredClone(v52Catalog());
    delete rest.pages["products/geo"];
    delete rest.hans["products/geo"];
    const others = Object.keys(rest.pages).flatMap((id) => (["en", "zh-hant"] as const).map((locale) => publishedMain(locale, id)).concat(rest.hans[id] ? [publishedMain("zh-hans", id)] : []));
    const text = JSON.stringify(rest) + others.join("");
    for (const banned of ["AIMax", "AISO", "aiso-kappa", "Request a demo"]) expect(text).not.toContain(banned);
    expect(text.toLowerCase()).not.toContain("calendly");
    expect(products.map((p) => p.name).join("\n")).not.toContain("AIMax");
    for (const locale of locales) expect(publishedChrome(locale).header + publishedMain(locale, "products")).not.toContain("AIMax");
  });

  for (const locale of locales) {
    it(`${locale}: Products menu is grouped and ordered, desktop and mobile`, () => {
      const header = publishedChrome(locale).header;
      const desktop = header.slice(header.indexOf('id="dd0"'), header.indexOf('<div class="dd-foot">'));
      expect([...desktop.matchAll(/class="dd-title" lang="en">([^<]+)</g)].map((m) => plain(m[1]))).toEqual(MENU_ORDER);
      expect([...desktop.matchAll(/<p class="dd-ghead">([^<]+)<\/p>/g)].map((m) => m[1])).toEqual(GROUPS[locale]);
      const mobile = header.slice(header.indexOf('id="mms0"'), header.indexOf("</ul>", header.indexOf('id="mms0"')));
      expect([...mobile.matchAll(/<li class="mm-note">([^<]+)<\/li>/g)].map((m) => m[1])).toEqual(GROUPS[locale]);
      const rows = [...mobile.matchAll(/<li><a href="[^"]+">([\s\S]*?)<\/a><\/li>/g)].map((m) => plain(m[1].split(/<span|<br/)[0]));
      expect(rows.slice(0, MENU_ORDER.length)).toEqual(MENU_ORDER);
      // 11/13 decision: no status pills in the menu.
      expect(desktop).not.toMatch(/class="tag (?:tag-live|tag-concept)"/);
      expect(header).not.toMatch(/whatsapp-aigc/i);
      expect((header.match(/class="nav-link"/g) || []).length).toBe(5);
    });

    it(`${locale}: /products overview uses the same groups and order`, () => {
      const main = publishedMain(locale, "products");
      // 2 Dec 2026 (approved content fixes, products redesign): the cards sit under the menu's own groups.
      const names = [...main.matchAll(/<article class="pcard"[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]));
      expect(names).toEqual(MENU_ORDER);
      const groups = [...main.matchAll(/<div class="prod-group"[^>]*><h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]));
      expect(groups).toEqual(GROUPS[locale]);
      for (const slug of ["geo", "content-studio", "ai-ops", "ai-gtm-os", "ai-sme-solution", "ai-creator-studio"]) {
        expect(main).toContain(`/${locale}/products/${slug}`);
      }
      expect(main).not.toMatch(/#ai-buyer-os|#ai-sme-solution|#ai-creator-studio|#creativemax|\/products\/property-tools/);
    });
  }

  for (const locale of locales) {
    it(`${locale}: every Products menu entry shows the status its /products card shows`, () => {
      const header = publishedChrome(locale).header;
      const desktop = header.slice(header.indexOf('id="dd0"'), header.indexOf('<div class="dd-foot">'));
      // 11/13 decision: neither cards nor menu display status pills.
      const menu = [...desktop.matchAll(/class="dd-title" lang="en">([^<]+)</g)].map((m) => plain(m[1]));
      const main = publishedMain(locale, "products");
      const cards = [...main.matchAll(/<article class="pcard"[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]));
      expect(menu).toEqual(MENU_ORDER);
      // deck-v2 WEB-CARD-NAME-products n=102–104.
      expect(cards).toEqual(MENU_ORDER);
      expect(desktop).not.toMatch(/class="tag (?:tag-live|tag-concept)"/);
      expect(main).not.toMatch(/class="tag (?:tag-live|tag-concept)"/);
      const mobile = header.slice(header.indexOf('id="mms0"'), header.indexOf("</ul>", header.indexOf('id="mms0"')));
      expect(mobile.match(/<li><a href="[^"]+\/products[^"]*">/g)?.length).toBe(13);
      expect(mobile).not.toMatch(/class="tag (?:tag-live|tag-concept)"/);
    });
  }

  it("keeps the AI Ad Copilot claim boundary", () => {
    const card = publishedMain("en", "products");
    // Sales-pass corpus (4 Dec 2026): Google Ads changes need your team's approval; Meta stays read-only.
    expect(card).toContain("every change is approved by your team. Meta remains read-only analysis and does not automatically change the ad account.");
    const page = publishedMain("en", "products/ad-copilot");
    // 2 Dec 2026 approved rewrite: the same boundary, in the page's "What stays with your team" list.
    // Sales-pass corpus wording of the same boundary (4 Dec 2026).
    expect(page).toContain("Meta Ads is analysis only: no proposals are written into the account, and no account changes are made.");
    expect(page).toContain("verification mode");
  });

  it("zh-Hans footer carries the tagline and brand line the zh-Hans home hero publishes", () => {
    const footer = publishedChrome("zh-hans").footer;
    expect(footer).toContain("<p>FIMMICK。为 AI 时代而设的 AI 方案。</p>");
    expect(footer).toContain('<p class="brandline">AI 负责准备，决定权在您的团队。</p>');
    expect(publishedMain("zh-hans", "home").replace(/<[^>]+>/g, "")).toContain("AI 负责准备，决定权在您的团队。");
  });
});

describe("t979u D13 routes", () => {
  it("serves the canonical product slugs and lists them in the sitemap", () => {
    expect(paths.product("website-cms")).toBe("/products/ai-website");
    expect(paths.product("customer-ops")).toBe("/products/crm-ops");
    expect(paths.product("aiso")).toBe("/products/geo");
    expect(paths.product("creativemax")).toBe("/products/content-studio");
    expect(v52Route("products/ai-website")).toBe("/products/ai-website");
    expect(v52Route("products/crm-ops")).toBe("/products/crm-ops");
    const known = new Set(knownLocalePaths());
    for (const locale of locales) {
      for (const path of ["/products/geo", "/products/ai-website", "/products/content-studio", "/products/ai-ops", "/products/ai-gtm-os", "/products/social-listening", "/products/aip", "/products/crm-ops", "/seminars", "/events"]) {
        expect(known.has(`/${locale}${path}`), `${locale}${path}`).toBe(true);
      }
      expect(known.has(`/${locale}/products/property-tools`), `${locale} property-tools`).toBe(false);
    }
    expect(publicPages().every((page) => !page.path.includes("#"))).toBe(true);
  });

  it("redirects every old slug in one hop and keeps none of them as a page", () => {
    const map: [string, string][] = [
      ["/products/aiso", "/products/geo"],
      ["/products/website-cms", "/products/ai-website"],
      ["/products/creativemax", "/products/content-studio"],
      ["/products/property-tools", "/products/ai-ops"],
      ["/products/customer-ops", "/products/crm-ops"],
      ["/case-studies", "/cases"],
      ["/cases-and-demos", "/cases"],
      ["/workshop", "/seminars"],
      ["/ai-workshop", "/seminars"],
      ["/services/ai-training", "/seminars"],
      ["/products/ai-buyer-os", "/products/ai-gtm-os"],
    ];
    const known = new Set(knownLocalePaths());
    const targets = new Set(localeMoves.filter((move) => !move.gone).map((move) => move.from));
    for (const [from, to] of map) {
      expect(resolveMove(from), from).toBe(to);
      expect(targets.has(to.split("#")[0]), `${to} must not redirect again`).toBe(false);
      for (const locale of locales) expect(known.has(`/${locale}${from}`), `${locale}${from}`).toBe(false);
    }
  });

  it("does not redirect the events archive, the platform pages or individual case studies", () => {
    const moved = localeMoves.map((move) => move.from);
    for (const path of ["/events", "/platform", "/platform/pricing", "/knowledge-hub", "/industries", "/functions", "/fimmick-ecosystem", "/resources"]) {
      expect(moved, path).not.toContain(path);
    }
    expect(resolveMove("/case-studies/real-estate-sales-follow-up")).toBe("/case-studies/real-estate-sales-follow-up");
  });

  it("links nothing in the catalog to an old slug", () => {
    const text = JSON.stringify(v52Catalog());
    for (const locale of locales) {
      for (const old of ["/products/website-cms", "/products/customer-ops", "/products/creativemax", "/services/ai-training", "/case-studies", "/cases-and-demos", "/workshop"]) {
        expect(text).not.toContain(`\\"/${locale}${old}\\"`);
      }
    }
  });
});

describe("t979u no links to retired paths", () => {
  it("no page source links to a path that now redirects (D13)", () => {
    const files = execFileSync("git", ["ls-files", "app", "components", "content", "lib"], { encoding: "utf8" }).split("\n").filter((f) => /\.(tsx?|json)$/.test(f) && f !== "lib/redirects.ts" && !f.startsWith("content/legacy/"));
    const retired = localeMoves.filter((move) => !move.gone).map((move) => move.from);
    const hits: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const from of retired) {
        // A catalog "route" field records where a retired document used to live; it is not a link.
        if (new RegExp(`(?<!"route":)["'\`]${from.replace(/[/-]/g, "\\$&")}["'\`#?]`).test(text)) hits.push(`${file} → ${from}`);
      }
    }
    expect(hits).toEqual([]);
  });
});

describe("t979u llms.txt", () => {
  it("lists the products by display name, in order, on current paths", async () => {
    const body = await (await GET(new Request("https://www.fimmick.com/llms.txt", { headers: { host: "www.fimmick.com" } }))).text();
    const section = body.slice(body.indexOf("## Products"), body.indexOf("## Industries"));
    expect([...section.matchAll(/^- \[([^\]]+)\]/gm)].map((m) => m[1]).slice(0, ORDER.length)).toEqual(ORDER);
    expect(section).not.toContain("#creativemax");
    expect(section).not.toContain("/products/property-tools");
    expect(section).toContain("/en/products/content-studio");
    expect(section).toContain("/en/products/ai-ops");
    for (const banned of ["AIMax", "AISO", "/products/customer-ops", "/products/website-cms", "/fimmick-ecosystem/aip", "/zh-hant/events", "alendly"]) expect(body).not.toContain(banned);
    // The old hub /case-studies redirects to /cases; the individual case-study pages are published and listed.
    expect(body).not.toMatch(/\/case-studies(?!\/[a-z0-9-]+\))/);
    expect(body).toContain("AI Solutions for the AI Age");
    expect(body).not.toMatch(/[$€£]\s?\d|HK\$|\/month/);
  });
});

describe("t979u Content File metadata (9 Nov 2026)", () => {
  it("uses the Content File titles and descriptions, verbatim", () => {
    expect(v52Doc("en", "products").title).toBe("Products — Start with the job that most affects winning the customer | FIMMICK");
    expect(v52Doc("en", "solutions").title).toBe("Solutions — First recognise your situation, then choose one job | FIMMICK");
    expect(v52Doc("zh-hant", "solutions").title).toBe("方案——先認清處境，再決定由哪一項工作開始 | FIMMICK");
  });

  it("uses the approved GEO descriptions", () => {
    // Sales-pass corpus (4 Dec 2026) meta_description; D3 is open, so the scan is not called free.
    expect(v52Doc("en", "products/geo").description).toBe("Turn your website into a structured source that AI search engines can accurately read and evaluate, backed by weekly AI-agent monitoring and optimisation. The GEO readiness scan measures readiness; it does not track AI mentions or guarantee citations.");
    expect(v52Doc("zh-hant", "products/geo").description).toBe("將企業網站轉化為 AI 搜尋引擎易於讀取與評估的結構化資料源，並由 AI agents 每週持續監察及優化。體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。");
    for (const locale of ["en", "zh-hant"] as const) expect(v52Doc(locale, "products/geo").description).not.toMatch(/free|免費/i);
    expect(v52Doc("en", "products/geo").description).not.toMatch(/top 3|首三項/);
  });

  // v5.2 catalog; R2.5 SEM-01 n=344–346 (Willy t1081u item 6).
  it("keeps the published solutions descriptions and seminar titles", () => {
    expect(v52Doc("en", "solutions").description).toBe("First recognise your situation, then choose the one job to start with. Solution pages point to the related official products. AI prepares the work, your people decide.");
    expect(v52Doc("zh-hant", "solutions").description).toBe("先認清您所處的情況，再決定由哪一項工作開始。方案頁指向相關的官方產品。AI 負責準備，決定權在您的團隊。");
    expect(v52Doc("en", "seminars").title).toBe("Seminars | FIMMICK");
    expect(v52Doc("zh-hant", "seminars").title).toBe("講座｜FIMMICK");
  });

  // v5.2 catalog; R2.5 SEM-01 n=344–346 (Willy t1081u item 6).
  it("keeps the workshop heading and has no registration form or button", () => {
    const headings = { en: "AI Transformation Workshop", "zh-hant": "AI 轉型工作坊", "zh-hans": "AI 转型工作坊" };
    for (const locale of locales) {
      const doc = v52Doc(locale, "seminars");
      const main = publishedMain(locale, "seminars");
      expect(main).toContain(`<h1 class="scan-h1">${headings[locale]}</h1>`);
      expect(JSON.stringify(doc) + main).not.toMatch(/Coming soon|即將公布|即将公布/i);
      expect(main).not.toMatch(/<form|FUJIFILM|calendly|session-card|>\s*(?:register|sign up|報名|报名)\s*</i);
    }
  });
});

describe("t979u metadata hygiene", () => {
  it("keeps hold notes and image placeholders out of every v5.2 meta description, as served (155 characters)", async () => {
    const { v52Description, v52MetaDoc } = await import("@/lib/v52/catalog");
    const { fitDescription } = await import("@/lib/seo");
    const cat = v52Catalog();
    // As served: the catalog document plus its meta-description layer (content/v52/meta-descriptions.json).
    const docs = [
      ...Object.keys(cat.pages).flatMap((id) => [[`en ${id}`, v52MetaDoc("en", id)], [`zh-hant ${id}`, v52MetaDoc("zh-hant", id)]] as const),
      ...Object.keys(cat.hans).map((id) => [`zh-hans ${id}`, v52MetaDoc("zh-hans", id)] as const),
    ];
    const leaks = docs.filter(([, doc]) => /待確認|待确认|Pending confirmation|image TBD/.test(fitDescription(v52Description(doc)))).map(([id]) => id);
    expect(leaks).toEqual([]);
  });
});
