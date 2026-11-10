import { expect, test } from "@playwright/test";

/**
 * At 390px the catalog desktop language nav is hidden and the mobile drawer
 * opens only from a script. The 404 document carries its own three-locale
 * nav, visible only while scripting is off. Ordinary pages do not.
 */
const probes: Array<[string, Array<[string, string]>]> = [
  ["/zh-hant/platform/nope", [["EN", "/en/platform/nope"], ["繁", "/zh-hant/platform/nope"], ["简", "/zh-hans/platform/nope"]]],
  ["/zh-hant/knowledge-hub/nope", [["EN", "/en/knowledge-hub/nope"], ["繁", "/zh-hant/knowledge-hub/nope"], ["简", "/zh-hans/knowledge-hub/nope"]]],
  ["/zh-hans/nope", [["EN", "/en/nope"], ["繁", "/zh-hant/nope"], ["简", "/zh-hans/nope"]]],
  ["/en/nope", [["EN", "/en/nope"], ["繁", "/zh-hant/nope"], ["简", "/zh-hans/nope"]]],
  ["/en/services/not-a-service", [["EN", "/en/services/not-a-service"], ["繁", "/zh-hant/services/not-a-service"], ["简", "/zh-hans/services/not-a-service"]]],
  ["/totally-unknown", [["EN", "/en"], ["繁", "/zh-hant"], ["简", "/zh-hans"]]],
  ["/x", [["EN", "/en"], ["繁", "/zh-hant"], ["简", "/zh-hans"]]],
];

test.describe("404 language nav at 390px without JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  for (const [path, links] of probes) {
    test(`${path} shows three operable locale links`, async ({ page }) => {
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(404);
      const nav = page.locator("nav.nf-lang");
      await expect(nav).toBeVisible();
      expect(await nav.evaluate((el) => el.closest("template, script, style"))).toBeNull();
      const anchors = nav.locator("a");
      await expect(anchors).toHaveCount(3);
      for (const [text, href] of links) {
        const link = nav.getByRole("link", { name: text, exact: true });
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute("href", href);
        const box = await link.boundingBox();
        expect(box && box.width >= 44 && box.height >= 44).toBe(true);
        const hit = await link.evaluate((el) => {
          const r = el.getBoundingClientRect();
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return top === el || el.contains(top);
        });
        expect(hit).toBe(true);
      }
      const fonts = await page.evaluate(() => {
        const family = (selector: string) => getComputedStyle(document.querySelector(selector)!).fontFamily;
        return {
          body: family("body"),
          h1: family("h1"),
          nav: family("nav.nf-lang"),
          variable: getComputedStyle(document.documentElement).getPropertyValue("--font-roboto").trim(),
        };
      });
      expect(fonts.variable).toBe("Roboto");
      for (const family of [fonts.body, fonts.h1, fonts.nav]) {
        expect(family).not.toContain("Times New Roman");
        expect(family.toLowerCase()).toContain("sans-serif");
      }
      for (const [text, href] of links) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        const link = page.locator("nav.nf-lang").getByRole("link", { name: text, exact: true });
        const [landing] = await Promise.all([
          page.waitForNavigation({ waitUntil: "domcontentloaded" }),
          link.click(),
        ]);
        expect(new URL(page.url()).pathname).toBe(href);
        const home = href === "/en" || href === "/zh-hant" || href === "/zh-hans";
        expect(landing?.status()).toBe(home ? 200 : 404);
        const lang = href.startsWith("/zh-hant") ? "zh-Hant-HK" : href.startsWith("/zh-hans") ? "zh-Hans" : "en";
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
      }
    });
  }

  test("an ordinary page does not gain the fallback nav", async ({ page }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    await expect(page.locator("nav.nf-lang")).toHaveCount(0);
    await expect(page.locator(".site-header")).toBeVisible();
  });
});
