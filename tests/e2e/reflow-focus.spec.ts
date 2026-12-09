import { expect, test } from "@playwright/test";
import { tabKey } from "./helpers/keys";

/**
 * Audit phase 9: two WCAG checks axe does not make.
 * - 1.4.10 Reflow: at 320 CSS px (a 1280 px screen at 400 % zoom) no page scrolls sideways.
 * - 2.4.7 Focus Visible: every element Tab reaches shows focus, on itself, a child or one of its three
 *   nearest ancestors (cards draw the ring on the card).
 * scripts/a11y/reflow.mjs and scripts/a11y/keyboard.mjs run the same checks over the whole site.
 */
const pages = [
  "/en", "/zh-hant", "/zh-hans/products", "/en/products/geo", "/en/solutions/content-production", "/zh-hant/services/seo-aeo",
  "/en/cases", "/en/cases/property", "/en/knowledge-hub", "/zh-hant/knowledge-hub/creative-video-questions",
  "/en/events", "/en/about", "/en/contact", "/zh-hans/contact", "/en/search",
];

for (const path of pages) {
  test(`${path} does not scroll sideways at 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path, { waitUntil: "load" });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(1);
  });
}

/** What can show focus, on the focused element, up to 20 descendants and its three nearest ancestors. */
const focusSignature = () => {
  const el = document.activeElement as HTMLElement;
  const keys = ["outlineStyle", "outlineWidth", "outlineColor", "boxShadow", "borderTopColor", "borderBottomColor", "borderBottomWidth", "backgroundColor", "color", "textDecorationLine", "opacity"] as const;
  const up = [el.parentElement, el.parentElement?.parentElement, el.parentElement?.parentElement?.parentElement].filter(Boolean) as Element[];
  return [...up, el, ...el.querySelectorAll("*")].slice(0, 23).map((node) => {
    const s = getComputedStyle(node);
    return keys.map((k) => s[k]).join("|");
  }).join("#");
};
const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

for (const path of ["/en", "/zh-hant/products", "/en/services/seo-aeo", "/en/cases", "/en/contact"]) {
  test(`${path}: every element Tab reaches shows focus`, async ({ page, browserName }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path, { waitUntil: "load" });
    const invisible: string[] = [];
    let checked = 0;
    for (let i = 0; i < 40; i++) {
      // Playwright's WebKit Tab reaches buttons and summaries only, so it presses Alt+Tab (helpers/keys.ts).
      await page.keyboard.press(tabKey(browserName));
      await page.evaluate(frames);
      if (await page.evaluate(() => document.activeElement === document.body)) continue;
      const focused = await page.evaluate(focusSignature);
      const name = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        el.setAttribute("data-focus-probe", "");
        el.blur();
        return `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}"`;
      });
      await page.evaluate(frames);
      // Read the unfocused state, then hand focus back so the next Tab continues from here.
      const unfocused = await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>("[data-focus-probe]")!;
        const keys = ["outlineStyle", "outlineWidth", "outlineColor", "boxShadow", "borderTopColor", "borderBottomColor", "borderBottomWidth", "backgroundColor", "color", "textDecorationLine", "opacity"] as const;
        const up = [el.parentElement, el.parentElement?.parentElement, el.parentElement?.parentElement?.parentElement].filter(Boolean) as Element[];
        return [...up, el, ...el.querySelectorAll("*")].slice(0, 23).map((node) => {
          const s = getComputedStyle(node);
          return keys.map((k) => s[k]).join("|");
        }).join("#");
      });
      await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>("[data-focus-probe]")!;
        el.removeAttribute("data-focus-probe");
        el.focus();
      });
      checked++;
      if (focused === unfocused) invisible.push(name);
    }
    // A run that never left <body> checked nothing.
    expect(checked).toBeGreaterThan(0);
    expect(invisible).toEqual([]);
  });
}
