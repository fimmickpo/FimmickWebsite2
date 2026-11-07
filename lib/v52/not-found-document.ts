import { readFileSync } from "node:fs";
import { join } from "node:path";
import { zh, type Locale } from "@/lib/i18n";
import { notFoundCss } from "@/components/shell/not-found-css";
import { v52Chrome } from "@/lib/v52/catalog";
import { applyLocaleNav, localeSwitchNav } from "@/lib/v52/locale-switch";

const LOCALES = ["en", "zh-hant", "zh-hans"] as const;
const HTML_LANG: Record<Locale, string> = { en: "en", "zh-hant": "zh-Hant-HK", "zh-hans": "zh-Hans" };
const LINK_LANG = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
const LINK_TEXT = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };
const ENGLISH_H1 = "We couldn’t find that page";

/** Styles the original locale layout already loads. Inlined so the standalone 404 can use the same classes. */
const LOCALE_SHEETS = ["tokens.css", "base.css", "components.css", "shell.css", "pages.css", "editorial.css", "award.css"];
/** Styles the original prefixless global 404 already loads. */
const PREFIXLESS_SHEETS = ["tokens.css", "base.css", "components.css", "pages.css", "editorial.css"];

/**
 * Shown only when scripting is off and the desktop language nav is hidden.
 * Ordinary pages do not include this. The catalog header rules are unchanged.
 */
const FALLBACK_CSS = `.nf-lang{display:none}@media (max-width:1023px){html:not(.js) .nf-lang{display:flex;gap:8px;margin:0 0 12px;padding:8px 0;background:var(--card,#fff)}.nf-lang a{flex:1;min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;border:1px solid var(--line,#e6e6e4);border-radius:8px;text-decoration:none;font-weight:700;color:var(--text,#343434)}}`;

const sheetCache = new Map<string, string>();
function sheets(names: readonly string[]) {
  const key = names.join(",");
  const cached = sheetCache.get(key);
  if (cached) return cached;
  const css = names.map((name) => readFileSync(join(process.cwd(), "app/styles", name), "utf8")).join("\n");
  sheetCache.set(key, css);
  return css;
}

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
  if (!locale) return "404 — Page not found | FIMMICK";
  if (locale === "en") return "Page not found | FIMMICK";
  return `${headingFor(pathname, locale)} | FIMMICK`;
}

/** Same accessible name as Headline, including the English accent phrase. */
function headingHtml(locale: Locale | null) {
  if (locale === "zh-hant" || locale === "zh-hans") return `<h1>${escapeText(headingFor("", locale))}</h1>`;
  return `<h1><span>We couldn’t </span><em class="accent">find that page</em></h1>`;
}

function localeBody(pathname: string, locale: Locale) {
  const chinese = locale !== "en";
  const base = `/${locale}`;
  const links = (chinese
    ? [["/solutions", "業務解決方案"], ["/services", "專業服務"], ["/industries", "行業應用"], ["/resources", "資源中心"], ["/contact", "聯絡我們"]]
    : [["/solutions", "Solutions"], ["/services", "Services"], ["/industries", "Industries"], ["/resources", "Resources"], ["/contact", "Contact"]]
  ).map(([path, label]) => [path, chinese ? zh(label, locale) : label] as const);
  const record = chinese
    ? { label: zh("請求紀錄", locale), address: zh("地址", locale), status: zh("狀態", locale), returned: zh("已退回", locale), reason: zh("原因", locale), why: zh("此地址沒有已批准的頁面。", locale), next: zh("下一步", locale), then: zh("已附上五個起點。", locale) }
    : { label: "Request record", address: "Address", status: "Status", returned: "Returned", reason: "Reason", why: "No approved page at this address.", next: "Next step", then: "Five starting points attached." };
  const home = chinese ? zh("返回首頁", locale) : "Go to the homepage";
  const moved = chinese ? zh("頁面可能已移動，請從以下位置繼續瀏覽。", locale) : "The page may have moved. Try one of these starting points.";
  const items = links.map(([path, label]) => `<li><a class="chip" href="${base}${path}">${escapeText(label)}</a></li>`).join("");
  return `<section class="nf"><div class="container nf__grid"><div class="stack"><p class="eyebrow">404</p>${headingHtml(locale)}<p class="lead">${escapeText(moved)}</p><ul class="chips" style="margin-top:24px">${items}</ul><p style="margin-top:24px"><a class="btn" href="${base}">${escapeText(home)}</a></p></div><div class="nf__record" aria-hidden="true"><p class="nf__record-label">${escapeText(record.label)}</p><dl><div><dt>${escapeText(record.address)}</dt><dd class="nf__path">${escapeText(pathname)}</dd></div><div><dt>${escapeText(record.status)}</dt><dd><span class="nf__stamp">${escapeText(record.returned)}</span></dd></div><div><dt>${escapeText(record.reason)}</dt><dd>${escapeText(record.why)}</dd></div><div><dt>${escapeText(record.next)}</dt><dd>${escapeText(record.then)}</dd></div></dl></div></div></section>`;
}

