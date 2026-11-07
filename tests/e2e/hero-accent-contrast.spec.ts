import { expect, test } from "@playwright/test";

/**
 * The locked hero headline must stay at least 4.5:1 against the hero background.
 */

const cases = [
  { path: "/en", width: 1280 },
  { path: "/zh-hant", width: 1280 },
  { path: "/zh-hans", width: 1600 },
] as const;

function contrast(fg: number[], bg: number[]) {
  const channel = (c: number) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  const lum = (rgb: number[]) => 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

for (const { path, width } of cases) {
  test(`hero headline contrast at ${path} ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const measured = await page.locator(".c2-hero h1").evaluate((el) => {
      const color = getComputedStyle(el).color;
      const bg = getComputedStyle(el).backgroundColor;
      const parent = getComputedStyle(el.parentElement!).backgroundColor;
      return { color, bg: bg === "rgba(0, 0, 0, 0)" ? parent : bg };
    });
    const fg = measured.color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const bg = (measured.bg.match(/[\d.]+/g) ?? ["255", "255", "255"]).slice(0, 3).map(Number);
    expect(contrast(fg, bg), `${path} ${measured.color} on ${measured.bg}`).toBeGreaterThanOrEqual(4.5);
  });
}
