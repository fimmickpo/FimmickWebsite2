import { expect, test } from "@playwright/test";
import { toHans } from "@/lib/hans";

// One control and corner set across every template (design audit items 1–2, 2 Dec 2026; tokens in
// app/styles/tokens.css). Buttons: 56 (primary action), 48, 44 (compact controls in demos and filters);
// the homepage hero's 60 px pill is spec-locked. Boxed surfaces: 8 (fields, small tiles), 16 (cards,
// panels, photographs) or a pill (chips, toggles). Headlines: one display size per width.

const PAGES = ["/en", "/en/products", "/en/products/geo", "/en/solutions/property", "/en/services", "/en/services/crm-sales", "/en/about", "/en/contact", "/en/cases", "/en/platform", "/en/industries/retail-ecommerce", "/en/functions/growth", "/en/case-studies/hotel-guest-experience-recovery", "/zh-hant/platform", "/zh-hans/contact"];

test("buttons, corners and headlines stay on the shared scale at 1440px", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const headlineSizes = new Set<number>();
  for (const path of PAGES) {
    await page.goto(path);
    const found = await page.evaluate(() => {
      const main = document.querySelector("main")!;
      const visible = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const buttons = [...main.querySelectorAll("a.btn, button.btn")].filter(visible).filter((e) => !e.closest(".c2-hero"))
        .map((e) => ({ h: Math.round(e.getBoundingClientRect().height), what: e.className }));
      const radii: { r: number; what: string }[] = [];
      for (const e of main.querySelectorAll("*")) {
        if (!visible(e) || e.closest(".c2-hero")) continue;
        const c = getComputedStyle(e);
        const r = parseFloat(c.borderTopLeftRadius);
        const boxed = parseFloat(c.borderTopWidth) > 0 || c.backgroundColor !== "rgba(0, 0, 0, 0)";
        const { width, height } = e.getBoundingClientRect();
        if (r > 0 && boxed && width > 120 && height > 40 && !e.matches("button.btn, a.btn")) radii.push({ r, what: `${e.tagName}.${e.className}` });
      }
      const h1 = main.querySelector("h1");
      return { buttons, radii, h1: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0 };
    });
    for (const b of found.buttons) expect([44, 48, 56], `${path}: ${b.what} is ${b.h}px`).toContain(b.h);
    for (const x of found.radii) expect(x.r === 8 || x.r === 16 || x.r >= 999, `${path}: ${x.what} radius ${x.r}`).toBe(true);
    // Solution pages set the name as a small h1 label and the promise as the display line (see v52-pages.css).
    if (path !== "/en" && !path.startsWith("/en/solutions/") && found.h1 > 30) headlineSizes.add(Math.round(found.h1));
  }
  // English and Chinese each have one display size.
  expect([...headlineSizes].length, `headline sizes: ${[...headlineSizes].join(", ")}`).toBeLessThanOrEqual(2);
});

// Round 3: every page ends on the same closing panel: inside the page grid (not full bleed), rounded,
// with white space between it and the footer. Round 8: Partners' "Apply" box joins it, at full panel width
// (it first rendered 558 px wide, its text one word per line, under the .lead paragraph cap).
test("pages end on one closing panel, separated from the footer", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ["/en/products", "/en/products/geo", "/en/solutions/property", "/en/services", "/en/about", "/en/cases", "/en/platform", "/en/case-studies/hotel-guest-experience-recovery", "/en/partners", "/zh-hant/partners"]) {
    await page.goto(path);
    const r = await page.evaluate(() => {
      const panels = [...document.querySelectorAll("main section.final>.container, main .container>section.final:not(:has(>.container)), main .cta-band, main div.lead:has(>a.btn):not(:has(form))")];
      const panel = panels.at(-1)!;
      const box = panel.getBoundingClientRect();
      const footer = document.querySelector(".site-footer")!.getBoundingClientRect();
      return { left: box.left, width: box.width, radius: parseFloat(getComputedStyle(panel).borderTopLeftRadius), gap: footer.top - box.bottom };
    });
    expect(r.left, `${path}: panel inside the grid`).toBeGreaterThan(100);
    expect(r.width, path).toBeLessThan(1300);
    expect(r.width, `${path}: full panel width`).toBeGreaterThan(1000);
    expect(r.radius, path).toBe(16);
    expect(r.gap, `${path}: space before the footer`).toBeGreaterThanOrEqual(40);
  }
});

