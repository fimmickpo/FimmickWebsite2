import { expect, test } from "@playwright/test";

/**
 * The light header stays. The black stage starts under it, with no overlap.
 * Desktop: the circle top and the particle ring around it sit in the first screen.
 * Mobile: the green rule (64×10) sits fully in the viewport.
 * The no-play query is unchanged: height under 744, or width 601–1259.98.
 */

test.describe("stage below the header", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
  ]) {
    test(`circle top and dot ring are visible at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/en");
      await page.evaluate(() => document.fonts.ready);
      const box = await page.evaluate(() => {
        const header = document.querySelector(".site-header")!.getBoundingClientRect();
        const stage = document.querySelector(".c2-stage")!.getBoundingClientRect();
        const circle = document.querySelector(".c2-circle")!.getBoundingClientRect();
        const rule = document.querySelector(".c2-rule")!.getBoundingClientRect();
        return {
          headerBottom: header.bottom,
          stageTop: stage.top,
          stageBottom: stage.bottom,
          circleTop: circle.top,
          circleBottom: circle.bottom,
          ruleWidth: rule.width,
          ruleHeight: rule.height,
          vh: window.innerHeight,
          plays: window.matchMedia("(max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px)").matches,
        };
      });
      expect(box.plays, "viewport is tall enough and wide enough to play").toBe(false);
      expect(box.stageTop).toBeGreaterThanOrEqual(box.headerBottom - 0.5);
      expect(box.stageBottom).toBeLessThanOrEqual(box.vh + 1);
      // The first particle ring sits about 11px outside the circle. Both arcs must be inside the stage and the viewport.
      expect(box.circleTop).toBeGreaterThanOrEqual(box.headerBottom);
      expect(box.circleTop - 12).toBeGreaterThanOrEqual(box.stageTop);
      expect(box.circleBottom + 12).toBeLessThanOrEqual(box.stageBottom);
      expect(box.circleTop).toBeLessThan(box.vh);
      expect(box.ruleWidth).toBe(120);
      expect(box.ruleHeight).toBe(16);
    });
  }

  test("green rule is fully visible at 390x844", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en");
    const box = await page.evaluate(() => {
      const header = document.querySelector(".site-header")!.getBoundingClientRect();
      const stage = document.querySelector(".c2-stage")!.getBoundingClientRect();
      const rule = document.querySelector(".c2-rule")!.getBoundingClientRect();
      return {
        headerBottom: header.bottom,
        stageTop: stage.top,
        stageBottom: stage.bottom,
        ruleTop: rule.top,
        ruleBottom: rule.bottom,
        ruleLeft: rule.left,
        ruleRight: rule.right,
        ruleWidth: rule.width,
        ruleHeight: rule.height,
        vh: window.innerHeight,
        vw: window.innerWidth,
        plays: window.matchMedia("(max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px)").matches,
      };
    });
    expect(box.plays, "390x844 is outside the no-play query").toBe(false);
    expect(box.stageTop).toBeGreaterThanOrEqual(box.headerBottom - 0.5);
    expect(box.stageBottom).toBeLessThanOrEqual(box.vh + 1);
    expect(box.ruleTop).toBeGreaterThanOrEqual(box.headerBottom);
    expect(box.ruleBottom).toBeLessThanOrEqual(box.vh);
    expect(box.ruleLeft).toBeGreaterThanOrEqual(0);
    expect(box.ruleRight).toBeLessThanOrEqual(box.vw);
    expect(box.ruleWidth).toBe(64);
    expect(box.ruleHeight).toBe(10);
  });
});

test("the film is framed to the stage below the header", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  await expect(page.locator("[data-c2-film]")).toHaveAttribute("data-c2-film", "playing", { timeout: 8_000 });
  const frame = await page.evaluate(() => {
    const header = document.querySelector(".site-header")!.getBoundingClientRect();
    const stage = document.querySelector(".c2-stage")!.getBoundingClientRect();
    const canvas = document.querySelector(".c2-film__frame")!.getBoundingClientRect();
    return {
      headerBottom: header.bottom,
      stageTop: stage.top,
      stageBottom: stage.bottom,
      canvasTop: canvas.top,
      canvasBottom: canvas.bottom,
      canvasLeft: canvas.left,
      canvasRight: canvas.right,
      stageLeft: stage.left,
      stageRight: stage.right,
    };
  });
  expect(frame.canvasTop).toBeGreaterThanOrEqual(frame.headerBottom - 0.5);
  expect(Math.abs(frame.canvasTop - frame.stageTop)).toBeLessThanOrEqual(1);
  expect(Math.abs(frame.canvasBottom - frame.stageBottom)).toBeLessThanOrEqual(1);
  expect(Math.abs(frame.canvasLeft - frame.stageLeft)).toBeLessThanOrEqual(1);
  expect(Math.abs(frame.canvasRight - frame.stageRight)).toBeLessThanOrEqual(1);
});

test("no light-background text or link is #EB008B", async ({ page }) => {
  const paths = [
    "/en",
    "/zh-hant",
    "/zh-hans",
    "/en/platform",
    "/en/services",
    "/en/solutions/content-production",
    "/en/industries",
    "/en/case-studies/real-estate-sales-follow-up",
    "/en/contact",
    "/en/about",
    "/en/knowledge-hub",
    "/en/products",
    "/en/resources",
    "/zh-hant/services",
  ];
  const found: string[] = [];
  for (const path of paths) {
    await page.goto(path);
    const hits = await page.evaluate(() => {
      const magenta = "rgb(235, 0, 139)";
      const lightBehind = (el: Element) => {
        let node: Element | null = el;
        while (node) {
          if (node.closest(".c2-stage, .chapter-night, .section--night, .site-footer, .closing")) return false;
          const bg = getComputedStyle(node).backgroundColor;
          const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (m && (m[4] === undefined || Number(m[4]) > 0.85)) {
            const r = Number(m[1]);
            const g = Number(m[2]);
            const b = Number(m[3]);
            const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            if (lum >= 140) return true;
            if (lum <= 60) return false;
          }
          node = node.parentElement;
        }
        return true;
      };
      const out: string[] = [];
      for (const el of document.querySelectorAll("a, button, p, span, em, strong, h1, h2, h3, h4, li, label, small, dt, dd, figcaption, summary, cite")) {
        if (!(el instanceof HTMLElement)) continue;
        if (!el.textContent?.trim()) continue;
        if (el.closest(".c2-stage")) continue;
        if (getComputedStyle(el).color !== magenta) continue;
        if (!lightBehind(el)) continue;
        const id = el.id ? `#${el.id}` : "";
        out.push(`${el.tagName.toLowerCase()}${id}.${[...el.classList].slice(0, 3).join(".")}`);
      }
      return out;
    });
    for (const hit of hits) found.push(`${path} ${hit}`);
  }
  expect(found).toEqual([]);
});
