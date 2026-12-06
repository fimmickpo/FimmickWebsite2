import { locales, type LegacyLocale } from "@/lib/i18n";
import { KNOWLEDGE_PAGE_SIZE, articleIndex, articleListing, eventIsoDate, hasEnglish, knowledgeArticles, legacyEvents } from "@/lib/resources";

/** A listed page for a CollectionPage's ItemList (lib/seo.ts webPageJsonLd). */
type Item = { name: string; path: string };

/** The articles one Knowledge Hub page lists, in its order, named as each card names them. */
export function knowledgeHubItems(locale: LegacyLocale, page: number): Item[] {
  return knowledgeArticles(locale)
    .slice((page - 1) * KNOWLEDGE_PAGE_SIZE, page * KNOWLEDGE_PAGE_SIZE)
    .map((a) => ({ name: articleListing(a, locale).meta.title, path: `/knowledge-hub/${a.slug}` }));
}

/**
 * The articles a category page lists. English pages list only genuinely English articles; the Chinese ones
 * live under zh-hant (8.1.1).
 */
export function categoryArticles(sections: string[], locale: LegacyLocale) {
  return articleIndex.filter((a) => a.locales.en?.section && sections.includes(a.locales.en.section) && (locale === "en" ? hasEnglish(a) : a.locales[locale] || a.locales.en));
}

/** The locales whose category page lists at least one article (the sitemap, hreflang and the hub's filter use only these). */
export const categoryLocales = (sections: string[]): LegacyLocale[] => locales.filter((l) => categoryArticles(sections, l).length > 0);

export const categoryItems = (sections: string[], locale: LegacyLocale): Item[] =>
  categoryArticles(sections, locale).map((a) => ({ name: articleListing(a, locale).meta.title, path: `/knowledge-hub/${a.slug}` }));

/** The events hub lists the (English-only) records on its English page; the Chinese pages point there. */
export function eventsHubItems(locale: LegacyLocale): Item[] {
  if (locale !== "en") return [];
  return [...legacyEvents].sort((a, b) => eventIsoDate(b.date).localeCompare(eventIsoDate(a.date))).map((e) => ({ name: e.title, path: `/events/${e.id}` }));
}
