import { expect, test } from "@playwright/test";

/**
 * Hero film gate (Daphne §8.11 #2 / #2b). The no-play query is
 * (max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px).
 * 1280×800 is outside that query (width ≥ 1260 and height ≥ 744), so it may play.
 * 1259×800 and 1440×700 match it, so they stay on the end frame and never touch the played key.
 */

const KEY = "fimmick:hero-film:v1";

async function watchStorage(page: import("@playwright/test").Page) {
  await page.addInitScript((key) => {
    const touch = { gets: 0, sets: 0 };
    (window as unknown as { __heroStorage: { gets: number; sets: number } }).__heroStorage = touch;
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (name: string) {
      if (name === key) touch.gets += 1;
      return get.call(this, name);
    };
    Storage.prototype.setItem = function (name: string, value: string) {
      if (name === key) touch.sets += 1;
      return set.call(this, name, value);
    };
  }, KEY);
}

async function filmRequests(page: import("@playwright/test").Page) {
  const urls: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/hero/c2-movie")) urls.push(req.url());
  });
  return urls;
}

test("1259x800 does not play and does not touch the played key", async ({ page }) => {
  await watchStorage(page);
  const urls = await filmRequests(page);
  await page.setViewportSize({ width: 1259, height: 800 });
  await page.goto("/en");
  await expect(page.locator("[data-c2-film]")).toHaveAttribute("data-c2-film", "static");
  const stored = await page.evaluate((key) => {
    const touch = (window as unknown as { __heroStorage: { gets: number; sets: number } }).__heroStorage;
    const before = { ...touch };
    return { before, value: localStorage.getItem(key) };
  }, KEY);
  expect(stored.before).toEqual({ gets: 0, sets: 0 });
  expect(stored.value).toBeNull();
  expect(urls).toEqual([]);
  await expect(page.locator(".c2-film__video")).toHaveCount(0);
});

test("1440x700 does not play and does not touch the played key", async ({ page }) => {
  await watchStorage(page);
  const urls = await filmRequests(page);
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto("/en");
  await expect(page.locator("[data-c2-film]")).toHaveAttribute("data-c2-film", "static");
  const stored = await page.evaluate((key) => {
    const touch = (window as unknown as { __heroStorage: { gets: number; sets: number } }).__heroStorage;
    const before = { ...touch };
    return { before, value: localStorage.getItem(key) };
  }, KEY);
  expect(stored.before).toEqual({ gets: 0, sets: 0 });
  expect(stored.value).toBeNull();
  expect(urls).toEqual([]);
  await expect(page.locator(".c2-film__video")).toHaveCount(0);
});

test("1280x800 can play: it is at least 1260 wide and 744 high", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en");
  await expect(page.locator("[data-c2-film]")).toHaveAttribute("data-c2-film", "playing", { timeout: 8_000 });
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe("played");
  await expect(page.locator(".c2-film__video")).toHaveCount(1);
});

test("1440x900 can play and keeps controls 24px clear of the scene slot", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  await expect(page.locator("[data-c2-film]")).toHaveAttribute("data-c2-film", "playing", { timeout: 8_000 });
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe("played");
  await expect(page.getByRole("button", { name: "Pause animation" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip animation" })).toBeVisible();
  const gap = await page.evaluate(() => {
    const slot = document.querySelector(".c2-slot")!.getBoundingClientRect();
    const buttons = [...document.querySelectorAll(".c2-controls button")].map((b) => b.getBoundingClientRect());
    const distance = (a: DOMRect, b: DOMRect) => {
      const dx = Math.max(a.left - b.right, b.left - a.right, 0);
      const dy = Math.max(a.top - b.bottom, b.top - a.bottom, 0);
      return Math.hypot(dx, dy);
    };
    return Math.min(...buttons.map((b) => distance(slot, b)));
  });
  expect(gap).toBeGreaterThanOrEqual(24);
});

test("390x844 can play", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/zh-hant");
  await expect(page.locator("[data-c2-film]")).toHaveAttribute("data-c2-film", "playing", { timeout: 8_000 });
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe("played");
  await expect(page.locator(".c2-film__video")).toHaveAttribute("src", /c2-movie-390x844/);
  await expect(page.getByRole("button", { name: "暫停動畫" })).toBeVisible();
});

test("reduced motion stays on the end frame and records the played key", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  await expect(page.locator("[data-c2-film]")).toHaveAttribute("data-c2-film", "static");
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe("played");
  await expect(page.locator(".c2-film__video")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Pause animation" })).toHaveCount(0);
});

test("english H1 is 56px at 390", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  await expect(page.locator("h1")).toHaveCSS("font-size", "56px");
});
