import type { LegacyLocale } from "@/lib/i18n";
import { articleIndex, articleLocales, eventById, legacyEvents } from "@/lib/resources";
import { localeUrl } from "@/lib/seo";

/**
 * The Knowledge Hub write-up of an event shares its slug. It links to the page in this locale when the
 * article has one, else to the Traditional Chinese page (a Chinese-only article has no English page).
 */
export function eventArticle(id: string, locale: LegacyLocale) {
  const entry = articleIndex.find((a) => a.slug === id);
  if (!entry) return null;
  const locales = articleLocales(entry);
  const target = locales.includes(locale) || locale === "zh-hans" ? locale : locales.includes("zh-hant") ? "zh-hant" : locales[0];
  return target ? { path: `/${target}/knowledge-hub/${id}`, locale: target } : null;
}

/** The events either side of this one in the archive order (newest first). */
export function eventNeighbours(id: string) {
  const at = legacyEvents.findIndex((e) => e.id === id);
  return { newer: at > 0 ? legacyEvents[at - 1] : null, earlier: at >= 0 && at < legacyEvents.length - 1 ? legacyEvents[at + 1] : null };
}

/** The event a Knowledge Hub article writes up: they share a slug. */
export const articleEvent = (slug: string) => eventById(slug) ?? null;

/** The event's JSON-LD node id, on its canonical (English) page, so an article can name it in `about`. */
export const eventNodeId = (id: string) => `${localeUrl("en", `/events/${id}`)}#event`;
