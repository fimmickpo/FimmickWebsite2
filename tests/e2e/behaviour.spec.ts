import { expect, test, type Page } from "@playwright/test";

/** Award pass 2, Phase 9, updated for the locked v5.2 hero and the five-item chrome. */

test.describe("language switch", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const traditional = (page: Page) => page.locator(".lang a[lang='zh-Hant']");

  test("keeps the hash, with and without a query", async ({ page }) => {
    await page.goto("/en/platform#how-it-works");
    await traditional(page).click();
    await expect(page).toHaveURL(/\/zh-hant\/platform#how-it-works$/);

    await page.goto("/en/contact?intent=service&service=seo-aeo#form");
    await traditional(page).click();
    await expect(page).toHaveURL(/\/zh-hant\/contact\?intent=service&service=seo-aeo#form$/);
  });

  test("modified clicks are left to the browser (new tab, window); a plain click navigates in place", async ({ page }) => {
    await page.goto("/en/contact?intent=service&service=seo-aeo");
    const link = traditional(page);
    await expect(link).toHaveAttribute("href", "/zh-hant/contact?intent=service&service=seo-aeo");
    const prevented = await link.evaluate(
      (a, variants) =>
        variants.map((init) => {
          let seen = false;
          window.addEventListener(
            "click",
            (e) => {
              seen = e.defaultPrevented;
              e.preventDefault();
            },
            { once: true },
          );
          a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));
          return seen;
        }),
      [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, {}],
    );
    expect(prevented).toEqual([false, false, false, false, true]);
    await expect(page).toHaveURL(/\/zh-hant\/contact\?intent=service&service=seo-aeo$/);
  });
});

test.describe("locked hero", () => {
  test("reduced motion does not play the film, and the consultation link stays", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en");
    // The locked headline breaks with <br> and no text space, so textContent is "Solutionsfor".
    await expect(page.locator(".c2-hero h1")).toHaveText(/AI Solutions\s*for the AI Age/);
    await expect(page.locator(".c2-hero a[href^='mailto:business@fimmick.com']")).toBeVisible();
    const video = page.locator(".c2-hero video");
    if (await video.count()) {
      expect(await video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
    }
  });

  test("the hero type is the locked face, not a webfont from Google", async ({ page }) => {
    await page.goto("/en");
    const family = await page.locator(".c2-hero h1").evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family).toMatch(/C2Roboto|Roboto/);
    expect(family).not.toMatch(/Instrument Serif/);
    await page.goto("/zh-hant");
    const zh = await page.locator(".c2-hero h1").evaluate((el) => getComputedStyle(el).fontFamily);
    expect(zh).toMatch(/C2TC|Noto/);
    expect(zh).not.toMatch(/Instrument Serif/);
  });
});
