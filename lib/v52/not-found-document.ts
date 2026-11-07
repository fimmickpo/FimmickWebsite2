import { zh, type Locale } from "@/lib/i18n";
import { notFoundCss } from "@/components/shell/not-found-css";
import { v52Chrome } from "@/lib/v52/catalog";
import { applyLocaleNav } from "@/lib/v52/locale-switch";

const LOCALES = ["en", "zh-hant", "zh-hans"] as const;
const HTML_LANG: Record<Locale, string> = { en: "en", "zh-hant": "zh-Hant-HK", "zh-hans": "zh-Hans" };
const LINK_LANG = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
const LINK_TEXT = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };
const ENGLISH_H1 = "We couldn’t find that page";

export function localeOfPath(pathname: string): Locale | null {
  const match = pathname.match(/^\/(en|zh-hant|zh-hans)(?=\/|$)/);
  return (match?.[1] as Locale) ?? null;
}

function escapeText(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function homeNav(className: string) {
  const links = LOCALES.map((code) => `<a href="/${code}" lang="${LINK_LANG[code]}" hreflang="${LINK_LANG[code]}">${LINK_TEXT[code]}</a>`).join("");
  return `<nav class="${className}" aria-label="Language">${links}</nav>`;
}

export function headingFor(pathname: string, locale = localeOfPath(pathname)) {
  if (locale === "zh-hant") return "找不到此頁面";
  if (locale === "zh-hans") return "找不到此页面";
  return ENGLISH_H1;
}

export function titleFor(pathname: string, locale = localeOfPath(pathname)) {
  if (!locale || locale === "en") return "Page not found | FIMMICK";
  return `${headingFor(pathname, locale)} | FIMMICK`;
}

function localeBody(pathname: string, locale: Locale) {
  const chinese = locale !== "en";
  const base = `/${locale}`;
  const links = (chinese
    ? [["/solutions", "業務解決方案"], ["/services", "專業服務"], ["/industries", "行業應用"], ["/resources", "資源中心"], ["/contact", "聯絡我們"]]
    : [["/solutions", "Solutions"], ["/services", "Services"], ["/industries", "Industries"], ["/resources", "Resources"], ["/contact", "Contact"]]
  ).map(([path, label]) => [path, chinese ? zh(label, locale) : label]);
  const record = chinese
    ? { label: zh("請求紀錄", locale), address: zh("地址", locale), status: zh("狀態", locale), returned: zh("已退回", locale), reason: zh("原因", locale), why: zh("此地址沒有已批准的頁面。", locale), next: zh("下一步", locale), then: zh("已附上五個起點。", locale) }
    : { label: "Request record", address: "Address", status: "Status", returned: "Returned", reason: "Reason", why: "No approved page at this address.", next: "Next step", then: "Five starting points attached." };
  const home = chinese ? zh("返回首頁", locale) : "Go to the homepage";
  const moved = chinese ? zh("頁面可能已移動，請從以下位置繼續瀏覽。", locale) : "The page may have moved. Try one of these starting points.";
  const items = links.map(([path, label]) => `<li><a class="btn btn-secondary btn-sm" href="${base}${path}">${escapeText(label)}</a></li>`).join("");
  return `<section class="nf"><div class="container nf__grid"><div class="stack"><p class="eyebrow">404</p><h1>${escapeText(headingFor(pathname, locale))}</h1><p>${escapeText(moved)}</p><ul class="nf-starts">${items}</ul><p><a class="btn btn-primary" href="${base}">${escapeText(home)}</a></p></div><div class="nf__record" aria-hidden="true"><p class="nf__record-label">${escapeText(record.label)}</p><dl><div><dt>${escapeText(record.address)}</dt><dd class="nf__path">${escapeText(pathname)}</dd></div><div><dt>${escapeText(record.status)}</dt><dd><span class="nf__stamp">${escapeText(record.returned)}</span></dd></div><div><dt>${escapeText(record.reason)}</dt><dd>${escapeText(record.why)}</dd></div><div><dt>${escapeText(record.next)}</dt><dd>${escapeText(record.then)}</dd></div></dl></div></div></section>`;
}

/**
 * Finished 404 document. The header, both language navs, and the h1 are real
 * body elements, so a reader that ignores template, script, and style still
 * sees them. The proxy returns this directly and does not fetch the deployment.
 */
export function notFoundDocument(pathname: string) {
  const locale = localeOfPath(pathname);
  const shell: Locale = locale ?? "en";
  const chrome = v52Chrome(shell);
  const header = locale
    ? applyLocaleNav(chrome.header, pathname)
    : chrome.header.replace(/<nav class="lang"[\s\S]*?<\/nav>/, homeNav("lang")).replace(/<nav class="mm-lang"[\s\S]*?<\/nav>/, homeNav("mm-lang"));
  const main = locale
    ? localeBody(pathname, locale)
    : `<h1>${escapeText(ENGLISH_H1)}</h1><p lang="zh-Hant-HK">找不到此頁面</p>`;
  return `<!DOCTYPE html><html lang="${HTML_LANG[shell]}"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${escapeText(titleFor(pathname, locale))}</title><meta name="robots" content="noindex, nofollow"/><link rel="stylesheet" href="/v52/scoped.css"/><style>${notFoundCss}.nf-starts{display:flex;flex-wrap:wrap;gap:8px;margin:24px 0 0;padding:0;list-style:none}.nf-starts li{margin:0}</style></head><body><div class="v52-chrome">${header}</div><main id="main" class="v52-page">${main}</main><div class="v52-chrome">${chrome.footer}</div><script>(function(){var path=location.pathname.slice(0,80);var referrer="direct";if(document.referrer){try{referrer=new URL(document.referrer).hostname;}catch(e){referrer="direct";}}var layer=window.dataLayer=window.dataLayer||[];layer.push({event:"page_not_found",path:path,referrer:referrer});})();</script></body></html>`;
}
