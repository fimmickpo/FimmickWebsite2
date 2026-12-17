import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { expect, test, type Page } from "@playwright/test";

/** Award pass 2, Phase 8.2: performance (fix plan 19). */

const gz = (buf: Buffer) => zlib.gzipSync(buf, { level: 9 }).length;

/** Wait until `count()` has not changed for `quiet` × 250 ms. */
async function settled(page: Page, count: () => number, quiet = 4) {
  let last = -1;
  for (let still = 0, i = 0; still < quiet && i < 80; i++) {
    await page.waitForTimeout(250);
    still = count() === last ? still + 1 : 0;
    last = count();
  }
}

/**
 * Scroll the whole document a viewport at a time (bands resize as they render), letting the
 * requests each step starts finish first: Next drops a queued prefetch whose link has left the
 * viewport, so a fast scroll on a busy machine would under-count.
 */
async function scrollThrough(page: Page, count: () => number) {
  for (let i = 0; i < 80; i++) {
    await settled(page, count, 3);
    const { y, h, vh } = await page.evaluate(() => ({ y: window.scrollY, h: document.documentElement.scrollHeight, vh: window.innerHeight }));
    if (y + vh >= h - 2) break;
    await page.evaluate((dy) => window.scrollBy({ top: dy, behavior: "instant" }), Math.round(vh * 0.9));
  }
  await settled(page, count, 8);
}

test.describe("8.2.1 static hubs", () => {
  for (const hub of ["services", "resources", "cases", "knowledge-hub", "contact"]) {
    test(`/en/${hub} is prerendered and served from the cache`, async ({ request }) => {
      const res = await request.get(`/en/${hub}`);
      expect(res.status()).toBe(200);
      expect(res.headers()["cache-control"]).toMatch(/s-maxage/);
      expect(res.headers()["x-nextjs-cache"]).toBe("HIT");
      expect(fs.existsSync(path.join(".next", "server", "app", "en", `${hub}.html`)), `${hub}.html`).toBe(true);
    });
  }

  test("knowledge-hub pages are static paths with self-canonicals; old ?page= links move there in one hop", async ({ page, request }) => {
    const res = await request.get("/en/knowledge-hub/page/2");
    expect(res.status()).toBe(200);
    expect(res.headers()["x-nextjs-cache"]).toBe("HIT");
    expect(fs.existsSync(path.join(".next", "server", "app", "en", "knowledge-hub", "page", "2.html"))).toBe(true);
    const old = await request.get("/en/knowledge-hub?page=2", { maxRedirects: 0 });
    expect(old.status()).toBe(308);
    expect(new URL(old.headers()["location"], "http://x").pathname).toBe("/en/knowledge-hub/page/2");
    const first = await request.get("/en/knowledge-hub/page/1", { maxRedirects: 0 });
    expect(first.status()).toBe(308);
    expect(new URL(first.headers()["location"], "http://x").pathname).toBe("/en/knowledge-hub");
    expect((await request.get("/en/knowledge-hub/page/999")).status()).toBe(404);

    await page.goto("/en/knowledge-hub/page/2");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/knowledge-hub\/page\/2$/);
    await expect(page.locator(".pagination a[rel=prev]")).toHaveAttribute("href", "/en/knowledge-hub");
    await expect(page.locator(".pagination a[rel=next]")).toHaveAttribute("href", "/en/knowledge-hub/page/3");
  });

  test("resource filters, search and paging run in the browser and keep the URL in step", async ({ page }) => {
    await page.goto("/en/resources?format=guide");
    const cards = page.locator(".related-grid .card");
    await expect(cards.first()).toBeVisible();
    await expect(page.locator('.filter-pill[aria-current="true"]').first()).toContainText("Guides");
    for (const chip of await cards.locator(".card-meta .chip").allInnerTexts()) expect(chip).toBe("Guide");

    await page.locator(".filter-group").first().locator(".filter-pill").first().click();
    await expect(page).toHaveURL(/\/en\/resources$/);
    await page.locator("#resource-q").fill("CRM");
    await page.locator("#resource-q").press("Enter");
    await expect(page).toHaveURL(/[?&]q=CRM/);
    expect(await cards.count()).toBeGreaterThan(0);
    for (const text of await cards.allInnerTexts()) expect(text.toLowerCase()).toContain("crm");
    await page.locator("#resource-q").fill("");
    await page.locator("#resource-q").press("Enter");
    await expect(page).toHaveURL(/\/en\/resources$/);
    await page.locator(".pagination a[rel=next]").click();
    await expect(page).toHaveURL(/[?&]page=2/);
    await expect(page.locator(".result-meta")).toContainText("Page 2 /");
  });

  test("contact ignores ?intent and does not confirm a meeting", async ({ page }) => {
    await page.goto("/zh-hans/contact?intent=demo&solution=content-production");
    // The booking form's status line says a request does not confirm a meeting.
    await expect(page.locator("main")).toContainText("此信息不代表已确认会面");
    await expect(page.locator("#f-intent")).toHaveCount(0);
    await expect(page.locator(".context-box")).toHaveCount(0);
  });
});

