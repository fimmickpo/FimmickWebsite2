import { expect, test } from "@playwright/test";

/** Contact is a mailto consultation in every locale. There is no on-site form and no success state. */
const pages = ["/en/contact", "/zh-hant/contact", "/zh-hans/contact"];

test.describe("contact mailto without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every locale offers business@ and does not post a form", async ({ page }) => {
    for (const route of pages) {
      await page.goto(route);
      await expect(page.locator("main a[href='mailto:business@fimmick.com']").first(), route).toBeVisible();
      await expect(page.locator("form"), route).toHaveCount(0);
      expect(page.url(), route).not.toContain("?");
      await expect(page.locator("main"), route).toContainText(/does not confirm a meeting|不代表會面已獲確認|不代表已确认会面/);
    }
  });
});

test.describe("contact mailto", () => {
  test("no locale can report a sent, booked or registered enquiry", async ({ page }) => {
    for (const route of pages) {
      await page.goto(route);
      await expect(page.locator("form"), route).toHaveCount(0);
      await expect(page.locator("main a[href='mailto:business@fimmick.com']").first(), route).toBeVisible();
      await expect(page.locator("main"), route).toContainText(/does not confirm a meeting|不代表會面已獲確認|不代表已确认会面/);
    }
  });
});
