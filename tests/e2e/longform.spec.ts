import { expect, test } from "@playwright/test";

// Long-form runs (product, solution and solutions-hub pages from the 1 Dec 2026 content) and the
// single-sheet pages (round 2). Layout: app/styles/v52-pages.css.

// Solution pages (7 Dec 2026) use the industry-page layout (components/v52/pages/SolutionLanding.tsx):
// pains beside how we help, the official products right under the line that introduces them, and no
// writer's note (a line naming a code path) on the page.
for (const path of ["/en/solutions/property", "/zh-hans/solutions/property"]) {
  test(`${path}: pains sit beside how we help, products follow their introduction, no writer's note`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    await expect(page.locator("main h1")).toHaveCount(1);
    const [pains, help] = await page.locator(".solution-landing-why > .io-card").evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect().toJSON()));
    expect(Math.abs(pains.top - help.top), "the two cards share a row").toBeLessThanOrEqual(2);
    expect(pains.right).toBeLessThanOrEqual(help.left);
    const cards = page.locator("main .section--surface .related-grid > .card:has(h3 > a)");
    expect(await cards.count()).toBeGreaterThanOrEqual(3);
    await expect(cards.filter({ hasText: "AI Ops" })).toHaveCount(1);
    expect(await page.locator("main").innerText()).not.toMatch(/`|\/products\/ai-ops/);
  });
}

// Solutions hub redesign (6 Dec 2026): the long run became four sections (why, by role, by industry, by
// team) of cards. Styles: .v52-solutions in app/styles/v52-pages.css.
for (const path of ["/en/solutions", "/zh-hant/solutions"]) {
  test(`${path}: pains beside how we help, and industry and team entries as a card grid`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    await expect(page.locator(".v52-solutions .sol-segs")).toHaveCount(2);
    const [pains, help] = await page.locator(".v52-solutions .why-grid > div").evaluateAll((ds) => ds.map((d) => d.getBoundingClientRect().toJSON()));
    expect(Math.abs(pains.top - help.top)).toBeLessThanOrEqual(1);
    expect(help.left).toBeGreaterThan(pains.right - 1);
    // industry cards: several to a row, none overlapping
    const cards = await page.locator(".v52-solutions .sol-segs").first().locator(".seg-card").evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect().toJSON()));
    expect(cards.length).toBeGreaterThan(3);
    expect(Math.abs(cards[1].top - cards[0].top)).toBeLessThanOrEqual(1);
    expect(cards[1].left).toBeGreaterThan(cards[0].right - 1);
    // scenario anchors that other pages link to stay on the page
    for (const id of ["scenario-retail", "scenario-hospitality", "scenario-fnb", "scenario-buying"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const stacked = await page.locator(".v52-solutions .sol-segs").first().locator(".seg-card").evaluateAll((cs) => cs.slice(0, 3).map((c) => c.getBoundingClientRect().top));
    expect(stacked[1]).toBeGreaterThan(stacked[0]);
    expect(stacked[2]).toBeGreaterThan(stacked[1]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  });
}

// Products redesign (2 Dec 2026, app/styles/products.css).
for (const path of ["/en/products/aip", "/zh-hant/products/geo", "/zh-hans/products/ad-copilot"]) {
  test(`${path}: numbered steps run across the row at 1440px and down a rail on phones`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const steps = page.locator("#p-how .step");
    const n = await steps.count();
    expect(n).toBeGreaterThan(1);
    const boxes = await steps.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
    for (let i = 1; i < n; i++) {
      expect(Math.abs(boxes[i].top - boxes[0].top), `step ${i + 1} on the first step's row`).toBeLessThanOrEqual(1);
      expect(boxes[i].left).toBeGreaterThan(boxes[i - 1].right - 1);
    }
    expect(await steps.first().evaluate((li) => getComputedStyle(li).borderTopWidth)).toBe("0px");
    expect(await steps.first().evaluate((li) => getComputedStyle(li, "::before").content)).toMatch(/counter|0?1/);
    // hero: the copy beside the brand plate, or the loop or approved screen that replaces it (visual layer)
    const h1 = await page.locator("main h1").boundingBox();
    const plate = await page.locator("main > div > section:first-child :is(img.infographic, .vl-hero-visual)").boundingBox();
    expect(plate!.x).toBeGreaterThan(h1!.x + h1!.width - 1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const stacked = await page.locator("#p-how .step").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    for (let i = 1; i < stacked.length; i++) expect(stacked[i]).toBeGreaterThan(stacked[i - 1]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  });
}

