import articleIndexJson from "@/content/legacy/article-index.json";
import eventsJson from "@/content/legacy/events.json";
import { explainerVideo, guides, workshopResource } from "@/content/resources";
import type { ResourceFormat, ResourceTopic } from "@/content/types";
import { t, type LegacyLocale, type Locale } from "./i18n";
import { KNOWLEDGE_PAGE_SIZE, listedIn, pageCountFor } from "./knowledge-paging";
import { filterRows, type ResourceFilter } from "./resource-filter";

export { PAGE_SIZE, type ResourceFilter } from "./resource-filter";

export type ArticleLocaleMeta = {
  title: string;
  summary: string;
  section: string | null;
  readTime: string | null;
  author: string;
  contentLanguage: string;
};
export type ArticleIndexEntry = {
  slug: string;
  topic: ResourceTopic;
  published: string;
  modified: string;
  locales: Partial<Record<LegacyLocale, ArticleLocaleMeta>>;
};
export type Block = { t: "h"; x: string } | { t: "p"; x: string } | { t: "ul"; items: string[] };

export type LegacyEvent = {
  id: string;
  title: string;
  summary: string;
  date: string;
  time: string | null;
  venue: string | null;
  language: string | null;
  format: string | null;
  body: string;
  sourceUrl: string;
};

export const articleIndex = articleIndexJson as ArticleIndexEntry[];
export const legacyEvents = eventsJson as LegacyEvent[];

/** The site relaunch: Knowledge Hub articles published before it carry the "Archive article" note. */
export const RELAUNCH_DATE = "2026-01-01";
export const isArchiveArticle = (published: string) => published < RELAUNCH_DATE;

/** Parse the legacy display date ("3 September 2025 (WED)") to ISO for sorting. */
/**
 * Whether an article has a genuine English version. Some "en" records hold Chinese text
 * (contentLanguage "zh-hant"); those articles live under zh-hant only (award pass 2, 8.1.1).
 */
export const hasEnglish = (a: ArticleIndexEntry) => a.locales.en?.contentLanguage === "en";

/** The locales an article has its own page in. */
export const articleLocales = (a: ArticleIndexEntry): LegacyLocale[] =>
  (["en", "zh-hant", "zh-hans"] as LegacyLocale[]).filter((l) => (l === "en" ? hasEnglish(a) : Boolean(a.locales[l])));

/**
 * The record an article page and every listing show for a locale: its own, else the English one when it
 * is genuinely English, else the Traditional Chinese one (8.1.1; listings follow the page since 8.3).
 */
export function articleListing(entry: ArticleIndexEntry, locale: LegacyLocale) {
  const own = locale === "en" ? hasEnglish(entry) : Boolean(entry.locales[locale]);
  const source: LegacyLocale = own ? locale : hasEnglish(entry) ? "en" : entry.locales["zh-hant"] ? "zh-hant" : (Object.keys(entry.locales)[0] as LegacyLocale);
  return { source, meta: entry.locales[source]!, own };
}

/** The lang attribute for text written in `contentLanguage` on a `locale` page, or undefined when they match. */
export function contentLang(contentLanguage: string, locale: LegacyLocale): string | undefined {
  const tags: Record<string, string> = { en: "en", "zh-hant": "zh-Hant-HK", "zh-hans": "zh-Hans" };
  const tag = tags[contentLanguage];
  return tag && tag !== tags[locale] ? tag : undefined;
}

/** Knowledge Hub listing: articles per page, the list a locale shows, and its page count (lib/knowledge-paging.ts). */
export { KNOWLEDGE_PAGE_SIZE };
export const knowledgeArticles = (locale: LegacyLocale) => articleIndex.filter((a) => listedIn(a, locale));
export const knowledgePageCount = (locale: LegacyLocale) => pageCountFor(articleIndex, locale);

