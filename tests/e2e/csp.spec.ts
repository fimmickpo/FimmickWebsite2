import { expect, test } from "@playwright/test";

/**
 * R10: the enforced script policy (a per-page <meta> of inline-script hashes, scripts/v52/csp-meta.mjs)
 * blocks nothing the site needs. Any securitypolicyviolation on these pages, the 404 included, fails.
 */
test.describe("enforced script policy", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __csp: string[] }).__csp = [];
      document.addEventListener("securitypolicyviolation", (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
  });

  for (const path of ["/en", "/zh-hant", "/zh-hans/products/geo", "/en/contact", "/en/knowledge-hub", "/en/solutions"]) {
    test(`${path} carries a hash policy and violates nothing`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
      expect(policy).toMatch(/^script-src 'self' 'sha256-/);
      expect(policy).not.toContain("unsafe-inline");
      expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    });
  }

  test("the 404 page's menu works under its own policy", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const response = await page.goto("/en/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await page.locator(".hamburger").click();
    await expect(page.locator("#mm")).toHaveClass(/is-open/);
    await expect(page.locator(".hamburger")).toHaveAttribute("aria-expanded", "true");
    await page.locator("#mm .mm-close").click();
    await expect(page.locator("#mm")).not.toHaveClass(/is-open/);
    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
  });
});
