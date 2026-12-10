import { expect, test, type Page } from "@playwright/test";

/**
 * Smoke set (award pass 2, Phase 9): home, platform, services, contact, 404 and the video, run in
 * every browser project (Chromium, Firefox, WebKit, iPhone 14, iPad landscape). Waits are explicit
 * (an element, a URL, an attribute), never `networkidle` or fixed timeouts.
 */

/** Console errors and uncaught exceptions while the test runs. */
function errors(page: Page) {
  const list: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") list.push(m.text());
  });
  page.on("pageerror", (e) => list.push(e.message));
  return list;
}

/** Narrow screens use the menu button; wide ones show the five-item navigation. */
async function navigationWorks(page: Page) {
  const toggle = page.locator(".hamburger");
  if (await toggle.isVisible()) {
    await toggle.click();
    const drawer = page.locator("#mm");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("button", { name: "Products" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  } else {
    await expect(page.locator(".nav-desktop .nav-link").first()).toBeVisible();
    // 7 Dec 2026 menu: Products, Solutions, Services, Resources, About.
    await expect(page.locator(".nav-desktop .nav-link")).toHaveCount(5);
  }
}

test("home renders its hero and sample card, with working navigation", async ({ page }) => {
  const problems = errors(page);
  await page.goto("/en");
  await expect(page.locator("h1")).toHaveText(/AI Solutions\s*for the AI Age/);
  await expect(page.locator(".c2-hero")).toBeVisible();
  await expect(page.locator(".c2-hero a[href$='/contact#book']")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await navigationWorks(page);
  expect(problems).toEqual([]);
});

/**
 * Phase 11: the English and Traditional home pages carry no site-Roboto preload (scripts/v52/home-font-hints.mjs),
 * in the HTML or in the Flight data React replays at hydration. WebKit and Firefox used to fetch the font a second
 * time from the re-inserted hint and warn that it was preloaded but not used.
 */
for (const route of ["/en", "/zh-hant"]) {
  test(`${route} requests the site Roboto exactly once and hydrates cleanly`, async ({ page }) => {
    const problems = errors(page);
    const fontRequests: string[] = [];
    page.on("request", (request) => {
      if (/roboto_latin_wght[^/]*\.woff2/.test(request.url())) fontRequests.push(request.url());
    });
    await page.goto(route);
    // Interactive: the menu wired at hydration opens (the hamburger on narrow screens, a dropdown on wide ones).
    const toggle = page.locator(".hamburger");
    const opener = (await toggle.isVisible()) ? toggle : page.locator(".nav-item > button").first();
    await expect(async () => {
      await opener.click();
      await expect(opener).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
    }).toPass();
    await page.waitForLoadState("load");
    // The hint React would insert at hydration is a <link rel=preload> in <head>; it must not be there.
    await expect(page.locator('head link[rel="preload"][as="font"][href*="roboto_latin_wght"]')).toHaveCount(0);
    // The re-inserted preload used to fetch the file again some 200 ms after navigation; give it that long.
    await page.waitForTimeout(1000);
    expect(fontRequests.length, fontRequests.join("\n")).toBe(1);
    expect(problems).toEqual([]);
  });
}

test("platform lists its editorial rows", async ({ page }) => {
  await page.goto("/en/platform");
  await expect(page.locator("h1")).toBeVisible();
  expect(await page.locator(".editorial-row").count()).toBeGreaterThanOrEqual(10);
});

test("the services page offers the consultation link and does not claim an independent commission", async ({ page }) => {
  await page.goto("/en/services");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("main a[href$='/contact#book']").first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Commission a service on its own");
  await expect(page.locator("body")).not.toContainText(/calendly/i);
});

test("contact offers the booking form and the email in English and Simplified Chinese, with no false success", async ({ page }) => {
  for (const route of ["/en/contact", "/zh-hans/contact?intent=demo"]) {
    await page.goto(route);
    await expect(page.locator(".contact-intents a[href^='mailto:business@fimmick.com']"), route).toBeVisible();
    await expect(page.locator("form#book"), route).toBeVisible();
    await expect(page.locator("#book-sent"), route).toBeHidden();
    await expect(page.locator("main"), route).toContainText(/does not confirm a meeting|不代表已确认会面/);
  }
});

test("an unknown page is a localised 404 inside the site shell", async ({ page }) => {
  const response = await page.goto("/zh-hant/nope");
  expect(response?.status()).toBe(404);
  await expect(page.locator(".site-header")).toBeVisible();
  await expect(page.locator("main h1")).toContainText("找不到");
});

test("the video either plays or offers its transcript, never a broken frame", async ({ page }) => {
  await page.goto("/en/resources/videos");
  await page.getByRole("button", { name: /Play video/ }).click();
  const video = page.locator("video");
  const error = page.locator(".player__error");
  // Engines without a codec for either source fall back to the message and transcript link.
  await expect.poll(async () => (await error.isVisible()) || (await video.evaluate((v: HTMLVideoElement) => !v.paused || v.readyState >= 2))).toBe(true);
  if (await error.isVisible()) await expect(error.getByRole("link")).toBeVisible();
  else await expect(video.locator("track[srclang='en']")).toHaveAttribute("default", "");
});

// Pages whose links lead to pages with hero preloads (a product's loop poster, the home hero, a solution banner).
for (const path of ["/en/solutions/content-production", "/en/services/content-creative", "/en/industries/beauty-luxury", "/en/platform/marketplace", "/en/platform", "/en/industries", "/en/cases", "/en/case-studies/ai-assisted-lead-generation", "/en/knowledge-hub/4-types-of-crm-system", "/en/how-to-start"]) {
  test(`${path} does not preload the heroes of the routes it links to`, async ({ page }) => {
    const heavy: string[] = [];
    const preloadWarnings: string[] = [];
    page.on("request", (r) => {
      if (/hero-orb-v2-poster|Roboto-VariableFont_wdth,wght\.woff2|-loop-poster/.test(r.url())) heavy.push(r.url());
    });
    page.on("console", (m) => {
      if (/preloaded/i.test(m.text())) preloadWarnings.push(m.text());
    });
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    // Scroll to the bottom in steps so every link passes through the viewport, then give prefetches time to land.
    // Loop until the end (hub pages run past 24,000 px on a phone), with a cap so a page that keeps growing fails.
    const atBottom = () => page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2);
    for (let i = 0; i < 200 && !(await atBottom()); i++) {
      await page.evaluate(() => window.scrollBy(0, 600));
      await page.waitForTimeout(150);
    }
    expect(await atBottom()).toBe(true);
    await page.waitForTimeout(3000);
    expect(heavy).toEqual([]);
    expect(preloadWarnings).toEqual([]);
    // Clicking a link that no longer prefetches still navigates.
    const start = page.url();
    const crumb = page.locator(".breadcrumbs a");
    const link = (await crumb.count()) ? crumb.first() : page.locator('main a[href^="/en/"]').first();
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await expect.poll(() => page.url()).not.toBe(start);
  });
}

/**
 * Phase 12 (scripts/v52/flight-css.mjs): the inlined CSS is sent once, in the <head> <style>; the copy Next also
 * wrote into the inline Flight data is emptied after the build. Hydration must not miss it, and a soft navigation
 * to an article (which needs a sheet the hub lacks, 390dwz-l64pfh.css in the Phase 12 build) still brings that
 * sheet from its RSC response.
 */
test("the knowledge hub sends its CSS once and a soft navigation still styles the article", async ({ page }) => {
  const problems = errors(page);
  page.on("console", (m) => {
    if (m.type() === "warning" && /hydrat/i.test(m.text())) problems.push(m.text());
  });
  await page.goto("/en/knowledge-hub");
  await page.waitForLoadState("load");
  // Decode the inline Flight data row by row (T rows carry a hex UTF-8 byte length) and compare with the head <style>.
  const flight = await page.evaluate(() => {
    const chunks = ((self as unknown as { __next_f: unknown[][] }).__next_f ?? []).filter((c) => c[0] === 1).map((c) => c[1] as string);
    const bytes = new TextEncoder().encode(chunks.join(""));
    const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
    const lengthTags = "TAOobUSsLlGgMmV";
    const tRows: string[] = [];
    let i = 0;
    let decodes = true;
    while (i < bytes.length) {
      const colon = bytes.indexOf(0x3a, i);
      if (colon < 0) { decodes = false; break; }
      const tag = String.fromCharCode(bytes[colon + 1]);
      if (lengthTags.includes(tag)) {
        const comma = bytes.indexOf(0x2c, colon + 2);
        const end = comma + 1 + parseInt(ascii(colon + 2, comma), 16);
        if (comma < 0 || end > bytes.length) { decodes = false; break; }
        if (tag === "T") tRows.push(new TextDecoder().decode(bytes.subarray(comma + 1, end)));
        i = end;
      } else {
        const newline = bytes.indexOf(0x0a, colon);
        if (newline < 0) { decodes = false; break; }
        i = newline + 1;
      }
    }
    const styles = [...document.querySelectorAll('head style[data-precedence="next"]')].map((s) => s.textContent ?? "");
    return { decodes, tRows: tRows.length, styleBytes: styles.join("").length, repeated: tRows.filter((t) => t.length >= 32 && styles.some((css) => css.includes(t))).length };
  });
  expect(flight.decodes).toBe(true);
  expect(flight.styleBytes).toBeGreaterThan(10_000);
  expect(flight.repeated).toBe(0);
  // Soft navigation: the page is not reloaded (the marker survives) and the article's own sheet arrives.
  await page.evaluate(() => ((window as unknown as { __softNav: number }).__softNav = 1));
  const article = page.locator('main a[href^="/en/knowledge-hub/"]:not([href*="/category/"]):not([href*="/page/"]):not([href$=".xml"]):visible').first();
  const href = (await article.getAttribute("href"))!;
  await article.scrollIntoViewIfNeeded();
  await article.click();
  await page.waitForURL((url) => url.pathname === href);
  await expect(page.locator(".article-toc")).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { __softNav?: number }).__softNav)).toBe(1);
  // Styled only by the article sheet: hidden below 1,000 px, an unnumbered list with a rule beside it above.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const toc = document.querySelector(".article-toc")!;
        if (window.innerWidth < 1000) return getComputedStyle(toc).display;
        const list = getComputedStyle(toc.querySelector("ol")!);
        return `${list.listStyleType} ${list.borderLeftWidth}`;
      }),
    )
    .toBe(await page.evaluate(() => (window.innerWidth < 1000 ? "none" : "none 1px")));
  expect(problems).toEqual([]);
});
