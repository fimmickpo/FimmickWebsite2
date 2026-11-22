import { stripLocale, type Locale } from "@/lib/i18n";
import { chromeAria as sharedChromeAria, localiseChromeLabels } from "@/lib/v52/chrome-labels.mjs";

const CODES = ["en", "zh-hant", "zh-hans"] as const;
export type LocaleCode = (typeof CODES)[number];

export const localeSwitchCodes = CODES;
export const localeSwitchShort: Record<LocaleCode, string> = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };
export const localeSwitchLang: Record<LocaleCode, string> = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };

/** Header aria-labels (shared with the R9 chrome extractor). */
export const chromeAria: Record<Locale, { main: string; language: string; home: string; menu: string; closeMenu: string }> = sharedChromeAria;

function chromeLabels(locale: Locale | null) {
  return chromeAria[locale ?? "en"];
}

/** Same-page locale href. Public routes are generated under every locale prefix. */
export function localeSwitchHref(pathname: string, code: LocaleCode) {
  const { rest } = stripLocale(pathname || "/en");
  return `/${code}${rest === "/" ? "" : rest}`;
}

export function localeSwitchNav(className: string, pathname: string) {
  const { locale } = stripLocale(pathname || "/en");
  const current = (locale ?? "en") as Locale;
  const labels = chromeLabels(current);
  const links = CODES.map((code) => {
    const currentAttr = code === current ? ' aria-current="true"' : "";
    return `<a href="${localeSwitchHref(pathname, code)}" lang="${localeSwitchLang[code]}" hreflang="${localeSwitchLang[code]}"${currentAttr}>${localeSwitchShort[code]}</a>`;
  }).join("");
  return `<nav class="${className}" aria-label="${labels.language}">${links}</nav>`;
}

/** Replace the shared chrome's placeholder language navs with same-page links, and localise header aria-labels. */
export function applyLocaleNav(html: string, pathname: string) {
  const { locale } = stripLocale(pathname || "/en");
  const next = html
    .replace(/<nav class="lang"[\s\S]*?<\/nav>/, localeSwitchNav("lang", pathname))
    .replace(/<nav class="mm-lang"[\s\S]*?<\/nav>/, localeSwitchNav("mm-lang", pathname));
  return localiseChromeLabels(next, (locale ?? "en") as Locale);
}