/** Original prefixless body: logo, accented heading, Chinese lead, and the four starting links. */
function prefixlessBody() {
  return `<div class="container stack"><img src="/brand/fimmick-logo-248.webp" width="124" height="31" alt="FIMMICK" /><p class="eyebrow" style="margin-top:32px">404</p>${headingHtml(null)}<p class="lead" lang="zh-Hant-HK">找不到此頁面</p><div class="btn-row" style="margin-top:24px"><a class="btn" href="/en">English home</a><a class="btn btn--ghost" href="/zh-hant" lang="zh-Hant-HK">繁體中文首頁</a><a class="btn btn--ghost" href="/zh-hans" lang="zh-Hans">简体中文首页</a><a class="btn btn--ghost" href="/en/contact">Contact</a></div></div>`;
}

/**
 * Finished 404 document. Header, both catalog language navs, the no-JS fallback,
 * and the h1 are real body elements. The proxy returns this directly.
 */
export function notFoundDocument(pathname: string) {
  const locale = localeOfPath(pathname);
  const shell: Locale = locale ?? "en";
  const chrome = v52Chrome(shell);
  const header = locale
    ? applyLocaleNav(chrome.header, pathname)
    : chrome.header.replace(/<nav class="lang"[\s\S]*?<\/nav>/, homeNav("lang")).replace(/<nav class="mm-lang"[\s\S]*?<\/nav>/, homeNav("mm-lang"));
  const fallback = locale ? localeSwitchNav("nf-lang", pathname) : homeNav("nf-lang");
  const main = locale
    ? `<main id="main" class="legacy-main">${fallback}${localeBody(pathname, locale)}</main>`
    : `<main id="main" class="nf legacy-main">${fallback}${prefixlessBody()}</main>`;
  const noto = locale && locale !== "en" ? `<link rel="stylesheet" href="/fonts/noto-sans-tc.css"/>` : "";
  const css = `${sheets(locale ? LOCALE_SHEETS : PREFIXLESS_SHEETS)}\n${locale ? notFoundCss : ""}\n${FALLBACK_CSS}`;
  return `<!DOCTYPE html><html lang="${HTML_LANG[shell]}"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${escapeText(titleFor(pathname, locale))}</title><meta name="robots" content="noindex, nofollow"/><link rel="stylesheet" href="/v52/scoped.css"/>${noto}<style>${css}</style><script>document.documentElement.classList.add("js")</script></head><body><div class="v52-chrome">${header}</div>${main}<div class="v52-chrome">${chrome.footer}</div><script>(function(){var path=location.pathname.slice(0,80);var referrer="direct";if(document.referrer){try{referrer=new URL(document.referrer).hostname;}catch(e){referrer="direct";}}var layer=window.dataLayer=window.dataLayer||[];layer.push({event:"page_not_found",path:path,referrer:referrer});})();</script></body></html>`;
}
