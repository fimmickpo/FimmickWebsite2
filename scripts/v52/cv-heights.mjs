#!/usr/bin/env node
/**
 * Measures each v5.2 product page's lazily rendered sections (content-visibility: auto, app/styles/v52-pages.css) per
 * locale and width point, with every section forced visible, and writes lib/v52/cv-heights.json: the content-box height
 * (what contain-intrinsic-block-size sizes) rounded to the pixel, or 0 where the section always renders at that point.
 * Not to 10 px: rounding every section up by up to 9 px let a page shrink by 16-44 px (Chromium), 20-61 px (Firefox) and
 * 23-62 px (WebKit) at 390 and 1440 px as it was first scrolled, over the craft budget of 24 px; whole pixels measured 1-6 px
 * (Firefox up to 41 px on three zh-Hant rows it wraps differently, tests/e2e/craft.spec.ts).
 * lib/v52/cv-heights.ts puts a page's values on its product wrapper as --cv-p-<section>-<i>.
 * Also prints the footer's content-box height at 1024, 1199 and 1200 px (its columns stop wrapping at 1200 px;
 * app/styles/v52-chrome.css keeps those values by hand).
 *
 * Run against a production build (npm run build && npx next start -p 3300):
 *   node scripts/v52/cv-heights.mjs [--base http://localhost:3300]           rewrite the table
 *   node scripts/v52/cv-heights.mjs --check [--base http://localhost:3300]   exit 1 if any value is off by more than 16 px
 * Re-run after a copy or layout change to a product page; the craft drift tests (tests/e2e/craft.spec.ts) fail on a stale table.
 */
import fs from "node:fs";
import { chromium } from "@playwright/test";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3300");
const check = process.argv.includes("--check");
const FILE = new URL("../../lib/v52/cv-heights.json", import.meta.url);
const POINTS = [360, 390, 430, 600, 720, 820, 900, 980, 1024, 1280];
const SECTIONS = ["p-flow", "p-sim", "p-overview", "p-who", "p-problem", "p-how", "p-does", "p-value", "p-team", "p-screens", "p-context", "buyer-answers", "final"];
const HANS_TOLERANCE = 10;
const CHECK_TOLERANCE = 16;
const FOOTER = "main:has(.v52-product,.c2-hero)+.v52-chrome>.site-footer";