// The hero uses the page grid: desktop puts copy left and the orb plate in the right column; 1100px
// and below stacks copy above the 16:9 plate. Check no copy clips and no text touches the particle field.
test("the homepage hero copy stays clear of the orb and is never clipped at every window shape", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [w, h] of [[390, 844], [768, 1024], [901, 1000], [1024, 768], [1024, 1366], [1101, 768], [1180, 900], [1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const locale of ["en", "zh-hant", "zh-hans"]) {
      await page.goto(`/${locale}`);
      const r = await page.evaluate(() => {
        const hero = document.querySelector(".c2-hero")!;
        const img = hero.querySelector(".c2-poster") as HTMLElement;
        const box = img.getBoundingClientRect();
        const particlesLeft = box.left + box.width * (285 / 960);
        let copyRight = 0;
        let copyBottom = 0;
        for (const e of hero.querySelectorAll(".c2-copy h1, .c2-copy p, .c2-copy .c2-ctas a")) {
          const range = document.createRange();
          range.selectNodeContents(e);
          for (const rect of range.getClientRects()) {
            copyRight = Math.max(copyRight, rect.right);
            copyBottom = Math.max(copyBottom, rect.bottom);
          }
        }
        return { particlesLeft, copyRight, copyBottom, posterTop: box.top, heroBottom: hero.getBoundingClientRect().bottom };
      });
      if (w >= 1101) {
        expect(r.particlesLeft - r.copyRight, `${locale} ${w}x${h}: particle field clear of copy`).toBeGreaterThanOrEqual(16);
      } else {
        expect(r.posterTop, `${locale} ${w}x${h}: poster below copy`).toBeGreaterThanOrEqual(r.copyBottom - 1);
      }
      expect(r.copyBottom, `${locale} ${w}x${h}: copy within hero`).toBeLessThanOrEqual(r.heroBottom + 1);
    }
  }
});

// Round 7: forms. The required consent sits above the actions on its own row (it read after the submit
// button in the two-column grid), and after a submit attempt every failing field is marked, not only the
// one the browser's bubble points at. The closing panel's email is a link.
test("lead forms put consent before the actions and mark failing fields after a submit attempt", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ["/en/contact", "/en/scan", "/zh-hant/contact"]) {
    await page.goto(path);
    const form = page.locator("form[data-lead-form]").first();
    const layout = await form.evaluate((f) => {
      const consent = f.querySelector(".consents")!.getBoundingClientRect();
      const submit = f.querySelector("button[type=submit]")!.getBoundingClientRect();
      return { consentBottom: consent.bottom, submitTop: submit.top, consentWidth: consent.width, formWidth: f.getBoundingClientRect().width };
    });
    expect(layout.consentBottom, `${path}: consent above the submit button`).toBeLessThanOrEqual(layout.submitTop);
    expect(layout.consentWidth, `${path}: consent spans the form`).toBeGreaterThan(layout.formWidth * 0.9);
    const red = (sel: string) => form.locator(sel).first().evaluate((e) => getComputedStyle(e).borderTopColor);
    const before = await red("input[name=company]");
    await form.locator("input[type=email]").fill("not-an-email");
    await form.locator("button[type=submit]").click();
    await expect.poll(() => red("input[name=company]"), `${path}: untouched required field marked after submit`).toBe("rgb(161, 27, 58)");
    await expect.poll(() => red("input[type=email]"), `${path}: bad email marked`).toBe("rgb(161, 27, 58)");
    expect(await red("input[name=phone]"), `${path}: optional field not marked`).toBe(before);
  }
});

test("the closing panel's email is a link", async ({ page }) => {
  for (const path of ["/en/products/geo", "/en/solutions/property", "/zh-hant/products", "/zh-hans"]) {
    await page.goto(path);
    // Solution pages close on the industry-page enquiry band (.cta-band), which keeps the email link.
    await expect(page.locator("main :is(section.final, .cta-band) .note a[href='mailto:business@fimmick.com']").last(), path).toBeVisible();
  }
});

