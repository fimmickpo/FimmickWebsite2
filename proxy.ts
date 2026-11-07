import { NextResponse, type NextRequest } from "next/server";
import { articleIndex } from "@/lib/resources";
import { knownLocalePaths } from "@/lib/pages";
import { localeMoves } from "@/lib/redirects";
import { v52Chrome } from "@/lib/v52/catalog";
import { applyLocaleNav } from "@/lib/v52/locale-switch";
import type { Locale } from "@/lib/i18n";

const LOCALES = ["en", "zh-hant", "zh-hans"] as const;
const HTML_LANG: Record<Locale, string> = { en: "en", "zh-hant": "zh-Hant-HK", "zh-hans": "zh-Hans" };
const LINK_LANG = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
const LINK_TEXT = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };
const ENGLISH_H1 = "We couldn’t find that page";

let known: Set<string> | null = null;
function knownPaths() {
  known ??= new Set(knownLocalePaths());
  return known;
}

function localeOf(pathname: string): Locale | null {
  const match = pathname.match(/^\/(en|zh-hant|zh-hans)(?=\/|$)/);
  return (match?.[1] as Locale) ?? null;
}

function homeNav(className: string) {
  const links = LOCALES.map((code) => `<a href="/${code}" lang="${LINK_LANG[code]}" hreflang="${LINK_LANG[code]}">${LINK_TEXT[code]}</a>`).join("");
  return `<nav class="${className}" aria-label="Language">${links}</nav>`;
}

function passesThrough(pathname: string) {
  if (pathname === "/" || pathname === "/zh-hk" || pathname === "/zh-cn") return true;
  if (pathname.startsWith("/zh-hk/") || pathname.startsWith("/zh-cn/")) return true;
  if (pathname === "/knowledge-hub" || pathname.startsWith("/knowledge-hub/")) return true;
  if (pathname === "/events" || pathname.startsWith("/events/")) return true;
  if (/^\/(en|zh-hant|zh-hans)\/knowledge-hub\/page\/1$/.test(pathname)) return true;
  const last = pathname.split("/").pop() || "";
  if (last.includes(".") || last === "opengraph-image" || last === "twitter-image" || last === "icon" || last === "apple-icon") return true;
  if (knownPaths().has(pathname)) return true;
  const moved = pathname.match(/^\/(?:en|zh-hant|zh-hans)(\/.*)$/);
  if (moved) {
    const rest = moved[1].replace(/\/+$/, "") || "/";
    if (localeMoves.some((move) => rest === move.from || (move.subpaths && rest.startsWith(`${move.from}/`)))) return true;
  }
  const article = pathname.match(/^\/en\/knowledge-hub\/([^/]+)$/);
  if (article) {
    const entry = articleIndex.find((item) => item.slug === article[1]);
    if (entry?.locales.en && entry.locales.en.contentLanguage !== "en") return true;
  }
  return false;
}

function notFoundHtml(pathname: string) {
  const locale = localeOf(pathname);
  const shell: Locale = locale ?? "en";
  const chrome = v52Chrome(shell);
  const header = locale
    ? applyLocaleNav(chrome.header, pathname)
    : chrome.header.replace(/<nav class="lang"[\s\S]*?<\/nav>/, homeNav("lang")).replace(/<nav class="mm-lang"[\s\S]*?<\/nav>/, homeNav("mm-lang"));
  const heading = locale === "zh-hant" ? "找不到此頁面" : locale === "zh-hans" ? "找不到此页面" : ENGLISH_H1;
  const title = locale ? `${heading} | FIMMICK` : "Page not found | FIMMICK";
  const lead = locale ? "" : `<p class="lead" lang="zh-Hant-HK">找不到此頁面</p>`;
  return `<!DOCTYPE html><html lang="${HTML_LANG[shell]}"><head><meta charset="utf-8"/><title>${title}</title><meta name="robots" content="noindex, nofollow"/></head><body>${header}<main id="main"><h1>${heading}</h1>${lead}</main>${chrome.footer}</body></html>`;
}

function decodePath(pathname: string) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

export function proxy(request: NextRequest) {
  const pathname = decodePath(request.nextUrl.pathname).replace(/\/+$/, "") || "/";
  if (passesThrough(pathname)) return NextResponse.next();
  return new NextResponse(notFoundHtml(pathname), {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api/|favicon.ico|brand/|fonts/|assets/|v52/|media/).*)"],
};
