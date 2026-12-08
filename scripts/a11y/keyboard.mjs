#!/usr/bin/env node
/**
 * Keyboard pass over one page per template and locale, against a running build (WCAG 2.4.7 Focus
 * Visible, 2.4.11 Focus Not Obscured, 2.1.2 No Keyboard Trap):
 *
 *   node scripts/a11y/keyboard.mjs [--base http://localhost:3100] [--tabs 80] [--mobile]
 *
 * Presses Tab up to --tabs times from the top of the page and, for each element that takes focus:
 *  - focus-invisible: its outline, box-shadow, border, background, colour and text decoration are
 *    all the same as when it is not focused, and nothing changes on its children or on its three
 *    nearest ancestors either (cards draw the ring on the card, with :focus-within or :has());
 *  - focus-hidden: it has no size, is transparent or hidden, or lies wholly outside the viewport after
 *    the browser scrolls it into view (an off-screen skip link that appears on focus is fine);
 *  - trap: focus stops moving for ten presses while the page still has more focusable elements.
 * Exits 1 if anything is found.
 */
import { chromium } from "playwright";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const base = arg("--base", "http://localhost:3100");
const tabs = Number(arg("--tabs", "80"));
const mobile = process.argv.includes("--mobile");
const templates = ["", "/products", "/products/geo", "/solutions", "/solutions/content-production", "/services", "/services/seo-aeo", "/cases", "/cases/property", "/knowledge-hub", "/knowledge-hub/what-is-an-ai-agent-platform", "/events", "/about", "/contact", "/search"];
const pages = ["en", "zh-hant", "zh-hans"].flatMap((l) => templates.map((t) => `/${l}${t}`));

const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: "reduce", ...(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 900 } }) });
const found = [];
/** Two animation frames: styles settle, including the 0.01 ms transitions reduced motion leaves. */
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** The styles that can show focus, for an element and its descendants. */
const snapshot = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const keys = ["outlineStyle", "outlineWidth", "outlineColor", "boxShadow", "borderTopColor", "borderBottomColor", "borderBottomWidth", "backgroundColor", "color", "textDecorationLine", "opacity"];
  const read = (node) => {
    const s = getComputedStyle(node);
    return keys.map((k) => s[k]).join("|");
  };
  const up = [el.parentElement, el.parentElement?.parentElement, el.parentElement?.parentElement?.parentElement].filter(Boolean);
  const sig = [...up, el, ...el.querySelectorAll("*")].slice(0, 23).map(read).join("#");
  const b = el.getBoundingClientRect();
  const s = getComputedStyle(el);
  const name = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${typeof el.className === "string" && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : ""} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}"`;
  const hidden = !b.width || !b.height || s.visibility === "hidden" || Number(s.opacity) === 0 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth;
  return { sig, name, hidden };
};

for (const path of pages) {
  const page = await context.newPage();
  try {
    const res = await page.goto(base + path, { waitUntil: "load", timeout: 30_000 });
    if (!res || res.status() !== 200) {
      await page.close();
      continue;
    }
    // Dismiss nothing: a cookie banner, if any, is part of the tab order a keyboard user meets.
    let last = "";
    let still = 0;
    for (let i = 0; i < tabs; i++) {
      await page.keyboard.press("Tab");
      await page.evaluate(frames);
      const focused = await page.evaluate(snapshot);
      if (!focused) continue;
      // Same element without focus: blur, read, refocus.
      const plain = await page.evaluate(() => {
        const el = document.activeElement;
        el.setAttribute("data-kb-probe", "");
        el.blur();
        return null;
      });
      void plain;
      await page.evaluate(frames);
      const unfocused = await page.evaluate(() => {
        const el = document.querySelector("[data-kb-probe]");
        const keys = ["outlineStyle", "outlineWidth", "outlineColor", "boxShadow", "borderTopColor", "borderBottomColor", "borderBottomWidth", "backgroundColor", "color", "textDecorationLine", "opacity"];
        const read = (node) => {
          const s = getComputedStyle(node);
          return keys.map((k) => s[k]).join("|");
        };
        const up = [el.parentElement, el.parentElement?.parentElement, el.parentElement?.parentElement?.parentElement].filter(Boolean);
        return [...up, el, ...el.querySelectorAll("*")].slice(0, 23).map(read).join("#");
      });
      await page.evaluate(() => {
        const el = document.querySelector("[data-kb-probe]");
        el.removeAttribute("data-kb-probe");
        el.focus({ focusVisible: true });
      });
      if (focused.sig === unfocused) found.push({ kind: "focus-invisible", path, el: focused.name });
      if (focused.hidden) found.push({ kind: "focus-hidden", path, el: focused.name });
      if (focused.name === last) {
        if (++still >= 10) {
          found.push({ kind: "trap", path, el: focused.name });
          break;
        }
      } else still = 0;
      last = focused.name;
    }
  } catch (e) {
    found.push({ kind: "error", path, el: e.message.slice(0, 80) });
  }
  await page.close();
}
await browser.close();

const groups = Object.groupBy(found, (f) => `${f.kind} ${f.el}`);
for (const [key, list] of Object.entries(groups).sort((a, b) => b[1].length - a[1].length)) console.log(`${list.length}× ${key}  e.g. ${list.slice(0, 3).map((f) => f.path).join(", ")}`);
console.log(`keyboard: ${pages.length} pages, ${found.length} finding(s)${mobile ? " (phone viewport)" : ""}`);
process.exit(found.length ? 1 : 0);