export function eventIsoDate(display: string): string {
  const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const match = display.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (!match) {
    const year = display.match(/(\d{4})/);
    return year ? `${year[1]}-01-01` : "1970-01-01";
  }
  const month = months.indexOf(match[2]) + 1;
  return `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

/** Start and end in Hong Kong time (+08:00) from the display date and a time such as "3:00 – 4:30PM". */
export function eventTimes(e: LegacyEvent): { start: string; end: string } {
  const date = eventIsoDate(e.date);
  const [from, to] = (e.time ?? "").split(/[–-]/).map((part) => part.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap]m)?$/i));
  if (!from || !to) return { start: `${date}T00:00:00+08:00`, end: `${date}T23:59:00+08:00` };
  // "3:00 – 4:30PM": the start takes the end's AM/PM when it has none.
  const clock = (m: RegExpMatchArray, meridiem?: string) => {
    const pm = (m[3] ?? meridiem ?? "").toLowerCase() === "pm";
    return `${String((Number(m[1]) % 12) + (pm ? 12 : 0)).padStart(2, "0")}:${m[2] ?? "00"}:00`;
  };
  return { start: `${date}T${clock(from, to[3])}+08:00`, end: `${date}T${clock(to)}+08:00` };
}

const eventTopic = (e: LegacyEvent): ResourceTopic => {
  const t = `${e.title} ${e.summary}`.toLowerCase();
  if (/\bai\b|chatgpt|agent/.test(t)) return "ai-transformation";
  if (/e-commerce|ecommerce|retail|cross-border|shopline/.test(t)) return "commerce";
  if (/influencer|kol|creator|reels|social/.test(t)) return "creators-community";
  if (/crm|loyalty|data|cdp/.test(t)) return "data-intelligence";
  if (/graduate|career|d-day/.test(t)) return "company-news";
  return "marketing-channels";
};

export type ResourceItem = {
  id: string;
  format: ResourceFormat;
  topic: ResourceTopic;
  title: string;
  summary: string;
  date: string;
  /** Language the destination content is written in. */
  contentLanguage: "en" | "zh-hant" | "zh-hans" | "bilingual";
  href: string;
  status?: "past" | "on-request";
};

let cache: Partial<Record<Locale, ResourceItem[]>> = {};

export function allResources(locale: Locale): ResourceItem[] {
  if (cache[locale]) return cache[locale]!;
  const items: ResourceItem[] = [];
  for (const guide of guides) {
    items.push({ id: `guide:${guide.slug}`, format: "guide", topic: guide.topic, title: t(guide.title, locale), summary: t(guide.summary, locale), date: guide.published, contentLanguage: "bilingual", href: `/resources/guides#${guide.slug}` });
  }
  items.push({ id: `video:${explainerVideo.slug}`, format: "video", topic: explainerVideo.topic, title: t(explainerVideo.title, locale), summary: t(explainerVideo.summary, locale), date: explainerVideo.published, contentLanguage: "bilingual", href: "/resources/videos" });
  items.push({ id: "workshop", format: "workshop", topic: workshopResource.topic, title: t(workshopResource.title, locale), summary: t(workshopResource.summary, locale), date: "", contentLanguage: "bilingual", href: "/seminars", status: "on-request" });
  // The legacy events exist in English only, so the Chinese listings leave them out (8.1.6).
  for (const event of locale === "en" ? legacyEvents : []) {
    items.push({ id: `event:${event.id}`, format: "event", topic: eventTopic(event), title: event.title, summary: event.summary, date: eventIsoDate(event.date), contentLanguage: "en", href: `/events/${event.id}`, status: "past" });
  }
  for (const article of articleIndex) {
    if (locale === "en" && !hasEnglish(article)) continue;
    // The record the article's own page shows, with the language it is written in (8.3).
    const { meta } = articleListing(article, locale);
    if (!meta) continue;
    items.push({ id: `article:${article.slug}`, format: "article", topic: article.topic, title: meta.title, summary: meta.summary, date: article.published, contentLanguage: meta.contentLanguage as ResourceItem["contentLanguage"], href: `/knowledge-hub/${article.slug}` });
  }
  const sorted = items.sort((a, b) => (b.date || "9999").localeCompare(a.date || "9999"));
  cache = { ...cache, [locale]: sorted };
  return sorted;
}

export function filterResources(locale: Locale, filter: ResourceFilter) {
  return filterRows(allResources(locale), filter);
}

/** Load article body blocks for a locale (server only). */
export async function getArticleBlocks(locale: LegacyLocale, slug: string): Promise<Block[] | null> {
  const data =
    locale === "en"
      ? (await import("@/content/legacy/articles-en.json")).default
      : locale === "zh-hant"
        ? (await import("@/content/legacy/articles-zh-hant.json")).default
        : (await import("@/content/legacy/articles-zh-hans.json")).default;
  return ((data as unknown as Record<string, Block[]>)[slug] ?? null) as Block[] | null;
}

/** A body block as rendered: the stored blocks, plus resolved "Explore Further" references. */
export type ArticleBlock = Block | { t: "rel"; slug: string; title: string; titleLocale: LegacyLocale };

const looseKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/&amp;|&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
let relKeys: [string, string][] | null = null;
/** The archived article a WordPress "Explore Further" title or slug pointed at, if it was migrated. */
function relatedSlug(text: string, self: string): string | null {
  relKeys ??= articleIndex.flatMap((a) => [[looseKey(a.slug), a.slug] as [string, string], ...Object.values(a.locales).flatMap((m) => (m?.title ? [[looseKey(m.title), a.slug] as [string, string]] : []))]);
  const key = looseKey(text);
  if (key.length < 4) return null;
  const hit = relKeys.find(([k]) => k === key) ?? relKeys.find(([k]) => key.length > 12 && k.includes(key)) ?? relKeys.find(([k]) => k.length > 12 && key.includes(k));
  return hit && hit[1] !== self ? hit[1] : null;
}

/**
 * Award pass 3: two artefacts of the WordPress export, fixed at render time (the stored archive stays
 * verbatim).
 * - "Explore Further:" was followed by a related post's card, which survived only as its bare title or
 *   slug ("what-is-trigger-and-drip-marketing") set as a heading. It becomes a link to that article
 *   when it was migrated, and is dropped (with a stray "?" left from a split title) when it was not.
 * - Every article still has the "About FIMMICK" / "Get Started" block. The appended
 *   "Founded 2008 … $980/month" sentence is gone from the archive. The remaining block is omitted
 *   at render; the page's own aside and footer carry the call to action instead.
 */
/**
 * Design round 4 (2 Dec 2026): the WordPress export flattened some section headings to paragraphs, so
 * "What Is an AI Agent?" printed as body text two lines above a real heading. A paragraph is a heading
 * when the article also has real headings, it is followed by body text or a list, and it reads as a title:
 * at most 80 characters and 12 words, Title Case, and no sentence-ending punctuation other than "?".
 * Checked against every English article: 46 paragraphs in 31 of 344, all headings
 * (tests/unit/article-tidy.test.ts keeps that count and a set of non-headings).
 */
const TITLE_SMALL_WORDS = new Set(["a", "an", "the", "and", "or", "but", "for", "nor", "of", "on", "in", "to", "at", "by", "vs", "via", "with", "from", "into", "is", "are", "be", "it", "its", "as", "your", "you", "do", "does", "why", "what", "how", "can"]);
export function isFlattenedHeading(text: string, next: Block | undefined, hasRealHeadings: boolean): boolean {
  const s = text.trim();
  if (!hasRealHeadings || !next || !["p", "ul"].includes(next.t)) return false;
  if (s.length < 6 || s.length > 80) return false;
  if (/[.:;,!…"”)]$/.test(s)) return false;
  if (/^(note|tip|example|source)\b/i.test(s)) return false;
  const words = s.replace(/[?()"“”'’]/g, "").split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 12) return false;
  if (!/^[A-Z0-9]/.test(words[0])) return false;
  return words.every((w) => /^[A-Z0-9]/.test(w) || TITLE_SMALL_WORDS.has(w.toLowerCase()));
}

export function tidyArticleBlocks(blocks: Block[], slug: string, locale: LegacyLocale): ArticleBlock[] {
  let body: Block[] = blocks;
  const hasRealHeadings = blocks.some((b) => b.t === "h");
  const n = body.length;
  const heading = (b: Block | undefined, text: string) => b?.t === "h" && b.x.trim() === text;
  if (n >= 4 && heading(body[n - 4], "About FIMMICK") && heading(body[n - 2], "Get Started")) body = body.slice(0, n - 4);
  const out: ArticleBlock[] = [];
  for (let i = 0; i < body.length; i++) {
    const b = body[i];
    const next = body[i + 1];
    if (b.t === "p" && /^explore further\s*[:：]?\s*$/i.test(b.x.trim()) && next && next.t !== "ul") {
      const target = relatedSlug(next.x, slug);
      if (target) {
        const entry = articleBySlug(target)!;
        // The target's title in this article's language when it has one; otherwise its own language.
        const titleLocale = entry.locales[locale] ? locale : entry.locales.en ? "en" : (Object.keys(entry.locales)[0] as LegacyLocale);
        out.push({ t: "rel", slug: target, title: entry.locales[titleLocale]!.title, titleLocale });
      }
      i += 1;
      const after = body[i + 1];
      if (after?.t === "p" && /^[?？]$/.test(after.x.trim())) i += 1;
      continue;
    }
    if (b.t === "p" && isFlattenedHeading(b.x, next, hasRealHeadings)) {
      out.push({ t: "h", x: b.x.trim() });
      continue;
    }
    out.push(b);
  }
  return out;
}

export const articleBySlug = (slug: string) => articleIndex.find((a) => a.slug === slug);
export const eventById = (id: string) => legacyEvents.find((e) => e.id === id);
