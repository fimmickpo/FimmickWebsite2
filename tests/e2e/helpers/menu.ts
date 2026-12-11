import { expect, type Locator, type Page } from "@playwright/test";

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

/**
 * Opens a desktop navigation panel with a click or, with "Enter", from the keyboard. Like the drawer, the trigger does
 * nothing until the page has hydrated, so repeat until it reports itself expanded.
 */
export async function openNavPanel(page: Page, trigger: Locator, how: "click" | "Enter" = "click") {
  await expect(async () => {
    if (how === "click") await trigger.click();
    else {
      await trigger.focus();
      await page.keyboard.press("Enter");
    }
    await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
  }).toPass();
}
