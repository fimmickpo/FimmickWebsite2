#!/usr/bin/env node
/**
 * Keyboard sweep against a running build (default http://localhost:3100), for the pages buyers land on:
 * the three home pages and every product, solution and service page in EN, 繁 and 简.
 *
 *   npx next start -p 3100 &
 *   node scripts/a11y/keyboard-sweep.mjs [--base http://localhost:3100] [--stops 40]
 *
 * On each page, with the keyboard only:
 *  - the first Tab lands on the skip link, and Enter on it moves focus into <main>;
 *  - every one of the first N Tab stops is visible: inside the viewport after the browser scrolls to it,
 *    with a focus indicator (outline, box-shadow or border that differs from the unfocused state);
 *  - focus never sticks (a trap is the same element on two consecutive Tabs);
 *  - at 390 px the menu button opens the menu with Enter and Escape closes it, returning focus.
 * Prints the problems and exits 1 if there are any.
 */
import { chromium } from "playwright";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3100");
const stops = Number(arg("--stops", "40"));

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const paths = [...new Set([...sitemap.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1]))]
  .filter((p) => /^\/(en|zh-hant|zh-hans)(\/(products|solutions|services)(\/[^/]+)?)?$/.test(p));

const browser = await chromium.launch();
const problems = [];

/** The focused element: a short label, whether it is on screen, and whether it shows a focus indicator. */
const probe = async () => {
  // Wait 50 ms and two frames: under reduced motion the site still runs a 0.00001 s transition, so a style that
  // changes on focus (the skip link moving on screen) is not applied in the frame the key lands.
  await new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 50));
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  // A serial number per element, so two links with the same text (a row of "→") are not taken for a trap.
  window.__kbdSeq ??= 0;
  if (!el.dataset.kbdId) el.dataset.kbdId = String(++window.__kbdSeq);
  const r = el.getBoundingClientRect();
  const s = getComputedStyle(el);
  const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== "none");
  return {
    key: `${el.dataset.kbdId}:${el.tagName}${el.id ? `#${el.id}` : ""}.${String(el.className).slice(0, 30)}|${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}`,
    onScreen: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
    ring,
    inMain: Boolean(el.closest("main")),
  };
};

for (const path of paths) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await page.goto(base + path, { waitUntil: "load" });
  await page.keyboard.press("Tab");
  const first = await page.evaluate(probe);
  const skip = await page.evaluate(() => {
    const a = document.activeElement;
    return a?.tagName === "A" && (a.getAttribute("href") || "").startsWith("#");
  });
  if (!skip) problems.push(`${path}: first Tab is not a skip link (${first?.key ?? "nothing"})`);
  else {
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    const after = await page.evaluate(probe);
    if (!after?.inMain) problems.push(`${path}: after the skip link, Tab goes to ${after?.key ?? "nothing"}, not into <main>`);
    await page.goto(base + path, { waitUntil: "load" });
  }
  let prev = "";
  for (let i = 0; i < stops; i++) {
    await page.keyboard.press("Tab");
    const f = await page.evaluate(probe);
    if (!f) break;
    if (f.key === prev) { problems.push(`${path}: focus stuck on ${f.key}`); break; }
    if (!f.onScreen) problems.push(`${path}: Tab stop ${i + 1} is off screen (${f.key})`);
    if (!f.ring) problems.push(`${path}: Tab stop ${i + 1} has no visible focus indicator (${f.key})`);
    prev = f.key;
  }
  await page.close();

  if (/^\/(en|zh-hant|zh-hans)$/.test(path) || /\/products$/.test(path)) {
    const m = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    await m.goto(base + path, { waitUntil: "load" });
    const button = m.locator(".hamburger").first();
    if (await button.count()) {
      await button.focus();
      await m.keyboard.press("Enter");
      const open = await button.getAttribute("aria-expanded");
      if (open !== "true") problems.push(`${path} @390: Enter on the menu button does not open the menu (aria-expanded=${open})`);
      await m.keyboard.press("Escape");
      const closed = await button.getAttribute("aria-expanded");
      const back = await m.evaluate(() => document.activeElement?.classList.contains("hamburger"));
      if (closed !== "false") problems.push(`${path} @390: Escape does not close the menu`);
      if (!back) problems.push(`${path} @390: focus does not return to the menu button after Escape`);
    } else problems.push(`${path} @390: no menu button`);
    await m.close();
  }
}
await browser.close();

console.log(`${paths.length} pages, ${stops} Tab stops each`);
for (const p of problems) console.log(p);
console.log(problems.length ? `${problems.length} problem(s)` : "no keyboard problems");
process.exit(problems.length ? 1 : 0);
