import { expect, test, type Page } from "@playwright/test";
import { openMenu, openNavPanel } from "./helpers/menu";
import { toHans } from "@/lib/hans";

const keyPages = [
  "/en", "/zh-hant", "/en/solutions", "/en/solutions/content-production", "/en/products/aip", "/en/products/ai-website", "/en/products/crm-ops", "/en/platform",
  "/en/ai-transformation", "/en/ai-transformation/workflow-agent-design", "/en/services", "/en/services/crm-sales",
  "/en/industries", "/en/industries/property-real-estate", "/en/cases", "/en/case-studies/real-estate-sales-follow-up",
  "/en/resources", "/en/knowledge-hub", "/en/knowledge-hub/ai-workforce-vs-ai-tools", "/en/events", "/en/seminars",
  "/en/fimmick-ecosystem", "/en/fimmick-ecosystem/kinnso", "/en/about", "/en/about/team", "/en/how-to-start", "/en/contact",
  "/zh-hant/services/seo-aeo", "/zh-hant/fimmick-ecosystem/eldage", "/zh-hans/knowledge-hub/ai-workforce-vs-ai-tools", "/en/privacy",
  "/zh-hans", "/zh-hans/services/seo-aeo", "/zh-hans/contact", "/en/functions", "/en/functions/cx", "/zh-hant/functions/finance",
  "/en/platform/architecture", "/en/platform/agents", "/en/platform/marketplace", "/en/platform/pricing", "/zh-hant/platform/intelligence",
  "/en/services/digital-experience", "/en/growth", "/en/insights", "/en/about/asia-delivery", "/en/search", "/zh-hans/search",
];

test.describe("routes, redirects and indexing", () => {
  test("key pages render with the right language and canonical", async ({ request }) => {
    for (const path of keyPages) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      const lang = path.startsWith("/zh-hant") ? "zh-Hant-HK" : path.startsWith("/zh-hans") ? "zh-Hans" : "en";
      expect(html, path).toContain(`<html lang="${lang}"`);
      expect(html, path).toMatch(/<link rel="canonical" href="https:\/\/www\.fimmick\.com\//);
      expect(res.headers()["x-robots-tag"], path).toBe("noindex, nofollow");
    }
  });

  test("legacy URLs redirect to meaningful destinations without chains", async ({ request }) => {
    const cases: [string, string, number][] = [
      ["/", "/en", 307],
      ["/en/workforce", "/en/functions", 308],
      ["/en/workforce/cx", "/en/functions/cx", 308],
      ["/zh-hans/workforce/finance", "/zh-hans/functions/finance", 308],
      ["/zh-hant/services/ai-transformation", "/zh-hant/ai-transformation", 308],
      ["/en/ai-workshop", "/en/seminars", 308],
      // D13 (t979u): old slugs keep working and reach the canonical page in one hop.
      ["/en/workshop", "/en/seminars", 308],
      ["/zh-hant/services/ai-training", "/zh-hant/seminars", 308],
      ["/en/case-studies", "/en/cases", 308],
      ["/zh-hans/cases-and-demos", "/zh-hans/cases", 308],
      ["/en/products/website-cms", "/en/products/ai-website", 308],
      ["/zh-hant/products/customer-ops", "/zh-hant/products/crm-ops", 308],
      ["/en/products/creativemax", "/en/products/content-studio", 308],
      ["/zh-hans/products/creativemax", "/zh-hans/products/content-studio", 308],
      ["/en/products/property-tools", "/en/products/ai-ops", 301],
      ["/zh-hant/products/property-tools", "/zh-hant/products/ai-ops", 301],
      ["/zh-hans/products/property-tools", "/zh-hans/products/ai-ops", 301],
      // Sales pass (4 Dec 2026): AI Buyer OS was renamed AI GTM OS; the old path answers 301 in every locale.
      ["/en/products/ai-buyer-os", "/en/products/ai-gtm-os", 301],
      ["/zh-hant/products/ai-buyer-os", "/zh-hant/products/ai-gtm-os", 301],
      ["/zh-hans/products/ai-buyer-os", "/zh-hans/products/ai-gtm-os", 301],
      ["/zh-hk/products/ai-buyer-os", "/zh-hant/products/ai-gtm-os", 301],
      ["/zh-cn/products/ai-buyer-os", "/zh-hans/products/ai-gtm-os", 301],
      ["/zh-hk/products/website-cms", "/zh-hant/products/ai-website", 308],
      ["/zh-cn/case-studies", "/zh-hans/cases", 308],
      ["/zh-hk/contact", "/zh-hant/contact", 308],
      ["/zh-cn/services", "/zh-hans/services", 308],
      ["/en/products/aiso", "/en/products/geo", 308],
      ["/zh-hant/products/aiso", "/zh-hant/products/geo", 308],
      ["/zh-hans/products/aiso", "/zh-hans/products/geo", 308],
      ["/zh-hk/products/aiso", "/zh-hant/products/geo", 308],
      ["/zh-cn/products/aiso", "/zh-hans/products/geo", 308],
      ["/en/products/aiso/extra", "/en/products/geo", 308],
      ["/zh-hk/products/aiso/extra", "/zh-hant/products/geo", 308],
      ["/zh-cn/products/aiso/extra", "/zh-hans/products/geo", 308],
      ["/events/ai-agent-strategy-seminar", "/en/events/ai-agent-strategy-seminar", 308],
    ];
    for (const [from, to, status] of cases) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(status);
      const target = new URL(res.headers().location, "http://x");
      // A section target keeps its fragment when the redirect has one.
      expect(target.pathname + target.hash, from).toBe(to);
      const final = await request.get(target.pathname, { maxRedirects: 0 });
      expect(final.status(), `${to} should not redirect again`).toBe(200);
    }
  });

  test("unknown URLs are genuine 404s", async ({ request }) => {
    for (const path of ["/en/does-not-exist", "/en/services/not-a-service", "/fr", "/en/launch-plan"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test("review build blocks crawlers; sitemap lists canonical pages", async ({ request }) => {
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("https://www.fimmick.com/en/services/crm-sales");
    expect(sitemap).toContain("https://www.fimmick.com/zh-hant/fimmick-ecosystem/kinnso");
    expect(sitemap).not.toContain("/services/ai-transformation<");
    expect(sitemap).toContain("https://www.fimmick.com/zh-hans/services/crm-sales");
    expect(sitemap).toContain("https://www.fimmick.com/en/functions/cx");
  });

  test("Simplified Chinese pages render converted copy with a zh-Hans hreflang", async ({ request }) => {
    const html = await (await request.get("/zh-hans")).text();
    expect(html).toContain("预约 20 分钟咨询");
    expect(html).not.toContain("申請產品示範");
    expect(html).toContain('hrefLang="zh-Hans"');
    const services = await (await request.get("/zh-hans/services")).text();
    expect(services).toContain("预约 20 分钟咨询");
    expect(services).not.toContain('id="social-listening"');
    expect(services).not.toContain("Meta title");
  });
});

async function noOverflow(page: Page, path: string) {
  await page.goto(path);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
}

for (const width of [360, 390, 768, 1024, 1440]) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/en", "/zh-hant", "/en/platform", "/en/services/crm-sales", "/en/industries/property-real-estate", "/en/resources", "/en/contact", "/en/ai-transformation/ai-readiness-maturity"]) {
      await noOverflow(page, path);
    }
  });
}

