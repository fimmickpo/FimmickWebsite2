import { expect, test } from "@playwright/test";

/** The mobile menu is a modal dialog: focus goes in, the page behind is inert, focus comes back (audit fix 13). */
test.use({ viewport: { width: 412, height: 915 }, hasTouch: true });

test("the mobile menu takes focus, keeps the page behind inert and returns focus on Escape", async ({ page }) => {
  await page.goto("/en/products");
  const ham = page.locator(".hamburger");
  // The button does nothing until the page has hydrated, and on a slow CI runner the first Enter can
  // land before that. Press again until the menu opens; what this test checks starts after that.
  await expect(async () => {
    await ham.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#mm")).toHaveClass(/is-open/, { timeout: 1000 });
  }).toPass();
  await expect(page.locator("#mm .mm-close")).toBeFocused();
  expect(await page.locator("main").evaluate((el) => (el as HTMLElement).inert)).toBe(true);
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press("Tab");
    const where = await page.evaluate(() => (document.activeElement === document.body ? "body" : document.activeElement?.closest("#mm") ? "menu" : "outside"));
    expect(where).not.toBe("outside");
  }
  await page.keyboard.press("Escape");
  await expect(ham).toBeFocused();
  await expect(ham).toHaveAttribute("aria-expanded", "false");
  expect(await page.locator("[inert]").count()).toBe(0);
});

test("the close button also restores the page and focus", async ({ page }) => {
  await page.goto("/zh-hant");
  // Same as above: retry the tap in case it lands before hydration.
  await expect(async () => {
    await page.locator(".hamburger").click();
    await expect(page.locator("#mm")).toHaveClass(/is-open/, { timeout: 1000 });
  }).toPass();
  await page.locator("#mm .mm-close").click();
  await expect(page.locator(".hamburger")).toBeFocused();
  expect(await page.locator("[inert]").count()).toBe(0);
});
