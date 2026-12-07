import { stripLocale } from "@/lib/i18n";
import { articleIndex, hasEnglish, knowledgePageCount } from "@/lib/resources";
import { localeSwitchHref, type LocaleCode } from "@/lib/v52/locale-switch";

/** Knowledge Hub articles with no English version: their /en URL answers 308 to zh-hant (next.config.ts). */
const noEnglish = new Set(articleIndex.filter((a) => !hasEnglish(a)).map((a) => a.slug));

/**
 * The header language link for a page (server side). It is the same page in the other locale, except that
 * an English link on a Chinese-only Knowledge Hub article goes to the English Knowledge Hub. Its /en URL
 * only redirects back to the Chinese page, so the link would change nothing. A Knowledge Hub list page the
 * other locale does not have (English lists fewer articles, so it has fewer pages) links to that locale's
 * hub: the page-numbered URL would only answer 308 to it (next.config.ts).
 */
export function localeSwitchTarget(pathname: string, code: LocaleCode) {
  const { rest } = stripLocale(pathname || "/en");
  const article = rest.match(/^\/knowledge-hub\/([^/]+)$/);
  if (code === "en" && article && noEnglish.has(decodeURIComponent(article[1]))) return "/en/knowledge-hub";
  const listPage = rest.match(/^\/knowledge-hub\/page\/(\d+)$/);
  if (listPage && Number(listPage[1]) > knowledgePageCount(code)) return `/${code}/knowledge-hub`;
  return localeSwitchHref(pathname, code);
}
