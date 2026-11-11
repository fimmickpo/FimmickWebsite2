/**
 * Knowledge Hub listing rules with no imports, so next.config.ts can use them as well as the site.
 * The language switch links to the same page number in every locale; next.config.ts sends a page
 * number a locale does not have to that locale's hub.
 */
export const KNOWLEDGE_PAGE_SIZE = 18;

export type KnowledgeLocale = "en" | "zh-hant" | "zh-hans";
type Entry = { locales: { en?: { contentLanguage: string }; "zh-hant"?: unknown; "zh-hans"?: unknown } };

/** Whether a locale's Knowledge Hub lists the article. English lists only genuinely English articles (8.1.1). */
export function listedIn(article: Entry, locale: KnowledgeLocale): boolean {
  if (locale === "en") return article.locales.en?.contentLanguage === "en";
  if (locale === "zh-hans") return Boolean(article.locales["zh-hans"]);
  return Boolean(article.locales["zh-hant"] || article.locales.en);
}

export function pageCountFor(index: readonly Entry[], locale: KnowledgeLocale): number {
  return Math.max(1, Math.ceil(index.filter((article) => listedIn(article, locale)).length / KNOWLEDGE_PAGE_SIZE));
}
