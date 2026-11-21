import { expect, test, type Page } from "@playwright/test";

// Post-launch measurement (docs/analytics.md). Test builds load no GTM, so the dataLayer is created
// here; navigation is held back (bubble phase, after the capture-phase tracker) so the events stay
// readable on the page that sent them.
type Push = Record<string, unknown> & { event?: string };

async function prepare(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { dataLayer: unknown[] }).dataLayer = [];
    document.addEventListener("click", (e) => {
      if ((e.target as Element | null)?.closest?.("a[href]")) e.preventDefault();
    });
  });
}
const events = (page: Page, name: string) =>
  page.evaluate((n) => ((window as unknown as { dataLayer: Push[] }).dataLayer || []).filter((p) => p.event === n), name);

test.beforeEach(async ({ page }) => prepare(page));

test("a call to action that opens the form reports its intent and placement", async ({ page }) => {
  await page.goto("/en/platform");
  await page.locator(".cta-band a[href*='/contact']").first().click();
  const [hit] = await events(page, "cta_clicked");
  expect(hit).toMatchObject({ cta: "contact", placement: "closing_band" });
  expect(String(hit.intent)).toMatch(/^[a-z0-9-]+$/);
});

test("the header consultation link reports a booking click from the header", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/platform");
  await page.locator(".site-header a[href$='/contact#book']").first().click();
  expect(await events(page, "cta_clicked")).toEqual([expect.objectContaining({ cta: "book", placement: "header" })]);
  expect(await events(page, "outbound_clicked")).toEqual([]);
});

test("every booking call to action reports where it sits", async ({ page }) => {
  // Booking buttons open the request form on /contact#book (docs/analytics.md): cta_clicked with
  // cta "book", by placement; the request itself is lead_submitted. Some of these buttons only show at
  // one width (the sticky bar on phones, the header button on desktop), so the click is dispatched on
  // the element itself.
  const BOOK = "[href$='/contact#book']";
  const cases: [string, string, string][] = [
    ["/en", `.site-header a.header-cta${BOOK}`, "header"],
    ["/en", `.mobile-menu .mm-pinned a${BOOK}`, "header"],
    ["/en", `#hero-cta${BOOK}`, "hero"],
    ["/en/products/geo", `#hero-cta${BOOK}`, "hero"],
    ["/en", `.sticky-bar a${BOOK}`, "sticky_bar"],
    ["/zh-hant", `section.final a${BOOK}`, "closing_band"],
    ["/zh-hans/products/geo", `section.final a${BOOK}`, "closing_band"],
  ];
  for (const [route, selector, placement] of cases) {
    await page.goto(route);
    await page.evaluate(() => ((window as unknown as { dataLayer: unknown[] }).dataLayer.length = 0));
    await page.locator(selector).first().evaluate((a) => (a as HTMLAnchorElement).click());
    expect(await events(page, "cta_clicked"), `${route} ${selector}`).toEqual([{ event: "cta_clicked", cta: "book", intent: "general", placement }]);
    expect(await events(page, "outbound_clicked"), `${route} ${selector}`).toEqual([]);
  }
  // The footer address is still an email link.
  await page.goto("/en/scan");
  await page.evaluate(() => ((window as unknown as { dataLayer: unknown[] }).dataLayer.length = 0));
  await page.locator(".site-footer a[href^='mailto:']").first().evaluate((a) => (a as HTMLAnchorElement).click());
  expect(await events(page, "outbound_clicked")).toEqual([{ event: "outbound_clicked", kind: "email", placement: "footer" }]);
});

test("switching language reports from and to", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/services");
  await page.locator(".lang a[href^='/zh-hant']").first().click();
  expect(await events(page, "locale_switched")).toEqual([expect.objectContaining({ from: "en", to: "zh-hant" })]);
});

test("links that leave the site report the host, email and phone links their kind", async ({ page }) => {
  await page.goto("/en/contact");
  await expect(page.locator("form#book")).toBeVisible();
  await page.locator(".site-footer a[href^='mailto:']").first().click();
  await page.locator(".site-footer a[href^='tel:']").first().click();
  const out = await events(page, "outbound_clicked");
  expect(out).toEqual([
    expect.objectContaining({ kind: "email", placement: "footer" }),
    expect.objectContaining({ kind: "phone", placement: "footer" }),
  ]);
  // Never the address or number itself.
  expect(JSON.stringify(out)).not.toMatch(/@|\+852/);
});

test("the contact page emits no enquiry on load and never the address", async ({ page }) => {
  await page.goto("/zh-hans/contact");
  await expect(page.locator("form#book")).toBeVisible();
  await expect(page.locator(".contact-intents a[href='mailto:business@fimmick.com']")).toBeVisible();
  expect(await events(page, "lead_submitted")).toEqual([]);
  expect(await events(page, "lead_failed")).toEqual([]);
  const all = JSON.stringify(await page.evaluate(() => (window as unknown as { dataLayer: unknown[] }).dataLayer));
  expect(all).not.toContain("example.com");
  expect(all).not.toContain("business@fimmick.com");
});

test("a dead end reports its path and where the visitor came from", async ({ page }) => {
  await page.goto("/en/no-such-page");
  await expect.poll(() => events(page, "page_not_found")).toEqual([expect.objectContaining({ path: "/en/no-such-page", referrer: "direct" })]);
});
