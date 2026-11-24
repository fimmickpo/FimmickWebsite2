import { NextResponse, type NextRequest } from "next/server";
import { articleIndex } from "@/lib/resources";
import { knownLocalePaths } from "@/lib/pages";
import { knowledgePageCount } from "@/lib/resources";
import { localeMoves } from "@/lib/redirects";
import { notFoundDocument } from "@/lib/v52/not-found-document";
import { negotiateLocale } from "@/lib/negotiate-locale";
import { REGION_COOKIE, consentRequired } from "@/lib/analytics/consent.mjs";

let known: Set<string> | null = null;
function knownPaths() {
  known ??= new Set(knownLocalePaths());
  return known;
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
    // Articles with no English page redirect to zh-hant (next.config.ts).
    const entry = articleIndex.find((item) => item.slug === article[1]);
    if (entry?.locales["zh-hant"] && (!entry.locales.en || entry.locales.en.contentLanguage !== "en")) return true;
  }
  const page = pathname.match(/^\/(?:en|zh-hant|zh-hans)\/knowledge-hub\/page\/(\d+)$/);
  if (page && Number(page[1]) <= maxKnowledgePage()) return true;
  return false;
}

let maxPage = 0;
function maxKnowledgePage() {
  maxPage ||= Math.max(knowledgePageCount("en"), knowledgePageCount("zh-hant"), knowledgePageCount("zh-hans"));
  return maxPage;
}

function decodePath(pathname: string) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

/**
 * Marks whether this visitor must opt in to analytics (lib/analytics/consent.mjs): "1" for the EU/EEA, the
 * UK and mainland China, "0" elsewhere, from Vercel's visitor-country header. The consent snippet and the
 * banner read it in the browser, so it is not HttpOnly; it carries no identifier. Without the header
 * (local builds), nothing is set and analytics keeps its previous default.
 */
export function withConsentRegion(request: NextRequest, response: NextResponse): NextResponse {
  const country = request.headers.get("x-vercel-ip-country");
  if (!country) return response;
  const value = consentRequired(country) ? "1" : "0";
  if (request.cookies.get(REGION_COOKIE)?.value !== value) {
    response.cookies.set(REGION_COOKIE, value, { path: "/", sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 30 });
  }
  return response;
}

export function proxy(request: NextRequest) {
  const pathname = decodePath(request.nextUrl.pathname).replace(/\/+$/, "") || "/";
  if (pathname === "/") {
    // The root goes to the visitor's language (Accept-Language), English by default. Temporary (307)
    // and varied on the header, so neither browsers nor the CDN keep one visitor's choice for another.
    const url = request.nextUrl.clone();
    url.pathname = `/${negotiateLocale(request.headers.get("accept-language"))}`;
    const response = NextResponse.redirect(url, 307);
    response.headers.set("vary", "Accept-Language");
    response.headers.set("cache-control", "private, no-cache");
    return response;
  }
  if (passesThrough(pathname)) return withConsentRegion(request, NextResponse.next());
  return new NextResponse(notFoundDocument(pathname), {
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
