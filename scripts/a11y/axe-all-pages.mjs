#!/usr/bin/env node
/**
 * axe-core over every published locale page (archive excluded unless --all), against a running build.
 *
 *   npm run build && npx next start -p 3100 &
 *   node scripts/a11y/axe-all-pages.mjs [--base http://localhost:3100] [--all] [--mobile] [--out axe-report.json]
 *
 * --mobile runs at a 390x844 phone viewport with touch, so the phone layout (menu button, stacked
 * sections, target sizes) is what axe sees.
 *
 * Rules: WCAG 2.0/2.1/2.2 A and AA plus axe best practices, with reduced motion (the page's final
 * state). Prints violations grouped by rule (pages, nodes, first example) and exits 1 if there are any.
 * The CSP is bypassed so axe can be injected; tests/e2e/csp.spec.ts checks the policy itself.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { resolveHtmlArtifacts } from "../v52/locale-html-artifacts.mjs";
import { SECTIONS } from "../brand/archive-guideline-scan.mjs";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3100");
const all = process.argv.includes("--all");
const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const pages = resolveHtmlArtifacts(process.cwd()).records
  .filter((r) => r.role === "locale" && (all || !SECTIONS.includes(r.pathname.split("/")[2])))
  .map((r) => r.pathname);

const browser = await chromium.launch();
const mobile = process.argv.includes("--mobile") ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {};
const context = await browser.newContext({ bypassCSP: true, reducedMotion: "reduce", ...mobile });
const found = [];
let next = 0;
async function worker() {
  const page = await context.newPage();
  while (next < pages.length) {
    const path = pages[next++];
    try {
      await page.goto(base + path, { waitUntil: "load", timeout: 30_000 });
      // Below-the-fold sections are `content-visibility: auto` (Phase 11), so until a visitor scrolls near them they are
      // not laid out, and axe reads collapsed boxes from them (target-size then reports links as "partially obscured" by a
      // link several screens further down). Audit the page as it is when read: everything rendered, as print does.
      await page.addStyleTag({ content: "*{content-visibility:visible !important}" });
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate(async () => {
        const result = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
        return result.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, target: v.nodes[0].target.join(" "), html: v.nodes[0].html.slice(0, 160) }));
      });
      for (const v of violations) found.push({ path, ...v });
    } catch (error) {
      found.push({ path, id: "page-error", impact: "critical", nodes: 0, target: "", html: String(error).slice(0, 160) });
    }
  }
  await page.close();
}
await Promise.all(Array.from({ length: 4 }, worker));
await browser.close();

const out = arg("--out", "");
if (out) writeFileSync(out, JSON.stringify(found, null, 1));
const byRule = new Map();
for (const f of found) {
  const r = byRule.get(f.id) ?? { impact: f.impact, pages: new Set(), nodes: 0, example: `${f.path} :: ${f.target} :: ${f.html}` };
  r.pages.add(f.path);
  r.nodes += f.nodes;
  byRule.set(f.id, r);
}
console.log(`axe: ${pages.length} pages, ${found.length} violations`);
for (const [id, r] of [...byRule].sort((a, b) => b[1].pages.size - a[1].pages.size)) {
  console.log(`- ${id} (${r.impact}): ${r.pages.size} page(s), ${r.nodes} node(s)\n    ${r.example}`);
}
process.exit(found.length ? 1 : 0);
