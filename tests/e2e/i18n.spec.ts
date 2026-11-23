import { expect, test, type Page } from "@playwright/test";
import * as OpenCC from "opencc-js";

/** Award pass 2, Phase 8.3: Simplified Chinese (fix plan 20). */

const toCn = OpenCC.Converter({ from: "hk", to: "cn" });

/** Text in the selected elements that is Traditional and not marked as another language. */
async function unmarkedTraditional(page: Page, selector: string) {
  const texts = await page.locator(selector).evaluateAll((els) =>
    els.filter((el) => !el.closest('[lang^="zh-Hant"], [lang="en"]')).map((el) => (el.textContent ?? "").trim()),
  );
  return texts.filter((t) => /[㐀-鿿]/.test(t) && toCn(t) !== t);
}

test("the Simplified homepage uses Tess wording, and Traditional chips stay marked", async ({ page }) => {
  await page.goto("/zh-hans");
  await expect(page.locator("h1")).toHaveText(/为 AI 时代而设的\s*AI 方案/);
  await expect(page.locator(".c2-hero")).toHaveAttribute("data-lang", "zh-hans");
  const unmarked = await page.locator("main").evaluate((main) => {
    const nodes = [...main.querySelectorAll("*")].filter((el) => !el.closest('[lang^="zh-Hant"], [lang="en"]'));
    return nodes.some((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && /[來們國說]/u.test(n.textContent ?? "")));
  });
  expect(unmarked).toBe(false);
});

test("the explainer defaults to the page's own caption track", async ({ page }) => {
  for (const [route, track] of [["/zh-hans/resources/videos", "zh-Hans"], ["/zh-hant/resources/videos", "zh-Hant-HK"]] as const) {
    await page.goto(route);
    await page.locator(".player__poster").click();
    await expect(page.locator(`video track[srclang='${track}']`), route).toHaveAttribute("default", "");
    await expect(page.locator("video track[default]"), route).toHaveCount(1);
  }
});

test("Simplified pages use the mainland words", async ({ page }) => {
  await page.goto("/zh-hans/contact");
  // The approved contact intro (23 Nov 2026) uses the mainland 邮件, not 电邮.
  await expect(page.locator("main")).toContainText("想以邮件联络？请写信至 business@fimmick.com");
  expect(await page.locator("main").innerText()).not.toContain("电邮");
  await page.goto("/zh-hans/resources/videos");
  await expect(page.locator("main")).toContainText("视频");
});

test("Simplified listings mark the Traditional originals they show", async ({ page }) => {
  for (const route of ["/zh-hans/knowledge-hub/category/Instagram", "/zh-hans/knowledge-hub/category/Events", "/zh-hans/knowledge-hub", "/zh-hans/resources"]) {
    await page.goto(route);
    expect(await unmarkedTraditional(page, ".card h2, .card p"), route).toEqual([]);
  }
  await page.goto("/zh-hans/knowledge-hub/category/Instagram");
  expect(await page.locator('.card h2[lang="zh-Hant-HK"]').count()).toBeGreaterThan(0);
  expect(await page.locator(".card .card-meta").allInnerTexts()).not.toContain(expect.stringContaining("英文原文"));
});
