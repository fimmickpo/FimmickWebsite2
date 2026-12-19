import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { V52MediaBody } from "@/components/v52/V52MediaBody";
import { V52ProductBody } from "@/components/v52/V52ProductBody";
import { ProductsHubBody } from "@/components/v53/ProductsHubBody";
import { productDetail } from "@/lib/v52/pages/products";
import { v52ContentLocale } from "@/components/v52/V52PageBody";
import { LocaleChrome, LocaleFooter } from "@/components/v52/LocaleChrome";
import type { Locale } from "@/lib/i18n";
import { tokens } from "./html-tokens";

/**
 * React escapes ' and " in text as &#x27; and &quot;; the approved copy (and the catalog it came from)
 * writes them as characters. Text-node only, so attribute values keep their quoting: still valid HTML,
 * and copy assertions can quote the sentence as written.
 */
const plainQuotes = (html: string) => html.split(/(<[^>]+>)/).map((part) => (part.startsWith("<") ? part : part.replace(/&#x27;/g, "'").replace(/&quot;/g, '"'))).join("");

/** The published HTML of a v5.2 page body (what the site renders, from typed content). */
export function publishedMain(locale: Locale, id: string): string {
  if (id === "products") return plainQuotes(renderToStaticMarkup(createElement(ProductsHubBody, { locale })));
  const Body = productDetail(id, v52ContentLocale(id, locale)) ? V52ProductBody : V52MediaBody;
  return plainQuotes(renderToStaticMarkup(createElement(Body, { id, locale })));
}

/** React 19 emits a preload hint for the header logo; Next hoists it into <head>, it is not chrome markup. */
const withoutHoistedPreload = (html: string) => html.replace(/^<link rel="preload" as="image" href="[^"]*"\/>/, "");

/** The published header (with menu and sticky bar) and footer, for a pathname. */
export function publishedChrome(locale: Locale, pathname = `/${locale}`): { header: string; footer: string } {
  return {
    header: plainQuotes(withoutHoistedPreload(renderToStaticMarkup(createElement(LocaleChrome, { locale, pathname })))),
    footer: plainQuotes(withoutHoistedPreload(renderToStaticMarkup(createElement(LocaleFooter, { locale })))),
  };
}

/** A stable fingerprint of published HTML: sha256 of its token stream, and the token count. */
export function fingerprint(html: string): string {
  const t = tokens(html);
  return `${t.length}:${createHash("sha256").update(t.join("\n")).digest("hex").slice(0, 32)}`;
}