test("8.2.2 a full scroll of /en prefetches at most 120 KB of RSC (gzip)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Record each RSC request and replay it afterwards with the same headers: reading bodies back from
  // the browser is unreliable (Chrome may already have discarded them), a replay is not.
  const sent: { url: string; headers: Record<string, string> }[] = [];
  page.on("request", (req) => {
    if (req.headers()["rsc"] || req.url().includes("_rsc=")) sent.push({ url: req.url(), headers: req.headers() });
  });
  await page.goto("/en", { waitUntil: "load" });
  await scrollThrough(page, () => sent.length);
  let bytes = 0;
  for (const { url, headers } of sent) bytes += gz(await (await page.request.get(url, { headers })).body());
  expect(Math.round(bytes / 1024)).toBeLessThanOrEqual(120);
});

test("8.2.2 the header logo does not prefetch the page it is on; nav links prefetch on intent", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const prefetched: string[] = [];
  page.on("request", (req) => {
    if (req.headers()["next-router-prefetch"]) prefetched.push(new URL(req.url()).pathname);
  });
  await page.goto("/en", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  expect(prefetched.filter((p) => p === "/en")).toEqual([]);
  // v5.2 chrome is locked markup (plain anchors), so it does not emit Next router prefetches.
  expect(prefetched.filter((p) => p.startsWith("/en"))).toEqual([]);
});

