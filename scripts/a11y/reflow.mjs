#!/usr/bin/env node
/**
 * WCAG 1.4.10 Reflow: every sitemap page at 320 CSS px wide (a 1280 px screen at 400 % zoom) must not
 * scroll sideways. Against a running build:
 *
 *   node scripts/a11y/reflow.mjs [--base http://localhost:3100]
 *
 * Lists each overflowing page with the first elements that reach past the edge (ones inside a
 * horizontally clipping or scrolling container are left out: a table or code block may scroll on
 * its own), grouped by element. Exits 1 if any page overflows.
 */
import { chromium } from "playwright";
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3100");
const sm = await (await fetch(base + "/sitemap.xml")).text();
const urls = [...sm.matchAll(/<loc>https:\/\/www\.fimmick\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: "reduce", bypassCSP: true });
const bad = []; let next = 0;
async function worker() {
  const page = await ctx.newPage();
  while (next < urls.length) {
    const u = urls[next++];
    try {
      await page.goto(base + u, { waitUntil: "load", timeout: 30000 });
      const r = await page.evaluate(() => {
        const W = document.documentElement.clientWidth;
        const over = document.documentElement.scrollWidth - W;
        if (over <= 1) return null;
        const els = [];
        for (const el of document.querySelectorAll("body *")) {
          const b = el.getBoundingClientRect();
          if (b.width && b.right > W + 1) {
            // skip if an ancestor clips horizontally
            let p = el.parentElement, clipped = false;
            while (p && p !== document.body) { const s = getComputedStyle(p); if (/(hidden|auto|scroll|clip)/.test(s.overflowX)) { clipped = true; break; } p = p.parentElement; }
            if (!clipped) els.push(el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0,2).join(".") : "") + " r=" + Math.round(b.right));
          }
        }
        return { over, els: els.slice(0, 4) };
      });
      if (r) bad.push({ u, ...r });
    } catch (e) { bad.push({ u, err: e.message.slice(0, 80) }); }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
await browser.close();
console.log(urls.length, "pages;", bad.length, "overflow at 320px");
const g = {};
for (const b of bad) { const k = (b.els?.[0] || b.err || "").replace(/ r=\d+/, ""); (g[k] ??= []).push(b.u + " +" + b.over); }
for (const [k, v] of Object.entries(g).sort((a, b) => b[1].length - a[1].length)) console.log(v.length, k, "e.g.", v.slice(0, 3).join(" ; "));
process.exit(bad.length ? 1 : 0);
