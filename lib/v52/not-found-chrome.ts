import type { Locale } from "@/lib/i18n";
import chrome from "./not-found-chrome.json";

/** Exact `chrome` object from the catalog. Ordinary pages keep the shared loader. */
export const notFoundChromeHtml = chrome as Record<Locale, string>;

export function notFoundChrome(locale: Locale): { header: string; footer: string } {
  const html = notFoundChromeHtml[locale];
  const at = html.indexOf("<footer");
  if (at < 0) throw new Error("v5.2 chrome has no footer");
  return { header: html.slice(0, at), footer: html.slice(at) };
}
