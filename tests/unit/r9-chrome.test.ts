import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleChrome, LocaleFooter, LocaleNav } from "@/components/v52/LocaleChrome";
import { applyLocaleNav, localeSwitchNav } from "@/lib/v52/locale-switch";
import { v52Catalog } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import type { Locale } from "@/lib/i18n";

/**
 * R9 (chrome): the header and footer components render the same chrome as the catalog after the public
 * render pass and applyLocaleNav (what LocaleChrome injected), for every locale and several pathnames,
 * except the five inline onclick handlers, which are deliberately dropped (ChromeBehavior handles those
 * clicks). Tags are compared as a browser parses them (attribute names lowercased, bare attributes as
 * "", <x/> as open + close).
 */
const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const VOID = new Set(["br", "input", "img", "hr"]);
function tokens(html: string): string[] {
  const out: string[] = [];
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      const m = part.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>$/);
      if (!m) throw new Error(`bad tag ${part}`);
      // Quoted, unquoted and bare attributes, as a browser parses them (bare = "").
      const attrs = [...m[3].matchAll(/([a-zA-Z-:]+)(?:="([^"]*)"|=([^\s"'>]+))?/g)]
        .filter(([, k]) => k !== "data-static")
        .map(([, k, q, u]) => `${k.toLowerCase()}=${decode(q ?? u ?? "")}`)
        .sort();
      const name = m[2].toLowerCase();
      out.push(`<${m[1]}${name}${attrs.length ? " " + attrs.join(" ") : ""}>`);
      // <path .../> is open + close, like <path ...></path>; void elements have no close either way.
      if (m[4] && !VOID.has(name)) out.push(`</${name}>`);
    } else {
      const text = decode(part).replace(/\s+/g, " ").trim();
      if (text) out.push(text);
    }
  }
  return out;
}

const locales: Locale[] = ["en", "zh-hant", "zh-hans"];
const paths: Record<Locale, string[]> = { en: ["/en", "/en/products/geo", "/en/cases"], "zh-hant": ["/zh-hant", "/zh-hant/services/seo-aeo"], "zh-hans": ["/zh-hans", "/zh-hans/contact"] };
const split = (locale: Locale) => {
  const html = v52Catalog().chrome[locale];
  const at = html.indexOf("<footer");
  return { header: html.slice(0, at), footer: html.slice(at) };
};
const noInlineHandlers = (html: string) => html.replace(/\sonclick="[^"]*"/g, "");
/** React 19 emits a preload hint for the header logo <img> (4.6 KB, above the fold); Next hoists it into <head>, it is not chrome markup. */
const withoutHoistedPreload = (html: string) => html.replace(/^<link rel="preload" as="image" href="[^"]*"\/>/, "");
const cases = locales.flatMap((locale) => paths[locale].map((path) => [locale, path] as [Locale, string]));

describe("R9: the chrome as components", () => {
  it.each(cases)("header (%s, %s) renders the same chrome, without inline handlers", (locale, pathname) => {
    const fromComponent = withoutHoistedPreload(renderToStaticMarkup(createElement(LocaleChrome, { locale, pathname })));
    const fromCatalog = `<div class="v52-chrome">${noInlineHandlers(applyLocaleNav(presentPublicHtml(split(locale).header, locale), pathname))}</div>`;
    expect(tokens(fromComponent)).toEqual(tokens(fromCatalog));
    expect(fromComponent).not.toMatch(/\sonclick=/);
  });

  it.each(locales)("footer (%s) renders the same chrome", (locale) => {
    const fromComponent = withoutHoistedPreload(renderToStaticMarkup(createElement(LocaleFooter, { locale })));
    expect(tokens(fromComponent)).toEqual(tokens(`<div class="v52-chrome">${presentPublicHtml(split(locale).footer, locale)}</div>`));
  });

  it.each(cases)("LocaleNav (%s, %s) equals localeSwitchNav", (_locale, pathname) => {
    for (const cls of ["lang", "mm-lang"]) expect(tokens(renderToStaticMarkup(createElement(LocaleNav, { className: cls, pathname })))).toEqual(tokens(localeSwitchNav(cls, pathname)));
  });

  it("the catalog chrome had exactly the five inline handlers ChromeBehavior replaces", () => {
    for (const locale of locales) expect(split(locale).header.match(/\sonclick="/g)?.length).toBe(5);
  });

  it("the extracted content is in step with the catalog", () => {
    expect(() => execFileSync("node", ["scripts/v52/extract-chrome.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
});
