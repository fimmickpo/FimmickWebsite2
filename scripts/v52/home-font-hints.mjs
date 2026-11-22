#!/usr/bin/env node
/**
 * R12: drop next/font's site-Roboto preload from the English and Traditional home pages.
 *
 * On the home pages the LCP element is the C2 hero H1 (font-display: block), drawn by the hero's own
 * preloaded faces, and the site Roboto preload only competes with them. It is still used (header, footer,
 * the sections below the hero), so it still loads, from the inline CSS, about 0.4 s later.
 * app/fonts.ts is a protected file, so this runs after `next build`, like csp-meta.mjs.
 *
 * Lighthouse 13.5 mobile, DevTools throttling, medians of 5 alternating runs, LCP with → without:
 *   /en       1,857 → 1,778 ms   (every run better)
 *   /zh-hant  1,263 → 1,156 ms   (every run better)
 *   /zh-hans  2,745 → 3,088 ms   (every run worse: the late Roboto competes with the preloaded bold
 *                                 C2TC face the Simplified H1 waits for), so /zh-hans keeps it.
 * CLS stayed 0 in every run.
 *
 *   node scripts/v52/home-font-hints.mjs           remove the hint (idempotent)
 *   node scripts/v52/home-font-hints.mjs --check   exit 1 unless the hint is gone from those pages only
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
export const PAGES = ["en.html", "zh-hant.html"];
export const KEEPS = ["zh-hans.html"];
// On Vercel, skew protection appends ?dpl=<deployment id> to asset URLs (next/dist/server/app-render/
// get-asset-query-string.js), so the href may carry a query string.
const HINT = /<link rel="preload" href="\/_next\/static\/media\/roboto_[^"?]*\.woff2(?:\?[^"]*)?" as="font"[^>]*\/>/g;

export const siteRobotoHints = (html) => html.match(HINT) ?? [];
export const withoutSiteRobotoHint = (html) => html.replace(HINT, "");

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = join(root, ".next/server/app");
  const check = process.argv.includes("--check");
  const problems = [];
  const removed = new Set();
  const read = (page) => {
    try {
      return readFileSync(join(dir, page), "utf8");
    } catch (error) {
      problems.push(`${page}: ${error.code ?? error.message}`);
      return null;
    }
  };
  for (const page of PAGES) {
    const file = join(dir, page);
    const html = read(page);
    if (html === null) continue;
    if (check) {
      if (siteRobotoHints(html).length) problems.push(`${page} still preloads the site Roboto`);
    } else {
      if (siteRobotoHints(html).length) removed.add(page);
      writeFileSync(file, withoutSiteRobotoHint(html));
    }
  }
  for (const page of KEEPS) {
    const html = read(page);
    if (html !== null && siteRobotoHints(html).length !== 1) problems.push(`${page} should keep one site Roboto preload`);
  }
  if (!check) for (const page of PAGES) if (!removed.has(page)) problems.push(`${page} had no site Roboto preload to remove`);
  if (problems.length) {
    // The write step never fails a deploy: a hint left in place only costs the old load order. CI's --check
    // step is the gate that catches markup drift.
    console.error(`home-font-hints${check ? " --check" : ""}:\n- ${problems.join("\n- ")}`);
    if (check) process.exit(1);
  } else console.log(check ? `home-font-hints --check: ${PAGES.join(", ")} carry no site Roboto preload; ${KEEPS.join(", ")} keeps it` : `home-font-hints: removed the site Roboto preload from ${PAGES.join(", ")}`);
}
