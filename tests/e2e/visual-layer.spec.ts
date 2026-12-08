import { expect, test, type Page } from "@playwright/test";

/**
 * Product loops (components/v52/media): poster first, one plays at a time, never against the visitor.
 * These need the loops wired onto /en (the home page), so they run once that wiring is in.
 */
const LOOP_FILES = /\/media\/product-loops\/.*\.(webm|mp4)/;

const firstLoop = (page: Page) => page.locator("[data-loop]").first();

async function scrollToLoop(page: Page, index = 0) {
  await page.locator("[data-loop]").nth(index).evaluate((el) => el.scrollIntoView({ block: "center" }));
}

const isPaused = (page: Page, index = 0) =>
  page.locator("[data-loop] video").nth(index).evaluate((v) => (v as HTMLVideoElement).paused);

test("a loop below the fold loads only its poster until scrolled to", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (LOOP_FILES.test(r.url())) requests.push(r.url());
  });
  await page.goto("/en");
  await expect(firstLoop(page)).toBeAttached();
  await page.waitForTimeout(1000);
  expect(requests).toHaveLength(0);

  await scrollToLoop(page);
  await expect.poll(() => isPaused(page)).toBe(false);
  expect(requests.length).toBeGreaterThanOrEqual(1);
});

test("a refused play leaves the poster and a Play button", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("NotAllowedError"));
  });
  await page.goto("/en");
  await scrollToLoop(page);
  await page.waitForTimeout(800);
  const btn = firstLoop(page).locator(".vl-loop__btn");
  await expect(btn).toHaveText("Play");
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await expect(firstLoop(page).locator(".vl-loop__poster")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a paused loop stays paused after scrolling away and back", async ({ page }) => {
  await page.goto("/en");
  await scrollToLoop(page);
  await expect.poll(() => isPaused(page)).toBe(false);

  await firstLoop(page).locator(".vl-loop__btn").click();
  await expect.poll(() => isPaused(page)).toBe(true);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await scrollToLoop(page);
  await page.waitForTimeout(800);
  expect(await isPaused(page)).toBe(true);
  await expect(firstLoop(page).locator(".vl-loop__btn")).toHaveText("Play");
});

test("hiding the tab pauses the playing loop", async ({ page }) => {
  await page.goto("/en");
  await scrollToLoop(page);
  await expect.poll(() => isPaused(page)).toBe(false);

  const setHidden = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);

  await setHidden(true);
  await expect.poll(() => isPaused(page)).toBe(true);
  await setHidden(false);
  await expect.poll(() => isPaused(page)).toBe(false);
});

test("only one loop plays at once, and a visitor's Play wins", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 2400 });
  await page.goto("/en");
  const loops = page.locator("[data-loop]");
  await expect.poll(() => loops.count()).toBeGreaterThanOrEqual(2);
  await scrollToLoop(page, 0);
  const playingIndexes = () =>
    page.locator("[data-loop] video").evaluateAll((vs) => vs.flatMap((v, i) => ((v as HTMLVideoElement).paused ? [] : [i])));
  await expect.poll(async () => (await playingIndexes()).length).toBe(1);

  const other = (await playingIndexes())[0] === 0 ? 1 : 0;
  await loops.nth(other).locator(".vl-loop__btn").click();
  await expect.poll(playingIndexes).toEqual([other]);
  await page.waitForTimeout(800);
  expect(await playingIndexes()).toEqual([other]);
});

test("with reduced motion no loop plays", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const count = await page.locator("[data-loop]").count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    await scrollToLoop(page, i);
    await page.waitForTimeout(500);
  }
  const playing = await page
    .locator("[data-loop] video")
    .evaluateAll((vs) => vs.filter((v) => !(v as HTMLVideoElement).paused).length);
  expect(playing).toBe(0);
});

test("the pause button is reachable by keyboard", async ({ page }) => {
  await page.goto("/en");
  let reached = false;
  for (let i = 0; i < 120 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() => document.activeElement?.classList.contains("vl-loop__btn") ?? false);
  }
  expect(reached).toBe(true);
});
