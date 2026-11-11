import { NextResponse, type NextRequest } from "next/server";
import { articleIndex } from "@/lib/resources";
import { knownLocalePaths } from "@/lib/pages";
import { knowledgePageCount } from "@/lib/resources";
import { localeMoves } from "@/lib/redirects";
import { notFoundDocument } from "@/lib/v52/not-found-document";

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

export function proxy(request: NextRequest) {
  const pathname = decodePath(request.nextUrl.pathname).replace(/\/+$/, "") || "/";
  if (passesThrough(pathname)) return NextResponse.next();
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
