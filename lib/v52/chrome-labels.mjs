/**
 * Header aria-labels per locale (new copy, flagged for Tess before merge), dependency-free so both the
 * app (lib/v52/locale-switch.ts) and the R9 chrome extractor (scripts/v52/extract-chrome.mjs) use it.
 */
export const chromeAria = {
  en: { main: "Main", language: "Language", home: "FIMMICK home", menu: "Menu", closeMenu: "Close menu" },
  "zh-hant": { main: "主選單", language: "語言", home: "FIMMICK 首頁", menu: "選單", closeMenu: "關閉選單" },
  "zh-hans": { main: "主菜单", language: "语言", home: "FIMMICK 首页", menu: "菜单", closeMenu: "关闭菜单" },
};

/** The catalog chrome's English header aria-labels → the locale's. */
export function localiseChromeLabels(html, locale) {
  const labels = chromeAria[locale ?? "en"];
  return html
    .replace(/aria-label="Main"/g, `aria-label="${labels.main}"`)
    .replace(/aria-label="FIMMICK home"/g, `aria-label="${labels.home}"`)
    .replace(/aria-label="Menu"/g, `aria-label="${labels.menu}"`)
    .replace(/aria-label="Close menu"/g, `aria-label="${labels.closeMenu}"`);
}