// Every v5.2 template at the narrowest phone width (plan E7): the core pages, every product,
// solution and service page, and the legal pages, in all three locales. Mirrors lib/v52/routes.ts.
const CORE_ROUTES = [
  "", "/products", "/solutions", "/services", "/cases", "/about", "/contact", "/partners", "/seminars", "/scan",
  "/ai-transformation", "/privacy", "/terms", "/cookies", "/data-deletion",
  "/products/geo", "/products/ai-website", "/products/content-studio", "/products/content-calendar", "/products/ad-copilot", "/products/social-listening", "/products/aip", "/products/crm-ops", "/products/ai-ops", "/products/ai-gtm-os", "/products/ai-sme-solution", "/products/ai-creator-studio",
  "/solutions/property", "/solutions/management", "/solutions/content-production", "/solutions/customer-engagement", "/solutions/market-intelligence", "/solutions/website-operations",
  ...["digitalmarketing", "seo-aeo", "koc-community", "content-creative", "crm-sales", "ecommerce-growth", "digital-experience",
    "customer-experience", "whatsapp-automation", "social-listening", "business-intelligence", "marketing-automation",
    "workflow-automation", "data-hub"].map((id) => `/services/${id}`),
];
for (const locale of ["en", "zh-hant", "zh-hans"]) {
  test(`every core ${locale} page fits a 320px screen`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 320, height: 800 });
    for (const rest of CORE_ROUTES) await noOverflow(page, `/${locale}${rest}`);
  });
}