// Round 8: the Privacy, Terms and Cookies section index, built from their own headings (lib/v52/pages/section-index.ts).
// zh-Hans shows the current English policy (as /zh-hans/data-deletion does), not the older content/legal.ts text.
const INDEXED = [
  { id: "privacy", count: 14, far: "s7-6", mid: "s4" },
  { id: "terms", count: 10, far: "s8", mid: "s3" },
  { id: "cookies", count: 6, far: "s4", mid: "s2" },
];
for (const { id, count, far, mid } of INDEXED) test(`${id} lists its sections beside the text and each entry jumps to its heading`, async ({ page }) => {
  for (const locale of ["en", "zh-hant", "zh-hans"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${locale}/${id}`);
    const index = page.locator("main #legal-body nav.legal-index");
    await expect(index.locator("a"), locale).toHaveCount(count);
    await expect(index.locator(".legal-index-label"), locale).toHaveText({ en: "On this page", "zh-hant": "本頁內容", "zh-hans": "本页内容" }[locale]!);
    const h2s = await page.locator("main #legal-body h2").evaluateAll((hs) => hs.map((h) => `#${h.id}`));
    expect(await index.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href"))), locale).toEqual(h2s);
    // beside the text from 1024 px
    const nav = (await index.boundingBox())!;
    const text = (await page.locator("main #legal-body h2").first().boundingBox())!;
    expect(nav.x, `${locale}: index right of the text`).toBeGreaterThanOrEqual(text.x + text.width);
    // an entry far down the page lands its heading below the header
    await index.locator(`a[href='#${far}']`).click();
    await expect(page).toHaveURL(new RegExp(`#${far}$`));
    // (smooth scrolling: wait for the heading to arrive)
    await expect.poll(() => page.locator(`#${far}`).evaluate((h) => { const t = h.getBoundingClientRect().top; return t >= 0 && t < 300; }), `${locale}: heading near the top`).toBe(true);
    const target = await page.locator(`#${far}`).evaluate((h) => ({ top: h.getBoundingClientRect().top, header: document.querySelector(".site-header")!.getBoundingClientRect().bottom }));
    expect(target.top, `${locale}: heading clear of the header`).toBeGreaterThanOrEqual(target.header);
    // mid-page, the index stays in view (near the end it leaves with the end of the text, as sticky does)
    await index.locator(`a[href='#${mid}']`).click();
    await expect.poll(() => page.locator(`#${mid}`).evaluate((h) => { const t = h.getBoundingClientRect().top; return t >= 0 && t < 300; }), `${locale}: back to ${mid}`).toBe(true);
    const after = (await index.boundingBox())!;
    expect(after.y, `${locale}: index sticks in view`).toBeGreaterThanOrEqual(0);
    expect(after.y + after.height, `${locale}: index fits the window`).toBeLessThanOrEqual(900);
    // phones: the index comes before the first section, inside the page width
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}/${id}`);
    const order = await page.locator("main #legal-body nav.legal-index").evaluate((n) => [...n.parentElement!.children].map((c) => c.tagName));
    expect(order.indexOf("NAV"), locale).toBe(order.indexOf("H2") - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  }
});

// 4 Dec 2026: zh-Hans policies show the current English policy (as /zh-hans/data-deletion does), not the
// older text in content/legal.ts (terms had 9 sections against 10; privacy had no section 7).
// 6 Dec 2026: terms and cookies show the current zh-Hant policy converted to Simplified (lib/hans), with
// the same sections as English; privacy stays English until its zh-Hant text is brought up to date.
// 8 Dec 2026: the zh-Hant privacy policy is current, so zh-Hans privacy converts it like the other two.
test("zh-Hans policies show the current policy, styled like the other locales", async ({ page }) => {
  const headings = () => page.locator("main #legal-body > h2, main #legal-body h2").allInnerTexts();
  for (const id of ["privacy", "terms", "cookies"]) {
    await page.goto(`/en/${id}`);
    const en = await headings();
    await page.goto(`/zh-hant/${id}`);
    const hant = await headings();
    await page.goto(`/zh-hans/${id}`);
    await expect(page.locator("html"), id).toHaveAttribute("lang", "zh-Hans");
    const hans = await headings();
    expect(hans, id).toEqual(hant.map(toHans));
    expect(hans.length, id).toBe(en.length);
    expect(await page.locator("main #legal-body").evaluate((b) => getComputedStyle(b).fontSize), id).toBe("16px");
    await expect(page.locator("main .archive-banner"), id).toHaveCount(0);
  }
});
