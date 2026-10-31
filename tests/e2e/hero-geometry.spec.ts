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

test("circle and slot sit on Elle's x ranges", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // x is set by width. Heights are the spec's own rows, where one is given.
  const rows = [
    { width: 1440, height: 900, circle: [810, 1410], slot: [860, 1360] },
    { width: 1366, height: 768, circle: [810, 1410], slot: [866, 1286] },
    { width: 1365, height: 800, circle: [810, 1409], slot: [865, 1285] },
    { width: 1326, height: 800, circle: [810, 1370], slot: [826, 1246] },
    { width: 1280, height: 800, circle: [764, 1324], slot: [780, 1200] },
    { width: 1200, height: 800, circle: [684, 1244], slot: [700, 1120] },
    { width: 1156, height: 800, circle: [640, 1200], slot: [656, 1076] },
    { width: 1100, height: 800, circle: [640, 1144], slot: [600, 1020] },
    { width: 1024, height: 640, circle: [640, 1068], slot: [524, 944] },
    { width: 390, height: 844, circle: [40, 540], slot: [20, 370] },
    { width: 375, height: 812, circle: [40, 540], slot: [20, 355] },
    { width: 320, height: 568, circle: [40, 540], slot: [20, 300] },
  ];
  const measured: string[] = [];
  for (const row of rows) {
    await page.setViewportSize({ width: row.width, height: row.height });
    await page.goto("/en");
    const box = await page.evaluate(() => {
      const circle = document.querySelector(".c2-circle")!.getBoundingClientRect();
      const slot = document.querySelector(".c2-slot")!.getBoundingClientRect();
      return { circle: [circle.left, circle.right], slot: [slot.left, slot.right] };
    });
    measured.push(`${row.width}: circle ${box.circle.map((n) => Math.round(n)).join("–")} slot ${box.slot.map((n) => Math.round(n)).join("–")}`);
    for (const [name, actual, expected] of [
      ["circle", box.circle, row.circle],
      ["slot", box.slot, row.slot],
    ] as const) {
      expect(Math.abs(actual[0] - expected[0]), `${row.width} ${name} x0 ${actual[0]} vs ${expected[0]}`).toBeLessThanOrEqual(1);
      expect(Math.abs(actual[1] - expected[1]), `${row.width} ${name} x1 ${actual[1]} vs ${expected[1]}`).toBeLessThanOrEqual(1);
    }
  }
  expect(measured.join("\n")).toContain("1280: circle 764–1324");
});

test.describe("stage controls stay off the copy", () => {
  const sizes = [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
    { width: 1024, height: 640 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ];
  const locales = ["/en", "/zh-hant", "/zh-hans"] as const;

  /** Scroll cue and film controls must stay 24px clear of every text box, the rule, Book and Scan. */
  async function tooClose(page: import("@playwright/test").Page) {
    return page.evaluate(() => {
      const stage = document.querySelector(".c2-stage");
      if (!stage) return [];
      const box = (el: Element) => {
        const b = el.getBoundingClientRect();
        return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom };
      };
      const shown = (el: Element | null): el is HTMLElement => {
        if (!(el instanceof HTMLElement)) return false;
        const s = getComputedStyle(el);
        const b = el.getBoundingClientRect();
        return s.display !== "none" && s.visibility !== "hidden" && b.width >= 1 && b.height >= 1;
      };
      const gap = (a: { x0: number; y0: number; x1: number; y1: number }, b: { x0: number; y0: number; x1: number; y1: number }) => {
        const dx = Math.max(a.x0 - b.x1, b.x0 - a.x1, 0);
        const dy = Math.max(a.y0 - b.y1, b.y0 - a.y1, 0);
        return Math.hypot(dx, dy);
      };
      const targets: { t: string; x0: number; y0: number; x1: number; y1: number; node: Node | null }[] = [];
      const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      while ((n = walker.nextNode())) {
        if (!n.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const q of range.getClientRects()) {
          if (q.width < 1 || q.height < 1) continue;
          targets.push({ t: n.textContent.trim().slice(0, 32), x0: q.left, y0: q.top, x1: q.right, y1: q.bottom, node: n });
        }
      }
      for (const sel of [".c2-rule", ".c2-btn", ".c2-scan"]) {
        const el = stage.querySelector(sel);
        if (!shown(el)) continue;
        const b = box(el);
        targets.push({ t: sel, ...b, node: el });
      }
      const hits: string[] = [];
      const controls = [document.querySelector(".c2-scroll"), ...document.querySelectorAll(".c2-controls button")];
      for (const el of controls) {
        if (!shown(el)) continue;
        const b = box(el);
        for (const t of targets) {
          if (t.node && el.contains(t.node)) continue;
          const space = gap(b, t);
          if (space < 24) hits.push(`${el.className || el.tagName} ${Math.round(space)}px from ${t.t}`);
        }
      }
      return hits;
    });
  }

  test("ended frame, every locale and listed viewport", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const found: string[] = [];
    for (const path of locales) {
      for (const size of sizes) {
        await page.setViewportSize(size);
        await page.goto(path);
        for (const hit of await tooClose(page)) found.push(`ended ${path} ${size.width}x${size.height} ${hit}`);
      }
    }
    expect(found).toEqual([]);
  });

  test("while the film is playing, every locale and listed viewport", async ({ page }) => {
    // Each load has to be allowed to start. A played key from the previous size would skip the film.
    await page.addInitScript(() => localStorage.removeItem("fimmick:hero-film:v1"));
    const found: string[] = [];
    for (const path of locales) {
      for (const size of sizes) {
        await page.setViewportSize(size);
        await page.goto(path);
        const film = page.locator("[data-c2-film]");
        if (await film.count()) await expect(film).not.toHaveAttribute("data-c2-film", "pending", { timeout: 8_000 });
        for (const hit of await tooClose(page)) found.push(`playing ${path} ${size.width}x${size.height} ${hit}`);
      }
    }
    expect(found).toEqual([]);
  });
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