// The scanner and consultation actions, plus the tilted 404 record, must fit on narrow phones.
for (const width of [320, 360, 390]) {
  test(`scan and 404 pages do not overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/en/scan", "/zh-hant/scan", "/zh-hans/scan", "/en/products/geo", "/en/nonexistent", "/zh-hant/nonexistent", "/zh-hans/nonexistent"]) {
      await noOverflow(page, path);
    }
    await page.goto("/en/scan");
    await expect(page.locator("#geo-scan-form")).toBeVisible();
    await expect(page.locator("#geo-scan-url")).toHaveAttribute("type", "url");
    await expect(page.locator("main [disabled], main [aria-disabled='true']")).toHaveCount(0);
    for (const selector of [
      ".sec .hero-ctas a[href='#geo-scan']",
      ".sec .hero-ctas a[href='#results-call']",
    ]) {
      const button = page.locator(selector).first();
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= width + 1, `${selector} stays inside the viewport`).toBe(true);
    }
    await expect(page.locator("#scan-lead[action='/api/scan']")).toBeVisible();
  });
}

test.describe("navigation", () => {
  test("desktop menu opens by keyboard, Escape closes and returns focus", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    const trigger = page.getByRole("button", { name: "Services", exact: true });
    await openNavPanel(page, trigger, "Enter");
    await expect(page.getByRole("link", { name: "CRM & Sales Automation" }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("all eight pillars are reachable in the mobile drawer", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en");
    const toggle = page.getByRole("button", { name: "Menu" });
    await openMenu(page);
    const drawer = page.getByRole("dialog");
    // 7 Dec 2026 menu: five sections; Cases sits inside Resources, never as a top-level row.
    for (const label of ["Products", "Solutions", "Services", "Resources", "About"]) {
      await expect(drawer.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    await expect(drawer.getByRole("link", { name: "Cases", exact: true })).toHaveCount(0);
    await drawer.getByRole("button", { name: "Resources", exact: true }).click();
    await expect(drawer.getByRole("link", { name: "Cases", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("a mobile drawer section opens on one tap and lists the grouped products", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [route, section, group, product] of [
      ["/en", "Products", "Get found", "GEO / AI SEO"],
      ["/zh-hant", "產品", "被搜尋", "GEO / AI SEO"],
      ["/zh-hans", "产品", "被搜索", "GEO / AI SEO"],
    ]) {
      await page.goto(route);
      await openMenu(page);
      const drawer = page.getByRole("dialog");
      const row = drawer.getByRole("button", { name: section, exact: true });
      await expect(row, route).toHaveAttribute("aria-expanded", "false");
      await row.click();
      await expect(row, route).toHaveAttribute("aria-expanded", "true");
      await expect(drawer.getByText(group, { exact: true }), route).toBeVisible();
      await expect(drawer.getByRole("link", { name: product }).first(), route).toBeVisible();
      await expect(drawer.getByRole("link", { name: /WhatsApp AIGC/i }), route).toHaveCount(0);
      await row.click();
      await expect(row, route).toHaveAttribute("aria-expanded", "false");
    }
  });
});

test.describe("interactive examples", () => {
  test("content example: edits invalidate review, export needs review, reset restores", async ({ page }) => {
    await page.goto("/zh-hans/products/whatsapp-aigc");
    const bench = page.locator(".workbench");
    const status = bench.locator(".status").first();
    const exportBtn = bench.getByRole("button", { name: toHans("匯出示例檔案") });
    await expect(exportBtn).toBeDisabled();
    await bench.getByRole("button", { name: toHans("標記示例為已審閱") }).click();
    await expect(status).toHaveText(new RegExp(toHans("已審閱")));
    const downloadPromise = page.waitForEvent("download");
    await exportBtn.click();
    const file = await downloadPromise;
    expect(file.suggestedFilename()).toBe("fimmick-sample-launch-instagram.txt");
    const stream = await file.createReadStream();
    const chunks: Buffer[] = [];
    for await (const c of stream) chunks.push(c as Buffer);
    expect(Buffer.concat(chunks).toString()).toContain(toHans("示例檔案"));
    const draft = bench.locator("textarea");
    await draft.fill("Now only HK$199!");
    await expect(status).toHaveText(new RegExp(toHans("請重新審閱")));
    await expect(exportBtn).toBeDisabled();
    await expect(bench.getByText(toHans("未提供價格——不得提及價錢"))).toBeVisible();
    await bench.getByRole("combobox").first().selectOption("invitation");
    await expect(status).toHaveText(/未审阅/);
    await expect(draft).toHaveValue(new RegExp(toHans("銅鑼灣")));
    await bench.getByRole("button", { name: toHans("重設示例") }).click();
    await expect(draft).toHaveValue(new RegExp(toHans("放進袋中也安心")));
  });

  test("AI CRM and AI Website pages use the approved names and the booking link", async ({ page }) => {
    await page.goto("/en/products/crm-ops");
    await expect(page.locator("main")).toContainText("AI CRM");
    await expect(page.locator("main a[href$='/contact#book']").first()).toBeVisible();
    await expect(page.locator(".workbench")).toHaveCount(0);
    await page.goto("/en/products/ai-website");
    await expect(page.locator("main")).toContainText("AI Website");
    await expect(page.locator("body")).not.toContainText(/calendly/i);
  });
});

test.describe("enquiry journey", () => {
  test("every contact locale offers the booking form and the email, and reports no false success", async ({ page }) => {
    for (const route of ["/en/contact", "/zh-hant/contact", "/zh-hans/contact"]) {
      await page.goto(`${route}?intent=configuration&product=creativemax&industry=bogus`);
      await expect(page.locator(".contact-intents a[href^='mailto:business@fimmick.com']"), route).toBeVisible();
      await expect(page.locator("form#book[action='/api/contact']"), route).toHaveCount(1);
      await expect(page.locator("#book-sent"), route).toBeHidden();
      await expect(page.getByText(/bogus/), route).toHaveCount(0);
      await expect(page.locator("main"), route).toContainText(/does not confirm a meeting|不代表會面已獲確認|不代表已确认会面/);
      await expect(page.locator("body"), route).not.toContainText(/calendly/i);
    }
  });

});

test.describe("locale continuity and media", () => {
  test("language switch keeps the equivalent page and safe context only", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/contact?intent=service&service=seo-aeo");
    await page.locator(".lang a[lang='zh-Hant']").click();
    await expect(page).toHaveURL(/\/zh-hant\/contact\?intent=service&service=seo-aeo/);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant-HK");
    await expect(page.locator(".contact-intents a[href^='mailto:business@fimmick.com']")).toBeVisible();
  });

  test("no video bytes before intent; captions attached after play", async ({ page }) => {
    const videoRequests: string[] = [];
    page.on("request", (r) => {
      if (/\.(mp4|webm)$/.test(r.url())) videoRequests.push(r.url());
    });
    await page.goto("/en/resources/videos");
    await page.waitForLoadState("networkidle");
    expect(videoRequests).toHaveLength(0);
    await page.getByRole("button", { name: /Play video/ }).click();
    const video = page.locator("video");
    await expect(video).toBeVisible();
    await expect(video.locator("track[srclang='en']")).toHaveAttribute("default", "");
  });

  test("key pages produce no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`${page.url()} ${m.text()}`);
    });
    page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
    for (const path of ["/en", "/zh-hant", "/en/platform", "/en/solutions/content-production", "/en/fimmick-ecosystem", "/en/contact", "/en/cases"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
    }
    expect(errors).toEqual([]);
  });

  test("reduced motion keeps all content visible", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en");
    const hidden = await page.evaluate(() => [...document.querySelectorAll(".reveal")].filter((el) => getComputedStyle(el).opacity !== "1").length);
    expect(hidden).toBe(0);
    await expect(page.locator(".c2-hero h1")).toBeVisible();
    const video = page.locator(".c2-hero video");
    if (await video.count()) expect(await video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  });

  test("homepage hero shows the locked headline and the consultation link", async ({ page }) => {
    for (const [path, headline] of [["/en", /AI Solutions\s*for the AI Age/], ["/zh-hant", /為 AI 時代而設的\s*AI 方案/], ["/zh-hans", /为 AI 时代而设的\s*AI 方案/]] as const) {
      await page.goto(path);
      await expect(page.locator("h1")).toContainText(headline);
      await expect(page.locator(".c2-hero a[href$='/contact#book']")).toBeVisible();
    }
  });

  test("award styles win the cascade in the production bundle", async ({ page }) => {
    // award.css is imported only by the locale layout, after pages.css and tokens.css. The v5.2
    // home page has no .photo and no .cine-hero. figure.photo still renders on the hospitality
    // page: pages.css sets overflow:hidden and award.css sets overflow:clip at equal specificity,
    // so the later sheet must win. On /en, :root --fs-cine must be award.css's clamp (5.9rem),
    // not the tokens.css clamp (4.6rem). Hoisting award.css earlier, or not loading it, leaves
    // the competing values.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/industries/hospitality-travel");
    const photoOverflow = await page.locator("main figure.photo").evaluate((el) => getComputedStyle(el).overflow);
    expect(photoOverflow).toBe("clip");
    await page.goto("/en");
    const displayScale = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--fs-cine").trim());
    expect(displayScale).toContain("5.9rem");
  });

  test("the locked hero stylesheet is the one the home page uses", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    const overflow = await page.locator(".c2-hero").evaluate((el) => getComputedStyle(el).overflow);
    expect(["clip", "hidden", "visible"]).toContain(overflow);
    // R12: the locked sheet is inlined with the route's CSS; no stylesheet request blocks the hero.
    await expect(page.locator("link[rel='stylesheet']")).toHaveCount(0);
    expect(await page.locator("style[data-href]").evaluateAll((els) => els.some((el) => el.textContent?.includes(".c2-hero")))).toBe(true);
    // Its fonts and mask still come from /assets/hero/ (root-absolute now that the sheet is not at /).
    const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.family.includes("C2")).map((f) => f.family));
    expect(fonts.length).toBeGreaterThan(0);
  });

  test("photographs are labelled as illustrative and described", async ({ page }) => {
    await page.goto("/en/industries/hospitality-travel");
    const labelled = page.locator("figure.photo:has(.photo__label)");
    expect(await labelled.count()).toBeGreaterThan(0);
    const missingAlt = await page.locator("figure.photo img").evaluateAll((imgs) => imgs.filter((i) => i.getAttribute("alt") === null).length);
    expect(missingAlt).toBe(0);
  });
});

// 7 Dec 2026: the /cases hub's Product and Sector chips filter its case cards, and Sector also its case records.
test("the cases hub filters its cards by sector and product", async ({ page }) => {
  await page.goto("/en/cases");
  const chip = (name: string) => page.getByRole("button", { name, exact: true });
  const cards = page.locator(".ccard[data-product]:visible");
  const records = page.locator(".case-library .ccard:visible");
  await expect(chip("Property")).toBeEnabled();
  await expect(cards).toHaveCount(6);
  await expect(records).toHaveCount(18);

  await chip("Property").click();
  await expect(chip("Property")).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(1);
  await expect(records).toHaveCount(2);
  await expect(page.locator(".case-library-count")).toHaveText("(2)");
  await expect(page.getByRole("status")).toHaveText("Showing 1 of 6 cases and 2 of 18 case records.");

  await chip("GEO / AI SEO").click();
  await expect(cards).toHaveCount(0);
  await expect(page.getByText("No case matches these filters.")).toBeVisible();

  await page.getByRole("group", { name: "Sector" }).getByRole("button", { name: "All", exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(records).toHaveCount(18);
  await expect(page.getByText("No case matches these filters.")).toBeHidden();
});

// 8 Dec 2026: the site search, reached from the header on every page.
test.describe("site search", () => {
  test("the header links to the search, which finds pages as the visitor types", async ({ page }) => {
    await page.goto("/en/products");
    await page.locator("header .hdr-search").click();
    await expect(page).toHaveURL(/\/en\/search$/);
    await expect(page.getByRole("heading", { level: 1, name: "Search the site" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Browse the site" })).toBeVisible();

    await page.getByLabel("Search fimmick.com").fill("crm");
    await expect(page.getByRole("status").filter({ hasText: "results for “crm”" })).toBeVisible();
    await expect(page).toHaveURL(/\?q=crm$/);
    await expect(page.locator(".site-search-hit").first().getByRole("link")).toHaveText("AI CRM");
    await expect(page.getByRole("heading", { name: "Browse the site" })).toBeHidden();

    await page.getByRole("button", { name: /^Case \(\d+\)$/ }).click();
    for (const kind of await page.locator(".site-search-kind").allTextContents()) expect(kind).toBe("Case");

    await page.getByLabel("Search fimmick.com").fill("zzqx nothing");
    await expect(page.getByText("No page matches every word.", { exact: false })).toBeVisible();
  });

  test("a shared link searches straight away, in Chinese too", async ({ page }) => {
    await page.goto(`/zh-hant/search?q=${encodeURIComponent("地產")}`);
    await expect(page.getByLabel("搜尋 fimmick.com")).toHaveValue("地產");
    await expect(page.locator(".site-search-hit").first()).toContainText("地產");
    await expect(page.locator(".site-search-hit mark").first()).toHaveText("地產");
  });

  test("the search index lists the locale's pages", async ({ request }) => {
    const res = await request.get("/search-index/en.json");
    expect(res.status()).toBe(200);
    const index = (await res.json()) as { u: string }[];
    expect(index.map((e) => e.u)).toContain("/en/case-studies/automotive-lead-test-drive");
    expect(index.every((e) => e.u.startsWith("/en"))).toBe(true);
  });
});
