import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleNav } from "@/components/v52/LocaleChrome";
import { v52PageTree } from "@/components/v52/V52PageBody";
import { localeSwitchNav } from "@/lib/v52/locale-switch";
import { treeFaqItems } from "@/lib/v52/pages/tree";
import { faqItems } from "@/lib/v52/structured-data";
import { migratedProductSlugs } from "@/lib/v52/pages/products";
import type { Locale } from "@/lib/i18n";
import { tokens } from "../helpers/html-tokens";
import { publishedChrome, publishedMain } from "../helpers/published";

/**
 * R9 component behaviour that the golden fingerprints (tests/unit/r9-golden.test.ts) do not explain on
 * their own: FAQ data equals the visible FAQ, the locked hero keeps the hooks hero-c2.js drives, the
 * chrome has no inline handlers and per-path language links. (The catalog-equivalence suites retired with
 * the catalog bodies; their proof is the golden, recorded while they passed.)
 */
const locales: Locale[] = ["en", "zh-hant", "zh-hans"];

describe("R9 components", () => {
  const faqPages = [...migratedProductSlugs().map((s) => `products/${s}`), "scan"];
  const faqCases = faqPages.flatMap((id) => locales.map((locale) => [id, locale] as [string, Locale])).filter(([id, locale]) => v52PageTree(id, locale));
  it.each(faqCases)("%s (%s): FAQPage data equals the visible FAQ", (id, locale) => {
    expect(treeFaqItems(v52PageTree(id, locale)!)).toEqual(faqItems(publishedMain(locale, id)));
  });

  it.each(locales)("home (%s) keeps the locked C2 hero hooks hero-c2.js needs", (locale) => {
    const html = publishedMain(locale, "home");
    for (const hook of ['id="c2-hero"', 'data-orb="v2"', 'class="c2-video"', "muted=", 'class="c2-poster"', 'src="/media/motion/hero-orb-v2-poster.webp"', 'fetchPriority="high"', 'decoding="sync"', 'preload="none"', 'data-desktop="/media/motion/hero-orb-v2-1080p.mp4"', 'data-webm="/media/motion/hero-orb-v2-1080p.webm"', 'class="c2-pause"', 'class="c2-skip"', 'id="hero-cta"']) expect(html).toContain(hook);
    expect(html).toMatch(/class="c2-controls"[^>]*hidden=""/);
  });

  it.each(locales)("chrome (%s) has no inline handlers", (locale) => {
    const { header, footer } = publishedChrome(locale);
    expect(header + footer).not.toMatch(/\son[a-z]+=/);
    expect(header).toContain('class="hamburger"');
    expect(header).toContain('class="mm-close"');
  });

  const paths: [Locale, string][] = [["en", "/en"], ["en", "/en/products/geo"], ["zh-hant", "/zh-hant/services/seo-aeo"], ["zh-hans", "/zh-hans/contact"]];
  it.each(paths)("LocaleNav (%s, %s) equals localeSwitchNav and links the same page", (locale, pathname) => {
    for (const cls of ["lang", "mm-lang"]) expect(tokens(renderToStaticMarkup(createElement(LocaleNav, { className: cls, pathname })))).toEqual(tokens(localeSwitchNav(cls, pathname)));
    const rest = pathname.replace(/^\/[a-z-]+/, "");
    expect(publishedChrome(locale, pathname).header).toContain(`href="/zh-hans${rest}"`);
  });
});
