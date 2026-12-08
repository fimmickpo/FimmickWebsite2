import { expect, test } from "@playwright/test";
import { isV52Path } from "@/lib/v52/routes";

// Award pass 3: behaviours a juror meets in the first minute.

test("services and the footer both offer the consultation without a second booking widget", async ({ page }) => {
  await page.goto("/en/services");
  await expect(page.locator("main a[href^='mailto:business@fimmick.com']").first()).toBeVisible();
  await expect(page.locator(".site-footer a[href^='mailto:business@fimmick.com']")).toHaveCount(1);
  await expect(page.locator("body")).not.toContainText(/calendly/i);
});

test("the home page names the approved product display names", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const main = page.locator("main");
  await expect(main).toContainText("GEO / AI SEO");
  await expect(main).toContainText("FIMMICK AI Platform");
  await expect(main).toContainText("AI Content Studio");
  await expect(main).toContainText("AI Social Listening / Insight Discovery");
  await expect(main).not.toContainText("AIMax");
});

test("the English hero headline fits on the locked stage", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const box = await page.locator(".c2-hero h1").boundingBox();
  expect(box!.width).toBeLessThan(1440);
  expect(box!.x).toBeGreaterThanOrEqual(0);
});

test("the 404 returns the address as a request record", async ({ page }) => {
  await page.goto("/zh-hant/no-such-page");
  const record = page.locator(".nf__record");
  await expect(record).toBeVisible();
  await expect(record).toHaveAttribute("aria-hidden", "true");
  await expect(record.locator(".nf__path")).toHaveText("/zh-hant/no-such-page");
  await expect(record.locator(".nf__stamp")).toHaveText("已退回");
  await expect(record).toHaveCSS("border-radius", "22px");
});

test("the v5.2 home has no chapter rail", async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 900 });
  await page.goto("/en");
  await expect(page.locator(".chapter-rail")).toHaveCount(0);
});

test("the header is opaque, so scrolled headings never ghost through it", async ({ page }) => {
  await page.goto("/en/services");
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
  const fill = await page.locator(".site-header").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(fill).toBe("rgb(255, 255, 255)");
});

test("every display headline carries its accent phrase (legal pages and brand names excepted)", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  // /search is drawn in the v5.2 page style (components/v52/pages/SiteSearchPage.tsx), whose headlines carry no accent.
  const exempt = /\/(knowledge-hub|events)\/|\/fimmick-ecosystem\/|\/(privacy|terms|cookies|search)$/;
  const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((p) => {
    if (!p.startsWith("/en") || exempt.test(p)) return false;
    const rest = p.replace(/^\/en/, "") || "/";
    return !isV52Path(rest);
  });
  // v5.2 routes are excluded above. The legacy set that still carries an accent is 75 pages.
  expect(pages.length).toBeGreaterThan(60);
  const bare: string[] = [];
  for (const path of pages) {
    const html = await (await request.get(path)).text();
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    if (!h1.includes('class="accent"')) bare.push(path);
  }
  expect(bare).toEqual([]);
});
