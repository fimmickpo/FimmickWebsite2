import { expect, test } from "@playwright/test";
import { openNavPanel } from "./helpers/menu";
import { tabKey } from "./helpers/keys";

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
    await openNavPanel(page, trigger);
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("an open panel shows the product names", async ({ page }) => {
    await page.goto("/en");
    await openNavPanel(page, page.locator(".nav-desktop .nav-link").first());
    await expect(page.getByRole("link", { name: "GEO / AI SEO" }).first()).toBeVisible();
    await expect(page.locator(".mega-scrim")).toHaveCount(0);
  });

  test("Tab out of the nav closes the panel", async ({ page, browserName }) => {
    await page.goto("/en");
    const last = page.locator(".nav-desktop button.nav-link").first();
    await openNavPanel(page, last);
    await page.locator(".nav-item.is-open a").last().focus();
    await page.keyboard.press(tabKey(browserName));
    await expect(last).toHaveAttribute("aria-expanded", "false");
  });

  test("a link to the current page closes the panel", async ({ page }) => {
    await page.goto("/en/products");
    const trigger = page.locator(".nav-desktop .nav-link").first();
    await openNavPanel(page, trigger);
    await page.locator(".nav-item.is-open a[href='/en/products']").first().click();
    await page.waitForTimeout(300);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("4.3 contact", () => {
  test("Simplified contact offers the booking form and the email, with no prepared-message success", async ({ page }) => {
    await page.goto("/zh-hans/contact");
    await expect(page.locator("form#book")).toBeVisible();
    await expect(page.locator("#call h2")).toContainText("预约 20 分钟咨询");
    await expect(page.locator(".email-preview")).toHaveCount(0);
    await expect(page.locator("#book-sent")).toBeHidden();
    await expect(page.locator(".contact-intents a[href='mailto:business@fimmick.com']")).toBeVisible();
    await expect(page.locator("main")).toContainText("想以邮件联络？请写信至 business@fimmick.com，我们会回复并安排时间。");
    await expect(page.locator("main")).toContainText("此信息不代表已确认会面");
  });

  test("contact does not invent an office address", async ({ page }) => {
    await page.goto("/zh-hans/contact");
    await expect(page.locator(".office")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("business@fimmick.com");
    await expect(page.locator("main")).not.toContainText("新加坡");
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
  test("the headline sits on at most two lines and the copy shares the page grid", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/en");
    await page.waitForTimeout(1500);
    const { lines, column, left, logoLeft } = await page.locator("h1").evaluate((h1) => {
      const range = document.createRange();
      range.selectNodeContents(h1);
      const size = parseFloat(getComputedStyle(h1).fontSize);
      const tops = [...range.getClientRects()].map((r) => r.top).sort((a, b) => a - b);
      let lines = 0;
      let current = -Infinity;
      for (const top of tops) if (top > current + size * 0.6) { lines++; current = top; }
      const copy = h1.closest(".c2-copy")!;
      const cs = getComputedStyle(copy);
      const copyBox = copy.getBoundingClientRect();
      const logo = document.querySelector<HTMLElement>(".site-header .logo")!.getBoundingClientRect();
      return { lines, column: copyBox.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), left: copyBox.left, logoLeft: logo.left };
    });
    expect(lines).toBeLessThanOrEqual(2);
    expect(column).toBeGreaterThanOrEqual(480);
    expect(Math.abs(left - logoLeft), "hero copy aligns with the header logo").toBeLessThanOrEqual(1);
  });
});