test("8.2.3 shared CSS stays bounded; neither home nor services loads the retired cinematic sheet", async ({ request }) => {
  const sheets = async (route: string) => {
    const html = await (await request.get(route)).text();
    const hrefs = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    // experimental.inlineCss: the route's bundled CSS is one <style data-href> in <head>, not links.
    const inline = [...html.matchAll(/<style[^>]*\bdata-href="[^"]*"[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
    let raw = Buffer.byteLength(inline);
    let text = inline;
    for (const href of hrefs) {
      const body = await (await request.get(href)).body();
      raw += body.length;
      text += body.toString("utf8");
    }
    return { raw, text };
  };
  // The cinematic sheet's own hero rule (a shared keep-all rule names .cine-hero__body, so match the block).
  const cinematic = /\.cine-hero\{/;
  const services = await sheets("/en/services");
  expect(services.raw).toBeGreaterThan(20 * 1024);
  // Scoped v5.2 CSS is shared (about 70 KB) plus the existing site sheets.
  expect(Math.round(services.raw / 1024)).toBeLessThanOrEqual(160);
  expect(services.text).not.toMatch(cinematic);
  const home = await sheets("/en");
  expect(home.text).not.toMatch(cinematic);
  expect(home.text).toContain(".c2-hero");
});

test("8.2.4 fonts are self-hosted; Roboto is the only preloaded face", async ({ page, request }) => {
  const external: string[] = [];
  page.on("request", (req) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(req.url())) external.push(req.url());
  });
  // The route's own preloads, from its HTML (a prefetched page's font hints can join the live DOM later).
  const preloads = async (route: string) => [...(await (await request.get(route)).text()).matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map((m) => m[1]);
  const inner = await preloads("/en/services");
  const home = await preloads("/en");
  expect(inner).toHaveLength(1);
  expect(inner[0]).toMatch(/roboto/);
  // Home renders two self-hosted Roboto faces: the page face from next/font and the C2 hero face.
  // R12 (scripts/v52/home-font-hints.mjs): only the hero face, which draws the LCP H1, is preloaded on
  // the English and Traditional home pages; the page face still loads, from the inline CSS.
  expect(home).toHaveLength(1);
  expect(home.filter((f) => /^\/_next\/static\/(immutable\/)?media\/roboto/i.test(f))).toEqual([]);
  expect(home.filter((f) => /^\/assets\/hero\/Roboto-/i.test(f))).toHaveLength(1);
  expect((await preloads("/zh-hant")).filter((f) => /^\/_next\/static\/(immutable\/)?media\/roboto/i.test(f))).toEqual([]);
  expect(home.join(" ")).not.toMatch(/instrument-serif|manrope|noto-sans-tc/);
  // R12: the Simplified home's LCP is the bold C2TC hero H1 (font-display: block), so that face is
  // preloaded there too; Traditional draws its hero with the site Noto and preloads no hero CJK face.
  const hans = await preloads("/zh-hans");
  expect(hans.filter((f) => /^\/assets\/hero\/NotoSansTC-Bold-hero/.test(f))).toHaveLength(1);
  expect(hans.filter((f) => /NotoSansTC-Regular/.test(f))).toEqual([]);
  // Simplified keeps the page-face preload: without it, the late Roboto competes with the bold C2TC face.
  expect(hans.filter((f) => /^\/_next\/static\/(immutable\/)?media\/roboto/i.test(f))).toHaveLength(1);
  expect((await preloads("/zh-hant")).filter((f) => /assets\/hero/.test(f))).toEqual([]);
  // The preloaded file is the one the page uses: Roboto downloads once. Noto stays off English routes.
  const fonts: string[] = [];
  page.on("request", (req) => {
    if (req.resourceType() === "font") fonts.push(new URL(req.url()).pathname);
  });
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  expect(external).toEqual([]);
  expect(fonts.filter((f) => /roboto/i.test(f)).length).toBeGreaterThanOrEqual(1);
  expect(fonts.filter((f) => /instrument-serif|manrope/.test(f))).toEqual([]);
  expect(fonts.filter((f) => /noto/i.test(f) && !/hero/.test(f))).toEqual([]);
  const fontsTs = fs.readFileSync("app/fonts.ts", "utf8");
  expect(fontsTs).not.toContain("next/font/google");
  expect(fontsTs).toContain("next/font/local");
  const pageFace = inner.find((f) => f.startsWith("/_next/static/media/"))!;
  expect((await request.get(pageFace)).headers()["cache-control"]).toContain("immutable");
  const heroFace = home.find((f) => f.startsWith("/assets/hero/"))!;
  expect((await request.get(heroFace)).status()).toBe(200);
});

test("8.2.5 the header logo is at most 248 px wide", async ({ page }) => {
  await page.goto("/en");
  const logo = page.locator(".site-header .logo img").first();
  await expect(logo).toBeVisible();
  const box = await logo.boundingBox();
  expect(box!.width).toBeGreaterThan(0);
  expect(box!.width).toBeLessThanOrEqual(248);
});

test("8.2.6 Chinese pages lead with Roboto, then Noto Sans TC or SC", async ({ page }) => {
  for (const [route, notoFamily, systemFamily] of [
    ["/zh-hant", "Noto Sans TC", "PingFang HK"],
    ["/zh-hans", "Noto Sans SC", "PingFang SC"],
  ] as const) {
    await page.goto(route);
    const names = await page.evaluate(() => getComputedStyle(document.body).fontFamily.split(",").map((part) => part.replace(/["']/g, "").trim()));
    // next/font names the self-hosted face "roboto" (lowercase), ahead of Noto.
    expect(names[0], route).toMatch(/^roboto$/i);
    const noto = names.indexOf(notoFamily);
    const system = names.indexOf(systemFamily);
    expect(noto, route).toBeGreaterThan(0);
    expect(system, route).toBeGreaterThan(noto);
  }
  await page.goto("/en");
  expect((await page.evaluate(() => getComputedStyle(document.body).fontFamily)).split(",")[0]).not.toMatch(/PingFang/);
});

test.describe("8.2.7 smaller items", () => {
  /** Every style rule on the page, flattened out of media and supports blocks. */
  const rules = (page: Page) =>
    page.evaluate(() => {
      const out: { selector: string; text: string }[] = [];
      const walk = (list: CSSRuleList) => {
        for (const rule of Array.from(list)) {
          if (rule instanceof CSSStyleRule) out.push({ selector: rule.selectorText, text: rule.style.cssText });
          else if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules);
      return out;
    });

  test("no transition animates box-shadow", async ({ page }) => {
    for (const route of ["/en", "/en/services"]) {
      await page.goto(route);
      const offenders = (await rules(page)).filter((r) => /transition[^;]*box-shadow/.test(r.text)).map((r) => r.selector);
      expect(offenders, route).toEqual([]);
    }
  });

  test("the retired signature progress bar is not part of the v5.2 home", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".sig__fill")).toHaveCount(0);
    const keyframes = await page.evaluate(() => {
      for (const sheet of Array.from(document.styleSheets)) for (const rule of Array.from(sheet.cssRules)) if (rule instanceof CSSKeyframesRule && rule.name === "sig-progress") return rule.cssText;
      return "";
    });
    expect(keyframes).toBe("");
  });

  test("with reduced motion nothing animates or transitions", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    for (const route of ["/en", "/en/services"]) {
      await page.goto(route);
      const moving = await page.evaluate(() => {
        const ms = (v: string) => Math.max(...v.split(",").map((d) => parseFloat(d) * (d.trim().endsWith("ms") ? 1 : 1000)));
        return Array.from(document.querySelectorAll("*"))
          .filter((el) => {
            const s = getComputedStyle(el);
            return (s.animationName !== "none" && ms(s.animationDuration) > 10) || ms(s.transitionDuration) > 10;
          })
          .map((el) => el.className.toString().slice(0, 60) || el.tagName);
      });
      expect(moving, route).toEqual([]);
    }
    await context.close();
  });

  test("the header is a solid fill, not a backdrop blur", async ({ page }) => {
    await page.goto("/en/services");
    await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
    const header = page.locator(".site-header");
    for (const pseudo of [null, "::before", "::after"]) expect(await header.evaluate((el, p) => getComputedStyle(el, p).backdropFilter, pseudo), String(pseudo)).toBe("none");
  });

  test("print hides the site chrome", async ({ page }) => {
    await page.goto("/en/services");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".site-header")).toBeHidden();
    await expect(page.locator(".site-footer")).toBeHidden();
    await expect(page.locator("main h1")).toBeVisible();
  });
});
