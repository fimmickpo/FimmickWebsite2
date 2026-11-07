import { expect, test, type Page } from "@playwright/test";

/**
 * Smoke set (award pass 2, Phase 9): home, platform, services, contact, 404 and the video, run in
 * every browser project (Chromium, Firefox, WebKit, iPhone 14, iPad landscape). Waits are explicit
 * (an element, a URL, an attribute), never `networkidle` or fixed timeouts.
 */

/** Console errors and uncaught exceptions while the test runs. */
function errors(page: Page) {
  const list: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") list.push(m.text());
  });
  page.on("pageerror", (e) => list.push(e.message));
  return list;
}

/** Narrow screens use the menu button; wide ones show the five-item navigation. */
async function navigationWorks(page: Page) {
  const toggle = page.locator(".hamburger");
  if (await toggle.isVisible()) {
    await toggle.click();
    const drawer = page.locator("#mm");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("button", { name: "Products" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  } else {
    await expect(page.locator(".nav-desktop .nav-link").first()).toBeVisible();
    await expect(page.locator(".nav-desktop .nav-link")).toHaveCount(5);
  }
}

test("home renders its hero and sample card, with working navigation", async ({ page }) => {
  const problems = errors(page);
  await page.goto("/en");
  await expect(page.locator("h1")).toHaveText(/AI Solutions\s*for the AI Age/);
  await expect(page.locator(".c2-hero")).toBeVisible();
  await expect(page.locator(".c2-hero a[href^='mailto:business@fimmick.com']")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await navigationWorks(page);
  expect(problems).toEqual([]);
});

test("platform lists its editorial rows", async ({ page }) => {
  await page.goto("/en/platform");
  await expect(page.locator("h1")).toBeVisible();
  expect(await page.locator(".editorial-row").count()).toBeGreaterThanOrEqual(10);
});

test("the services page offers the consultation link and does not claim an independent commission", async ({ page }) => {
  await page.goto("/en/services");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("main a[href^='mailto:business@fimmick.com']").first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Commission a service on its own");
  await expect(page.locator("body")).not.toContainText(/calendly/i);
});

test("contact is a mailto page in English and the preserved form still validates in Simplified Chinese", async ({ page }) => {
  await page.goto("/en/contact");
  await expect(page.locator("main a[href^='mailto:business@fimmick.com']").first()).toBeVisible();
  await expect(page.locator("form.form")).toHaveCount(0);
  await page.goto("/zh-hans/contact?intent=demo");
  const name = page.locator("#f-name");
  await expect(name).toBeEnabled();
  await expect(page.locator("#f-intent")).toHaveValue("demo");
  await page.locator("form.form button[type='submit']").click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
});

test("an unknown page is a localised 404 inside the site shell", async ({ page }) => {
  const response = await page.goto("/zh-hant/nope");
  expect(response?.status()).toBe(404);
  await expect(page.locator(".site-header")).toBeVisible();
  await expect(page.locator("main h1")).toContainText("找不到");
});

test("the video either plays or offers its transcript, never a broken frame", async ({ page }) => {
  await page.goto("/en/resources/videos");
  await page.getByRole("button", { name: /Play video/ }).click();
  const video = page.locator("video");
  const error = page.locator(".player__error");
  // Engines without a codec for either source fall back to the message and transcript link.
  await expect.poll(async () => (await error.isVisible()) || (await video.evaluate((v: HTMLVideoElement) => !v.paused || v.readyState >= 2))).toBe(true);
  if (await error.isVisible()) await expect(error.getByRole("link")).toBeVisible();
  else await expect(video.locator("track[srclang='en']")).toHaveAttribute("default", "");
});
