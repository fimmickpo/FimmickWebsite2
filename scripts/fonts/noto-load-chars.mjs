#!/usr/bin/env node
/**
 * The CJK characters zh-Hant pages draw at load (phase 12, 10 Dec 2026). A measurement kept for a future re-cut
 * of the Noto subsets: nothing reads noto-load-chars.json today, and scripts/build-noto-subset.mjs does not use it.
 *
 * Why the re-cut was reverted (phase 12, Task 5): one core file plus a "pages" group that starts with these
 * characters cut the files fetched at load from 3–4 to 2–3, but the merged core then arrived later, after the
 * first "pages" file, and its swap ran as one 450–710 ms long task on the hubs and services (TBT 137 → 664 ms
 * on /zh-hant/products, 165 → 566 ms on /zh-hant/services/seo-aeo, both over budget), with LoAF unchanged. The
 * subsets were left as they are.
 *
 *   npx next start -p 3100 &
 *   node scripts/fonts/noto-load-chars.mjs [--base http://localhost:3100]
 *
 * Against a running production build: one zh-Hant page per template plus every product, service, solution
 * and case page, each at 390×844 (phone) and 1440×900 (desktop). A character counts when it is in a text
 * node whose element checkVisibility() reports drawn at load: not display:none, not visibility:hidden, and
 * not skipped by content-visibility:auto. Text further down that content-visibility skips is left to the
 * later files, as are hidden menus and panels.
 *
 * Writes scripts/fonts/noto-load-chars.json: { measured, pages, widths, chars } (chars in code-point order).
 * Uses Playwright's Chromium only (nothing downloaded). The page list comes from the built HTML, so run it
 * after `npm run build`. Re-running it changes nothing else on the site; it is the input a future re-cut would
 * start from, so re-measure before attempting one.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { resolveHtmlArtifacts } from "../v52/locale-html-artifacts.mjs";

const root = join(import.meta.dirname, "../..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3100");
const out = join(root, "scripts/fonts/noto-load-chars.json");

/** Same set as scripts/build-noto-subset.mjs: Han ideographs, CJK punctuation and full-width forms. */
const CJK = "[⺀-⿟　-〿㄀-ㄯ㐀-䶿一-鿿豈-﫿︰-﹏＀-￯]";

const TEMPLATES = ["/zh-hant", "/zh-hant/products", "/zh-hant/solutions", "/zh-hant/services", "/zh-hant/contact", "/zh-hant/cases/property", "/zh-hant/knowledge-hub"];
const { records } = resolveHtmlArtifacts(root);
const details = records
  .map((r) => r.pathname)
  .filter((p) => /^\/zh-hant\/(products|services|solutions|cases)\/[^/]+$/.test(p))
  .sort();
const paths = [...new Set([...TEMPLATES, ...details])];
if (paths.length < 40) throw new Error(`only ${paths.length} zh-Hant pages found in the build: run \`npm run build\` first`);

const VIEWPORTS = [
  { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];

const browser = await chromium.launch();
const chars = new Set();
for (const vp of VIEWPORTS) {
  const { width, height, ...rest } = vp;
  const context = await browser.newContext({ viewport: { width, height }, ...rest });
  const page = await context.newPage();
  for (const path of paths) {
    const response = await page.goto(base + path, { waitUntil: "load", timeout: 120000 });
    if (!response?.ok()) throw new Error(`${path}: HTTP ${response?.status()}`);
    await page.waitForTimeout(300);
    const found = await page.evaluate((source) => {
      const cjk = new RegExp(source, "gu");
      const set = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || el.closest("script,style,noscript,template")) continue;
        const matches = node.data.match(cjk);
        if (!matches) continue;
        if (!el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) continue;
        for (const ch of matches) set.add(ch);
      }
      return [...set];
    }, CJK);
    for (const ch of found) chars.add(ch);
    console.log(`${width}px ${path.padEnd(48)} ${String(found.length).padStart(4)} characters (union ${chars.size})`);
  }
  await context.close();
}
await browser.close();

const sorted = [...chars].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
writeFileSync(out, `${JSON.stringify({ measured: new Date().toISOString().slice(0, 10), pages: paths.length, widths: VIEWPORTS.map((v) => v.width), chars: sorted.join("") }, null, 2)}\n`);
console.log(`${sorted.length} characters drawn at load on ${paths.length} zh-Hant pages -> ${out}`);
