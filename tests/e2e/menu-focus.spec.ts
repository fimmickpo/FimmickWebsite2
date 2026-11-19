import { expect, test } from '@playwright/test';

for (const locale of ['en', 'zh-hant', 'zh-hans']) {
  test(`${locale} mobile menu contains keyboard focus and restores its trigger`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}`);
    const opener = page.locator('.hamburger');
    const dialog = page.locator('#mm');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(dialog.locator('.mm-close')).toBeFocused();
    const first = dialog.locator('a:visible, button:visible').first();
    const last = dialog.locator('a:visible, button:visible').last();
    await first.focus();
    await page.keyboard.press('Shift+Tab');
    await expect(last).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await expect(opener).toHaveAttribute('aria-expanded', 'false');
  });
}