// The slugs, from lib/v52/routes.ts (a TS module): the keys of v52ProductIds.
const routes = fs.readFileSync(new URL("../../lib/v52/routes.ts", import.meta.url), "utf8");
const block = routes.slice(routes.indexOf("v52ProductIds"), routes.indexOf("};", routes.indexOf("v52ProductIds")));
const slugs = [...block.matchAll(/^\s*"?([\w-]+)"?:\s*"products\//gm)].map((m) => m[1]);
if (!slugs.length) throw new Error("cv-heights: found no v5.2 products in lib/v52/routes.ts (v52ProductIds)");

/** Content-box heights of the product sections and the footer, after forcing all of them visible; `lazy` is the CSS state before. */
async function measure(page, url, selectors) {
  const res = await page.goto(url, { waitUntil: "load" });
  if (!res || !res.ok()) throw new Error(`cv-heights: ${url} answered ${res?.status()}`);
  await page.evaluate((footer) => {
    for (const el of document.querySelectorAll(`.v52-product>section, ${footer}`)) el.dataset.cvWas = getComputedStyle(el).contentVisibility;
  }, FOOTER);
  await page.addStyleTag({ content: "*{content-visibility:visible!important}" });
  await page.evaluate(async () => { await document.fonts.ready; await new Promise((r) => setTimeout(r, 300)); await document.fonts.ready; });
  return page.evaluate(({ footer, sections }) => {
    const box = (el) => {
      const cs = getComputedStyle(el);
      return el.getBoundingClientRect().height - ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((n, p) => n + parseFloat(cs[p]), 0);
    };
    const rows = {};
    for (const el of document.querySelectorAll(".v52-product>section")) {
      const key = el.id || (el.classList.contains("final") ? "final" : "");
      const lazy = el.dataset.cvWas === "auto";
      if (!sections.includes(key)) {
        if (lazy) throw new Error(`a lazily rendered section with no table key: ${el.id || el.className}`);
        continue;
      }
      rows[key] = { lazy, height: box(el) };
    }
    const f = document.querySelector(footer);
    return { rows, footer: f ? box(f) : 0 };
  }, { footer: FOOTER, sections: selectors });
}

const browser = await chromium.launch();
const pages = {};
const footers = {};
try {
  // The last point stands for every width from 1152 px. Above 1280 px the layout stops growing, but the Chinese closing
  // section wraps one more line from about 1340-1440 px (240 -> 279 px): 1440 px is measured too and the larger value kept,
  // so a page can only shrink there (by up to 40 px at 1280-1340), not grow.
  for (const [p, width] of [...POINTS.entries(), [POINTS.length - 1, 1440]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    for (const slug of slugs) for (const locale of ["en", "zh-hant", "zh-hans"]) {
      const { rows } = await measure(page, `${base}/${locale}/products/${slug}`, SECTIONS);
      const heights = (((pages[slug] ??= {})[locale]) ??= {});
      for (const [key, { lazy, height }] of Object.entries(rows)) {
        const values = (heights[key] ??= Array(POINTS.length).fill(0));
        values[p] = lazy ? Math.max(values[p], Math.round(height), 1) : 0;
      }
    }
    process.stdout.write(`measured ${width} px\n`);
    await context.close();
  }
  for (const width of [1024, 1199, 1200]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    for (const locale of ["en", "zh-hant", "zh-hans"]) footers[`${locale} ${width}`] = Math.round((await measure(page, `${base}/${locale}/products/geo`, SECTIONS)).footer);
    await context.close();
  }
} finally {
  await browser.close();
}

// Simplified Chinese shares the Traditional values unless any section differs by more than 10 px.
const hansApart = [];
for (const slug of slugs) {
  const { "zh-hant": hant, "zh-hans": hans } = pages[slug];
  const off = Object.keys({ ...hant, ...hans }).some((k) => !hant[k] || !hans[k] || hant[k].some((v, i) => Math.abs(v - hans[k][i]) > HANS_TOLERANCE));
  if (off) hansApart.push(slug);
  else delete pages[slug]["zh-hans"];
}
// Keep the sections in page order.
for (const byLocale of Object.values(pages)) for (const [locale, heights] of Object.entries(byLocale)) {
  byLocale[locale] = Object.fromEntries(SECTIONS.filter((k) => heights[k]).map((k) => [k, heights[k]]));
}
console.log(`footer content box: ${Object.entries(footers).map(([k, v]) => `${k} px ${v}`).join(", ")}`);
if (hansApart.length) console.log(`zh-hans measured apart (differs from zh-hant by more than ${HANS_TOLERANCE} px): ${hansApart.join(", ")}`);

if (check) {
  const table = JSON.parse(fs.readFileSync(FILE, "utf8"));
  const stale = [];
  for (const slug of slugs) for (const locale of ["en", "zh-hant", "zh-hans"]) {
    const measured = pages[slug][locale] ?? pages[slug]["zh-hant"];
    const stored = table.pages[slug]?.[locale] ?? table.pages[slug]?.["zh-hant"] ?? {};
    for (const key of new Set([...Object.keys(measured), ...Object.keys(stored)])) POINTS.forEach((w, i) => {
      const a = measured[key]?.[i] ?? 0, b = stored[key]?.[i] ?? 0;
      if (Math.abs(a - b) > CHECK_TOLERANCE) stale.push(`${locale}/products/${slug} ${key} @${w}px: table ${b}, measured ${a}`);
    });
  }
  if (stale.length) {
    console.error(`cv-heights: ${stale.length} values are more than ${CHECK_TOLERANCE} px off; run node scripts/v52/cv-heights.mjs\n  ${stale.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`cv-heights: the table matches the build within ${CHECK_TOLERANCE} px`);
} else {
  const lines = Object.entries(pages).map(([slug, byLocale]) => `    ${JSON.stringify(slug)}: {\n${Object.entries(byLocale).map(([locale, heights]) =>
    `      ${JSON.stringify(locale)}: {\n${Object.entries(heights).map(([k, v]) => `        ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n      }`).join(",\n")}\n    }`);
  fs.writeFileSync(FILE, `{\n  "points": ${JSON.stringify(POINTS)},\n  "pages": {\n${lines.join(",\n")}\n  }\n}\n`);
  console.log(`cv-heights: wrote ${slugs.length} products to lib/v52/cv-heights.json`);
}
