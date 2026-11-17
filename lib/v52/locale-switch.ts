import { stripLocale, type Locale } from "@/lib/i18n";

const CODES = ["en", "zh-hant", "zh-hans"] as const;
export type LocaleCode = (typeof CODES)[number];

export const localeSwitchCodes = CODES;
export const localeSwitchShort: Record<LocaleCode, string> = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };
export const localeSwitchLang: Record<LocaleCode, string> = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };

/** Header aria-labels. New copy — flag for Tess before merge. */
export const chromeAria: Record<Locale, { main: string; language: string; home: string; menu: string; closeMenu: string }> = {
  en: { main: "Main", language: "Language", home: "FIMMICK home", menu: "Menu", closeMenu: "Close menu" },
  "zh-hant": { main: "主選單", language: "語言", home: "FIMMICK 首頁", menu: "選單", closeMenu: "關閉選單" },
  "zh-hans": { main: "主菜单", language: "语言", home: "FIMMICK 首页", menu: "菜单", closeMenu: "关闭菜单" },
};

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
  const labels = chromeLabels((locale ?? "en") as Locale);
  let next = html
    .replace(/<nav class="lang"[\s\S]*?<\/nav>/, localeSwitchNav("lang", pathname))
    .replace(/<nav class="mm-lang"[\s\S]*?<\/nav>/, localeSwitchNav("mm-lang", pathname));
  next = next
    .replace(/aria-label="Main"/g, `aria-label="${labels.main}"`)
    .replace(/aria-label="FIMMICK home"/g, `aria-label="${labels.home}"`)
    .replace(/aria-label="Menu"/g, `aria-label="${labels.menu}"`)
    .replace(/aria-label="Close menu"/g, `aria-label="${labels.closeMenu}"`);
  return next;
}
