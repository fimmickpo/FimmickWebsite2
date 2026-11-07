import { expect, test } from "@playwright/test";

/** Award pass 2, Phase 4: footer, mega menu, contact disclosure, share images and the wide hero. */

test.describe("4.1 footer", () => {
  test("the footer names the consultation email, phone and legal links", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/platform");
    const footer = page.locator(".site-footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator("a[href^='mailto:business@fimmick.com']")).toBeVisible();
    await expect(footer.locator("a[href^='tel:']")).toBeVisible();
    for (const path of ["/privacy", "/terms", "/cookies"]) {
      const link = footer.locator(`a[href$='${path}']`);
      const box = await link.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    await expect(footer.locator("img")).toHaveCount(1);
  });

  test("two footer groups sit side by side at 390", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en/platform");
    await page.locator(".site-footer").scrollIntoViewIfNeeded();
    const lefts = await page.locator(".footer-grid > div").evaluateAll((cols) => [...new Set(cols.map((el) => Math.round(el.getBoundingClientRect().left)))]);
    expect(lefts.length).toBeGreaterThanOrEqual(2);
  });

  test("the footer does not publish partner logos", async ({ page }) => {
    await page.goto("/en/partners");
    await expect(page.locator("main")).toContainText("No partner names or logos");
    await expect(page.locator("main img")).toHaveCount(0);
  });

  test("footer links do not prefetch", async ({ page }) => {
    const prefetched: string[] = [];
    page.on("request", (req) => {
      if (!req.headers()["next-router-prefetch"]) return;
      const url = new URL(req.url());
      url.searchParams.delete("_rsc");
      prefetched.push(url.pathname + url.search);
    });
    await page.goto("/en/privacy");
    await page.waitForTimeout(1500);
    prefetched.length = 0;
    // Jump straight to the footer so nothing in between enters the viewport.
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForTimeout(2000);
    // Routes linked from the footer and nowhere else on the page.
    const footerOnly = await page.evaluate(() => {
      const paths = (selector: string) => new Set([...document.querySelectorAll<HTMLAnchorElement>(selector)].map((a) => a.pathname + a.search));
      // Mega-panel links stay hidden, so only the header's visible links can prefetch.
      const elsewhere = paths("main a[href], .utility-bar a[href], a.brand, .header-actions a[href]");
      return [...paths(".site-footer a[href]")].filter((p) => !elsewhere.has(p));
    });
    expect(prefetched.filter((p) => footerOnly.includes(p))).toEqual([]);
  });
});

test.describe("4.2 mega menu", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test("opens on click and Escape closes it", async ({ page }) => {
    await page.goto("/en");
    const trigger = page.locator(".nav-desktop .nav-link").first();
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("an open panel shows the product names", async ({ page }) => {
    await page.goto("/en");
    await page.locator(".nav-desktop .nav-link").first().click();
    await expect(page.getByRole("link", { name: "FIMMICK GEOAIMax OS" }).first()).toBeVisible();
    await expect(page.locator(".mega-scrim")).toHaveCount(0);
  });

  test("Tab out of the nav closes the panel", async ({ page }) => {
    await page.goto("/en");
    const last = page.locator(".nav-desktop button.nav-link").first();
    await last.click();
    await expect(last).toHaveAttribute("aria-expanded", "true");
    await page.locator(".nav-item.is-open a").last().focus();
    await page.keyboard.press("Tab");
    await expect(last).toHaveAttribute("aria-expanded", "false");
  });

  test("a link to the current page closes the panel", async ({ page }) => {
    await page.goto("/en/products");
    const trigger = page.locator(".nav-desktop .nav-link").first();
    await trigger.click();
    await page.locator(".nav-item.is-open a[href='/en/products']").first().click();
    await page.waitForTimeout(300);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("4.3 contact", () => {
  test("the disclosure has the FAQ indicator and the prepared email is a card in the body face", async ({ page }) => {
    await page.goto("/zh-hans/contact");
    const summary = page.locator("form summary").first();
    expect(await summary.evaluate((el) => getComputedStyle(el, "::after").content)).not.toMatch(/^(none|normal)$/);
    await expect(page.getByRole("button", { name: "改用邮件" })).toBeEnabled();
    await page.getByLabel(/^姓名/).fill("Test Person");
    await page.getByLabel(/^公司/).fill("Example Ltd");
    await page.getByLabel(/^工作邮件/).fill("test@example.com");
    await page.getByLabel(/你想改善哪项工作/).fill("Launch content approvals");
    await page.getByRole("button", { name: "改用邮件" }).click();
    const preview = page.locator(".email-preview");
    await expect(preview).toBeVisible();
    expect(await preview.evaluate((el) => getComputedStyle(el).fontFamily)).not.toMatch(/mono/i);
    await expect(page.locator(".email-handoff").getByRole("button", { name: /复制/ })).toBeVisible();
  });

  test("an office without an address has no empty line", async ({ page }) => {
    await page.goto("/zh-hans/contact");
    const office = page.locator(".office", { hasText: "新加坡" });
    const gap = await office.evaluate((el) => {
      const name = el.querySelector("strong")!.getBoundingClientRect();
      const link = el.querySelector("a")!.getBoundingClientRect();
      return Math.round(link.top - name.bottom);
    });
    expect(gap).toBeLessThan(8);
  });
});

/** Width and height from a PNG's IHDR chunk. */
function pngSize(body: Buffer) {
  expect(body.subarray(1, 4).toString()).toBe("PNG");
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

test.describe("4.4 share images", () => {
  for (const path of ["/en/opengraph-image", "/zh-hant/case-studies/omni-channel-retail-intelligence/opengraph-image"]) {
    test(`${path} is a 1200×630 PNG`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toBe("image/png");
      expect(pngSize(await res.body())).toEqual({ width: 1200, height: 630 });
    });
  }

  test("an article shares its own image; other pages keep the fallback", async ({ page }) => {
    await page.goto("/en/knowledge-hub/4-types-of-crm-system");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/en\/knowledge-hub\/4-types-of-crm-system\/opengraph-image/);
    await page.goto("/en/platform");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\.png$/);
  });

  test("Open Graph names the alternate locales", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator('meta[property="og:locale:alternate"]')).toHaveCount(2);
  });
});

test.describe("4.5 hero at 1920", () => {
  test("the headline sits on at most two lines in a copy column at least 640 px wide", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/en");
    await page.waitForTimeout(1500);
    const { lines, column } = await page.locator("h1").evaluate((h1) => {
      const range = document.createRange();
      range.selectNodeContents(h1);
      const size = parseFloat(getComputedStyle(h1).fontSize);
      const tops = [...range.getClientRects()].map((r) => r.top).sort((a, b) => a - b);
      let lines = 0;
      let current = -Infinity;
      for (const top of tops) if (top > current + size * 0.6) { lines++; current = top; }
      const copy = h1.closest(".c2-hero")!;
      const cs = getComputedStyle(copy);
      return { lines, column: copy.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) };
    });
    expect(lines).toBeLessThanOrEqual(2);
    expect(column).toBeGreaterThanOrEqual(640);
  });
});