test("the products hub shows the twelve v5.3 cards and category filters", async ({ page }) => {
  for (const locale of ["en", "zh-hant", "zh-hans"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${locale}/products`);
    await expect(page.locator(".v53-hub .pcard")).toHaveCount(12);
    await expect(page.locator(".v53-hub .pcard .gfx")).toHaveCount(12);
    await expect(page.locator("body")).not.toContainText("whatsapp-aigc");
    const all = locale === "en" ? "All 12 products" : locale === "zh-hant" ? "全部 12 項產品" : "全部 12 项产品";
    await expect(page.getByRole("button", { name: all })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: locale === "en" ? "Leads & Growth" : locale === "zh-hant" ? "客源與增長" : "客源与增长" }).click();
    await expect(page.locator(".v53-hub .pcard")).toHaveCount(4);
    await page.getByRole("button", { name: all }).click();
    await expect(page.locator(".v53-hub .pcard")).toHaveCount(12);
    const jumps = page.locator("main .ptags a.ptag");
    await expect(jumps).toHaveCount(6);
    for (const a of await jumps.all()) await expect(page.locator((await a.getAttribute("href"))!)).toHaveCount(1);
    const card = page.locator(".v53-hub .pcard").first();
    await card.scrollIntoViewIfNeeded();
    await card.locator("a").click();
    await expect(page).toHaveURL(/\/products\/geo$/);
  }
});

test("hub product links read as product names, not paths", async ({ page }) => {
  for (const path of ["/en/solutions", "/zh-hant/solutions"]) {
    await page.goto(path);
    const texts = await page.locator("main a[href*='/products/']").allInnerTexts();
    expect(texts.length).toBeGreaterThan(0);
    for (const t of texts) expect(t.trim()).not.toMatch(/^\//);
  }
});

// Round 2 (single-sheet pages: about, contact, partners, seminars, scan, /cases/*).

const SHEETS = ["/about", "/partners", "/scan", "/contact", "/seminars", "/cases/property", "/cases/food-and-beverage", "/cases/hospitality", "/cases/education"];

for (const locale of ["zh-hant", "zh-hans"]) {
  test(`${locale}: single-sheet headlines never start a line with punctuation or overflow`, async ({ page }) => {
    for (const width of [320, 390, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of SHEETS) {
        await page.goto(`/${locale}${path}`);
        const { lines, overflow } = await page.locator("main h1").first().evaluate((h) => {
          const rows = new Map<number, string>();
          const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
            for (let i = 0; i < n.length; i++) {
              const r = document.createRange();
              r.setStart(n, i);
              r.setEnd(n, i + 1);
              const rect = r.getClientRects()[0];
              if (rect) rows.set(Math.round(rect.top), (rows.get(Math.round(rect.top)) ?? "") + n.data[i]);
            }
          }
          return { lines: [...rows.values()].map((s) => s.trim()).filter(Boolean), overflow: h.scrollWidth - h.clientWidth };
        });
        for (const line of lines) expect(line, `${locale}${path} at ${width}px: ${JSON.stringify(lines)}`).not.toMatch(/^[\p{P}\s]+$/u);
        expect(overflow, `${locale}${path} at ${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });
}

test("zh-Hans case pages print no Markdown asterisks and no empty headings", async ({ page }) => {
  for (const path of ["/zh-hans/cases/property", "/zh-hans/scan"]) {
    await page.goto(path);
    await expect(page.locator("main")).not.toContainText("*");
    const empty = await page.locator("main section").evaluateAll((secs) =>
      secs.filter((s) => getComputedStyle(s).display !== "none" && s.querySelector("h2") && !(s.textContent ?? "").replace(s.querySelector("h2")!.textContent ?? "", "").trim()).length,
    );
    expect(empty).toBe(0);
  }
});

test("scan offers the free scanner and keeps the consultation form in every locale", async ({ page }) => {
  for (const locale of ["en", "zh-hant", "zh-hans"]) {
    await page.goto(`/${locale}/scan`);
    await expect(page.locator("#geo-scan-form")).toBeVisible();
    await expect(page.locator("#geo-scan-url")).toHaveAttribute("type", "url");
    await expect(page.locator(".sec .hero-ctas a[href='#geo-scan']")).toBeVisible();
    await expect(page.locator(".sec .hero-ctas a[href='#results-call']")).toBeVisible();
    await expect(page.locator("main [disabled], main [aria-disabled='true']")).toHaveCount(0);
    await expect(page.locator("#scan-lead[action='/api/scan']")).toBeVisible();
  }
});

test("single-sheet sections set the heading beside its content at 1440px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ["/en/about", "/en/cases/property", "/zh-hans/about"]) {
    await page.goto(path);
    const pairs = await page.locator("main section.prod-sec, main .tess-body>.sec+.sec").evaluateAll((secs) =>
      secs
        .filter((s) => getComputedStyle(s).display !== "none")
        .map((s) => {
          const h = (s.querySelector(":scope>h2") ?? s.querySelector(":scope>.container>.sec-head"))!;
          const next = h.nextElementSibling;
          return next ? { h: h.getBoundingClientRect().right, n: next.getBoundingClientRect().left } : null;
        })
        .filter(Boolean),
    );
    expect(pairs.length, path).toBeGreaterThan(1);
    for (const p of pairs) expect(p!.h, path).toBeLessThanOrEqual(p!.n);
  }
});
