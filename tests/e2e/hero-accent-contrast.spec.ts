import { expect, test } from "@playwright/test";

/**
 * The homepage hero is black. The first "AI" is #EB008B (--magenta), which is
 * 4.91:1 on #000. Light-background accents elsewhere stay --magenta-700.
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
      const token = getComputedStyle(document.documentElement).getPropertyValue("--magenta").trim();
      const button = getComputedStyle(document.documentElement).getPropertyValue("--magenta-700").trim();
      return { text: el.textContent ?? "", color, token, button };
    });
    const fg = measured.color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const onBlack = contrast(fg, [0, 0, 0]);
    expect(measured.text, path).toBe("AI");
    expect(measured.color, `${path} @ ${width} should use --magenta (${measured.token}) on #000`).toBe("rgb(235, 0, 139)");
    expect(measured.color, path).not.toBe("rgb(196, 0, 122)");
    expect(onBlack, `${path} @ ${width} on #000`).toBeGreaterThanOrEqual(4.5);
    expect(measured.button.toLowerCase()).toBe("#c4007a");
  });
}
