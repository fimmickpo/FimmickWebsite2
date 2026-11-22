import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { V52PageBody } from "@/components/v52/V52PageBody";
import { LocaleChrome, LocaleFooter } from "@/components/v52/LocaleChrome";
import type { Locale } from "@/lib/i18n";
import { tokens } from "./html-tokens";

/** The published HTML of a v5.2 page body (what the site renders, from typed content). */
export function publishedMain(locale: Locale, id: string): string {
  return renderToStaticMarkup(createElement(V52PageBody, { id, locale }));
}

/** React 19 emits a preload hint for the header logo; Next hoists it into <head>, it is not chrome markup. */
const withoutHoistedPreload = (html: string) => html.replace(/^<link rel="preload" as="image" href="[^"]*"\/>/, "");

/** The published header (with menu and sticky bar) and footer, for a pathname. */
export function publishedChrome(locale: Locale, pathname = `/${locale}`): { header: string; footer: string } {
  return {
    header: withoutHoistedPreload(renderToStaticMarkup(createElement(LocaleChrome, { locale, pathname }))),
    footer: withoutHoistedPreload(renderToStaticMarkup(createElement(LocaleFooter, { locale }))),
  };
}

/** A stable fingerprint of published HTML: sha256 of its token stream, and the token count. */
export function fingerprint(html: string): string {
  const t = tokens(html);
  return `${t.length}:${createHash("sha256").update(t.join("\n")).digest("hex").slice(0, 32)}`;
}
