import { expect, test } from "@playwright/test";

// Long-form runs (product, solution and solutions-hub pages from the 1 Dec 2026 content) and the
// infographic frames. Layout: app/styles/v52-pages.css; frames: components/v52/pages/ContentTree.tsx.

const RUN = ".v52-page :is(.sec,.prod-sec)>.container:has(>h2~h2)";

for (const path of ["/en/products/aip", "/zh-hant/products/geo", "/en/solutions", "/en/solutions/property"]) {
  test(`${path}: each heading starts level with its content at 1440px, and headings never overlap`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const rows = await page.locator(RUN).first().evaluate((run) => {
      const out: { h2: DOMRect; next: DOMRect }[] = [];
      for (const h2 of run.querySelectorAll(":scope>h2")) {
        const next = h2.nextElementSibling;
        if (next) out.push({ h2: h2.getBoundingClientRect().toJSON(), next: next.getBoundingClientRect().toJSON() });
      }
      return out;
    });
    expect(rows.length).toBeGreaterThan(1);
    for (const [i, { h2, next }] of rows.entries()) {
      expect(Math.abs(h2.top - next.top), `heading ${i + 1} vs its content`).toBeLessThanOrEqual(2);
      expect(h2.right, `heading ${i + 1} stays in the label column`).toBeLessThanOrEqual(next.left);
      if (i > 0) expect(h2.top, `heading ${i + 1} below heading ${i}`).toBeGreaterThanOrEqual(rows[i - 1].h2.bottom);
    }
    // Scrolled: the headings are not sticky, so none can pile up over another.
    await page.mouse.wheel(0, 1500);
    const positions = await page.locator(`${RUN}>h2`).evaluateAll((hs) => hs.map((h) => getComputedStyle(h).position));
    expect(positions.every((p) => p !== "sticky" && p !== "fixed")).toBe(true);
  });
}

test("product pages number the steps and keep the run in one column on phones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/products/aip");
  const steps = page.locator(".v52-product .prod-sec>.container>.bul:nth-of-type(2)>li");
  expect(await steps.count()).toBeGreaterThan(1);
  expect(await steps.first().evaluate((li) => getComputedStyle(li, "::before").content)).toMatch(/counter|0?1/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
});

test("an infographic links to its own file and says so while it is too narrow to read", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  const frames = page.locator("main a.infographic-frame");
  expect(await frames.count()).toBeGreaterThan(0);
  for (const frame of await frames.all()) {
    const src = await frame.locator("img.infographic").getAttribute("src");
    await expect(frame).toHaveAttribute("href", src!);
    await frame.scrollIntoViewIfNeeded();
    await expect(frame.locator(".infographic-open")).toBeVisible();
  }
  // Declared size matches the file, so the frame does not jump when the SVG arrives.
  for (const img of await page.locator("main img.infographic").all()) {
    const [w, h, nw, nh] = await img.evaluate(async (el: HTMLImageElement) => {
      if (!el.complete) await new Promise((r) => el.addEventListener("load", r, { once: true }));
      return [+el.getAttribute("width")!, +el.getAttribute("height")!, el.naturalWidth, el.naturalHeight];
    });
    expect(Math.abs(w / h - nw / nh)).toBeLessThan(0.01);
  }
});

test("a wide infographic hides the cue", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/solutions");
  const frame = page.locator("main a.infographic-frame").first();
  await frame.scrollIntoViewIfNeeded();
  expect((await frame.boundingBox())!.width).toBeGreaterThanOrEqual(900);
  await expect(frame.locator(".infographic-open")).toBeHidden();
});

test("hub product links read as product names, not paths", async ({ page }) => {
  for (const path of ["/en/solutions", "/zh-hant/solutions"]) {
    await page.goto(path);
    const texts = await page.locator("main a[href*='/products/']").allInnerTexts();
    expect(texts.length).toBeGreaterThan(0);
    for (const t of texts) expect(t.trim()).not.toMatch(/^\//);
  }
});
