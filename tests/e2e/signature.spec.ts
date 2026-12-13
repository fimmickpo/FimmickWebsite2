import { expect, test } from "@playwright/test";

/** The sample-card stage is retired. These checks cover the locked v5.2 hero instead. */

test("the hero offers the consultation (to the booking form) and the scan, with no third-party booking widget", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  await expect(page.locator(".c2-hero a[href$='/contact#book']")).toContainText("Book a 20-minute consultation");
  await expect(page.locator("main")).toContainText("A person must confirm each Google Ads proposal before it goes ahead");
  await expect(page.locator("body")).not.toContainText(/calendly/i);
  await expect(page.locator(".hero-card")).toHaveCount(0);
});

test("hero controls are keyboard buttons", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const pause = page.getByRole("button", { name: /Pause animation|Play animation/ });
  await expect(pause).toBeVisible();
  await pause.focus();
  await expect(pause).toBeFocused();
});
