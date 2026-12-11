import { expect, test } from "@playwright/test";

/**
 * Contact (audit fix 2, decided 21 Nov 2026): "Book a 20-minute call" is an on-site request form
 * (#book, POST /api/contact) in every locale, and the email address stays as the secondary option.
 * Nothing says a meeting is confirmed: the page copy and the sent message both say it is not.
 */
const pages = ["/en/contact", "/zh-hant/contact", "/zh-hans/contact"];
const NOT_CONFIRMED = /does not confirm a meeting|不代表會面已獲確認|不代表已确认会面/;

test.describe("contact booking form without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every locale offers the form and business@, and the form posts to /api/contact", async ({ page }) => {
    for (const route of pages) {
      await page.goto(route);
      await expect(page.locator(".contact-intents a[href='mailto:business@fimmick.com']"), route).toBeVisible();
      const form = page.locator("form#book");
      await expect(form, route).toHaveAttribute("action", "/api/contact");
      await expect(form, route).toHaveAttribute("method", "post");
      await expect(page.locator("#book-sent"), route).toBeHidden();
      await expect(page.locator("main"), route).toContainText(NOT_CONFIRMED);
    }
  });

  test("a sent request comes back to #book-sent, and the message does not confirm a meeting", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Playwright cannot fulfil a 303 in WebKit");
    await page.route("**/api/contact", (route) => route.fulfill({ status: 303, headers: { location: "/en/contact#book-sent" } }));
    await page.goto("/en/contact");
    await page.fill("#book-name", "Test Person");
    await page.fill("#book-email", "test@example.com");
    await page.fill("#book-company", "Example Ltd");
    await page.check("form#book input[name='consent_contact']", { force: true });
    await Promise.all([page.waitForURL(/#book-sent$/), page.click("form#book button[type='submit']", { force: true })]);
    await expect(page.locator("#book-sent")).toBeVisible();
    await expect(page.locator("#book-sent")).toContainText(NOT_CONFIRMED);
  });
});

test.describe("contact booking form", () => {
  test("every booking button on a page leads to the form, not to mailto:", async ({ page }) => {
    for (const route of ["/en", "/zh-hant/products/geo", "/zh-hans/services"]) {
      await page.goto(route);
      const mailtoBooking = await page.locator("a[href^='mailto:']").evaluateAll((links) =>
        links.filter((a) => /Book a 20-minute consultation|Book a 20-minute call|預約 20 分鐘諮詢|预约 20 分钟咨询/.test(a.textContent ?? "")).length,
      );
      expect(mailtoBooking, route).toBe(0);
      expect(await page.locator("a[href$='/contact#book']").count(), route).toBeGreaterThan(0);
    }
  });

  test("a failed request shows the error with the email fallback, never a sent message", async ({ page }) => {
    await page.route("**/api/contact", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ ok: false, error: "unconfigured" }) }));
    await page.goto("/zh-hant/contact");
    await page.fill("#book-name", "測試");
    await page.fill("#book-email", "test@example.com");
    await page.fill("#book-company", "測試公司");
    await page.check("form#book input[name='consent_contact']");
    await page.click("form#book button[type='submit']");
    await expect(page.locator("#book-error")).toBeVisible();
    await expect(page.locator("#book-error a[href='mailto:business@fimmick.com']")).toBeVisible();
    await expect(page.locator("#book-sent")).toBeHidden();
  });
});
