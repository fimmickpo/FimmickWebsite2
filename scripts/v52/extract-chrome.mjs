#!/usr/bin/env node
/**
 * R9 (catalog → components), the chrome: extract the v5.2 header (with the mobile menu and sticky bar)
 * and footer from content/v52/catalog.json `chrome` into content/v52/pages/chrome.json, rendered by
 * components/v52/LocaleChrome.tsx through ContentTree.
 *
 *   node scripts/v52/extract-chrome.mjs           write content/v52/pages/chrome.json
 *   node scripts/v52/extract-chrome.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * Header: the public render pass, the locale's aria-labels (lib/v52/chrome-labels.mjs, as
 * applyLocaleNav did), and the two placeholder language navs replaced by slots (`lang`, `mm-lang`):
 * LocaleNav renders them per pathname. The five inline onclick handlers (menu open and close, the three
 * menu group toggles) are not carried over: ChromeBehavior already handles those clicks (and stripped
 * the group toggles at runtime, since two toggles cancelled out). That unblocks an enforced CSP without
 * 'unsafe-inline' handlers (R10). Footer: the public render pass.
 * The 404 document (lib/v52/not-found-document.ts) is a standalone HTML string served by the proxy and
 * keeps its own chrome copy. tests/unit/r9-chrome.test.ts proves the components render the same chrome.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { makeTreeParser } from "./content-tree.mjs";
import { publicPass } from "../../lib/v52/public-pass.mjs";
import { localiseChromeLabels } from "../../lib/v52/chrome-labels.mjs";

const root = join(import.meta.dirname, "../..");
const outPath = join(root, "content/v52/pages/chrome.json");
const check = process.argv.includes("--check");

/** Element → allowed classes (null: no class) and allowed attributes. */
export const ALLOWED = {
  a: { classes: ["btn btn-primary", "btn btn-primary btn-sm header-cta", "btn btn-secondary btn-sm", "dd-link", "dd-slink", "link-arrow", "logo", "mm-row", "nav-link", "sb-secondary", "skip", null], attrs: ["aria-label", "href"] },
  b: { classes: [null], attrs: [] },
  br: { classes: [null], attrs: [] },
  button: { classes: ["hamburger", "mm-close", "mm-row", "nav-link"], attrs: ["aria-controls", "aria-expanded", "aria-label"] },
  div: { classes: ["container", "container header-inner", "dd-col", "dd-foot", "dropdown dd-products", "dropdown dd-services", "dropdown dd-solutions", "footer-bottom", "footer-brand", "footer-entry-links", "footer-grid", "mm-body", "mm-group", "mm-group is-collapsed", "mm-pinned", "mm-top", "mobile-menu", "nav-item", "sticky-bar", null], attrs: ["aria-label", "aria-modal", "id", "role"] },
  footer: { classes: ["site-footer"], attrs: [] },
  h2: { classes: [null], attrs: [] },
  header: { classes: ["site-header"], attrs: ["id"] },
  img: { classes: [null], attrs: ["alt", "height", "src", "width"] },
  li: { classes: ["mm-note", null], attrs: [] },
  nav: { classes: ["nav-desktop"], attrs: ["aria-label"] },
  p: { classes: ["brandline", "dd-ghead", "dd-note", null], attrs: [] },
  small: { classes: [null], attrs: [] },
  span: { classes: ["chev", "copy", "dd-desc", "dd-icon", "dd-num", "dd-title", "dd-txt", "fgroup", "logo-chip", null], attrs: ["aria-hidden", "lang"] },
  ul: { classes: ["mm-sub", null], attrs: ["id"] },
};

export const parseChrome = makeTreeParser("chrome", ALLOWED, { hrefs: [/^#main$/, /^tel:\+85236225388$/], slots: ["lang", "mm-lang"], drop: ["onclick"] });

function once(html, re, slot) {
  const n = (html.match(new RegExp(re, "g")) ?? []).length;
  if (n !== 1) throw new Error(`extract-chrome: expected one ${slot} nav, found ${n}`);
  return html.replace(re, `<div data-slot="${slot}"></div>`);
}

export function extractChrome(catalog) {
  const out = {};
  for (const locale of ["en", "zh-hant", "zh-hans"]) {
    const html = catalog.chrome[locale];
    const at = html.indexOf("<footer");
    if (at < 0) throw new Error("extract-chrome: the chrome has no footer");
    let header = localiseChromeLabels(publicPass(html.slice(0, at), locale), locale);
    header = once(header, /<nav class="lang"[\s\S]*?<\/nav>/, "lang");
    header = once(header, /<nav class="mm-lang"[\s\S]*?<\/nav>/, "mm-lang");
    out[locale] = { header: parseChrome(`chrome ${locale} header`, header), footer: parseChrome(`chrome ${locale} footer`, publicPass(html.slice(at), locale)) };
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = `${JSON.stringify(extractChrome(JSON.parse(readFileSync(join(root, "content/v52/catalog.json"), "utf8"))), null, 2)}\n`;
  if (check) {
    let current = "";
    try {
      current = readFileSync(outPath, "utf8");
    } catch {}
    if (current !== text) {
      console.error("extract-chrome: content/v52/pages/chrome.json is out of date with the catalog. Run: node scripts/v52/extract-chrome.mjs");
      process.exit(1);
    }
    console.log("extract-chrome: chrome current");
  } else {
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, text);
    console.log("extract-chrome: wrote the chrome (3 locales)");
  }
}
