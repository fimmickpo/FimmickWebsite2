import { expect, type Page } from "@playwright/test";

/**
 * Opens the mobile drawer. The hamburger does nothing until the page has hydrated, and since the HTML no longer carries a
 * second copy of its styles (Phase 12) the button is on screen sooner, so a first tap on a busy CI runner can land before
 * that. Tap again until the drawer opens; what each test checks starts after that.
 */
export async function openMenu(page: Page) {
  await expect(async () => {
    await page.locator(".hamburger").click();
    await expect(page.locator("#mm")).toHaveClass(/is-open/, { timeout: 1000 });
  }).toPass();
}
