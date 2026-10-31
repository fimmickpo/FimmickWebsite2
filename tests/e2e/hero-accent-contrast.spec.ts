import { expect, test } from "@playwright/test";

/**
 * Hero accent text on the light hero must stay at least 4.5:1.
 * English reaches 64px at 1280; Chinese reaches 64px at 1600. Both used to
 * switch the whole phrase to #EB008B (3.92:1 on #F5F5F4).
 */

const cases = [
  { path: "/en", width: 1280 },
  { path: "/en", width: 1600 },
  { path: "/zh-hant", width: 1280 },
  { path: "/zh-hant", width: 1600 },
  { path: "/zh-hans", width: 1280 },
  { path: "/zh-hans", width: 1600 },
] as const;

/** WCAG relative luminance contrast for two rgb triples. */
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
  test(`hero accent contrast at ${path} ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const measured = await page.locator("h1 em.accent").evaluate((el) => {
      const color = getComputedStyle(el).color;
      const token = getComputedStyle(document.documentElement).getPropertyValue("--magenta-700").trim();
      const bright = getComputedStyle(document.documentElement).getPropertyValue("--magenta").trim();
      return { text: el.textContent ?? "", color, token, bright };
    });
    const fg = measured.color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const onSurface = contrast(fg, [245, 245, 244]);
    const onWhite = contrast(fg, [255, 255, 255]);
    expect(measured.text.length, path).toBeGreaterThan(0);
    expect(measured.color, `${path} @ ${width} should use --magenta-700 (${measured.token}), not --magenta (${measured.bright})`).not.toBe("rgb(235, 0, 139)");
    expect(measured.color, path).toBe("rgb(196, 0, 122)");
    expect(onSurface, `${path} @ ${width} on #F5F5F4`).toBeGreaterThanOrEqual(4.5);
    expect(onWhite, `${path} @ ${width} on #FFFFFF`).toBeGreaterThanOrEqual(4.5);
  });
}
