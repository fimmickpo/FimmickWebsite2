import articleIndexJson from "@/content/legacy/article-index.json";
import eventsJson from "@/content/legacy/events.json";
import summaryFixesJson from "@/content/legacy/summary-fixes.json";
import { explainerVideo, guides, workshopResource } from "@/content/resources";
import type { ResourceFormat, ResourceTopic } from "@/content/types";
import { t, type LegacyLocale, type Locale } from "./i18n";
import { stripUnverifiedClaims } from "./unverified-claims";
import { describeWith } from "./seo";
import { toHansArchive } from "./hans-archive";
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

/**
 * Archive summaries corrected at load (Dec 2026); the stored index stays verbatim. The WordPress export
 * gave four articles another article's summary (the Generative AI survey carried the GA4 article's) and
 * six Chinese records the hub's generic tagline. Each fix is the opening paragraph of the body that page
 * renders, so no new copy is written; a Simplified record whose page shows a Traditional body gets that
 * paragraph through OpenCC (hk → cn), since zh-hans metadata must be Simplified (cp1-lib checkHansMetadata).
 * tests/unit/kh-archive-fixes.test.ts checks both.
 */
const summaryFixes = summaryFixesJson as Record<string, Partial<Record<LegacyLocale, string>>>;
/** Whether a record's summary was replaced by its body's opening paragraph (so it is in the body's language). */
export const isSummaryFixed = (slug: string, locale: LegacyLocale) => Boolean(summaryFixes[slug]?.[locale]);
export const articleIndex = (articleIndexJson as ArticleIndexEntry[]).map((entry) => {
  const fixes = summaryFixes[entry.slug];
  if (!fixes) return entry;
  const locales = Object.fromEntries(Object.entries(entry.locales).map(([l, meta]) => [l, fixes[l as LegacyLocale] ? { ...meta, summary: fixes[l as LegacyLocale]! } : meta]));
  return { ...entry, locales } as ArticleIndexEntry;
});

/**
 * Archive duplicates (Dec 2026): the export kept five articles twice, the copy under a "-blog" or "-2"
 * slug with the same title (or the same article in its other language). The copy stays reachable, names
 * the original as canonical, and is left out of the sitemap.
 */
export const ARCHIVE_DUPLICATE_OF: Record<string, string> = {
  "ai-free-poe-ai-chatbot-compare-article-blog": "ai-free-poe-ai-chatbot-compare-article",
  "influencer-marketing-challenges-in-finding-kols-blog": "influencer-marketing-challenges-in-finding-kols",
  "ai-market-insights-linkedin-ai-trend-blog": "ai-market-insights-linkedin-ai-trend",
  "smb-what-is-tofu-mofu-bofu-sales-funnel-2": "smb-what-is-tofu-mofu-bofu-sales-funnel",
  "2022-digital-marketing-trends-hong-kong-2": "2022-digital-marketing-trends-hong-kong",
};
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

/** Where an article page's canonical points: the page itself, or the original of an archive duplicate. */
export function articleCanonical(entry: ArticleIndexEntry, locale: LegacyLocale): { locale: LegacyLocale; slug: string; duplicate: boolean } {
  const originalSlug = ARCHIVE_DUPLICATE_OF[entry.slug];
  const target = originalSlug ? articleBySlug(originalSlug) : undefined;
  const page = target ?? entry;
  // A zh-hans fallback page keeps its source URL as canonical: those pages are pinned by the CP1b gate
  // (scripts/v52/cp1b-lib.mjs checkKhSourceProtection), and the source page names the original in turn.
  if (target && locale === "zh-hans" && !entry.locales["zh-hans"]) return { locale: articleListing(entry, locale).source, slug: entry.slug, duplicate: false };
  const { own, source } = articleListing(page, locale);
  return { locale: own ? locale : source, slug: page.slug, duplicate: Boolean(target) };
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

/**
 * 6 Dec 2026: two articles (in all three languages) embedded a comparison table with its own <style>
 * block, and the export kept the stylesheet as body text: ".custom-comparison-table {", "width: 100%;",
 * "}" and its comments printed as headings and paragraphs. A run of stylesheet blocks starts at a rule
 * for body, html, a class or an id (or a comment just before one) and ends at the first block that is
 * not stylesheet text; it is dropped at render. The table's own cells after it stay.
 * tests/unit/archive-leaked-css.test.ts checks that only those six bodies change.
 */
const CSS_RULE_OPEN = /^(?:body|html|[.#][a-z][\w-]*)(?:[\s,>+~:.#\w()[\]="-]*)\{(?:\s*[a-z-]+\s*:[^{};]+;)*\s*\}?$/i;
const CSS_SELECTOR_CONT = /^[.#][a-z][\w-]*[\s,>+~:.#\w()[\]="-]*,$/i;
const CSS_DECLARATION = /^[a-z-]+\s*:\s*[^{};]+;$/i;
const blockText = (b: Block) => (b.t === "ul" ? "" : b.x.trim());
export function stripLeakedCss(blocks: Block[]): Block[] {
  const out: Block[] = [];
  let inSheet = false;
  let inComment = false;
  for (let i = 0; i < blocks.length; i++) {
    const text = blockText(blocks[i]);
    if (inComment) {
      if (text.endsWith("*/")) inComment = false;
      continue;
    }
    const opensComment = text.startsWith("/*");
    const commentClosed = opensComment && text.endsWith("*/") && text.length > 3;
    if (!inSheet) {
      // A comment counts only when the next block after it opens a rule.
      const nextText = blocks[i + 1] ? blockText(blocks[i + 1]) : "";
      if (CSS_RULE_OPEN.test(text) || (commentClosed && CSS_RULE_OPEN.test(nextText))) inSheet = true;
      else {
        out.push(blocks[i]);
        continue;
      }
    }
    if (opensComment) {
      if (!commentClosed) inComment = true;
      continue;
    }
    if (text === "}" || text === "*/" || CSS_RULE_OPEN.test(text) || CSS_SELECTOR_CONT.test(text) || CSS_DECLARATION.test(text)) continue;
    inSheet = false;
    out.push(blocks[i]);
  }
  return out;
}

/**
 * 6 Dec 2026: the export turned bold words inside a sentence into headings of their own, so a sentence
 * such as "Customer involvement is limited to interactions like **likes** or **shares**." printed as four
 * headings and a lone ".". Neighbouring blocks are joined again when at least one is a heading and the
 * break falls mid-sentence: the next block opens with closing punctuation or a lowercase word, or the
 * first ends on a lowercase function word ("the", "of", "to") or an opening mark ("，", "「", "("). Code
 * shown in tutorials is never joined. A joined run stays a heading only when it reads as one (no
 * paragraph part, no comma, no full stop, at most 14 words, not starting lowercase); otherwise it is a
 * paragraph. tests/unit/archive-split-headings.test.ts checks known sentences and headings.
 */
const SPLIT_FUNCTION_WORDS = new Set("the a an of to from into like or and with by for in on as is are was were be our your their its that which this these those than at about between across via without within through toward towards".split(" "));
const SPLIT_CLOSE = /^[.,;:!?)\]，。、：︰；！？）」』”’%]/;
const SPLIT_OPEN_END = /[，、「『（(—–“‘]$/;
const SPLIT_CODE = /[{};]\s*$|^\s*\/\/|^\s*[{}]|console\.|\$\w+\s*=/;
const SPLIT_CJK = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;

function splitMidSentence(x: string, y: string): boolean {
  const a = x.trimEnd();
  const b = y.trimStart();
  if (!a || !b || SPLIT_CODE.test(a) || SPLIT_CODE.test(b)) return false;
  if (SPLIT_CLOSE.test(b)) return true;
  if (/^[a-z]/.test(b) && !/[.!?。！？:：︰]$/.test(a)) return true;
  return endsOnFunctionWord(a) || SPLIT_OPEN_END.test(a) || isSentenceFragment(a);
}

/** Text too long and comma-bearing to be a heading that stops before the sentence ends. */
function isSentenceFragment(text: string): boolean {
  if (!/[,，]/.test(text) || /[.。!！?？:：」』”"]$/.test(text)) return false;
  return text.split(/\s+/).length >= 9 || (text.match(/[一-鿿]/g) ?? []).length >= 15;
}

function endsOnFunctionWord(text: string): boolean {
  const a = text.trimEnd();
  const last = a.match(/([A-Za-z]+)$/)?.[1];
  return Boolean(last && SPLIT_FUNCTION_WORDS.has(last));
}

function glueSplit(x: string, y: string): string {
  const a = x.trimEnd();
  const b = y.trimStart();
  if (SPLIT_CLOSE.test(b) || SPLIT_CJK.test(a.slice(-1)) || SPLIT_CJK.test(b[0]) || SPLIT_OPEN_END.test(a)) return a + b;
  // A word cut in two ("member ↔ membe" + "r horizontal connections").
  if (/^[b-hj-z]\s/.test(b) && /[a-z]$/.test(a)) return a + b;
  return `${a} ${b}`;
}

export function rejoinSplitSentences(blocks: Block[]): Block[] {
  type Run = { t: "h" | "p"; x: string; parts: ("h" | "p")[] };
  const out: (Run | Block)[] = [];
  for (const b of blocks) {
    const prev = out[out.length - 1];
    // A list item cut off at a function word ("The Bottlenecks of the") continues in the heading after it.
    if (b.t === "h" && prev && prev.t === "ul" && prev.items.length && endsOnFunctionWord(prev.items[prev.items.length - 1])) {
      const items = [...prev.items];
      items[items.length - 1] = glueSplit(items[items.length - 1], b.x);
      out[out.length - 1] = { t: "ul", items };
      continue;
    }
    if (b.t !== "ul" && prev && "parts" in prev && (prev.parts.includes("h") || b.t === "h") && splitMidSentence(prev.x, b.x)) {
      prev.x = glueSplit(prev.x, b.x);
      prev.parts.push(b.t);
      continue;
    }
    out.push(b.t === "ul" ? b : { t: b.t, x: b.x, parts: [b.t] });
  }
  return out.map((b): Block => {
    if (!("parts" in b)) return b;
    if (b.parts.length === 1) return { t: b.t, x: b.x };
    const text = b.x.trim();
    const heading = !b.parts.includes("p") && !/^[a-z(（]/.test(text) && !/[,，、.。!！]/.test(text) && text.split(/\s+/).length <= 14 && (text.match(/[\u4e00-\u9fff]/g) ?? []).length <= 40;
    return { t: heading ? "h" : "p", x: b.x };
  });
}

/**
 * 6 Dec 2026: two more export leftovers, fixed at render like the ones above.
 * - WPBakery page-builder shortcodes ("[vc_row][vc_column css=…][vc_column_text]") printed as text in one
 *   article; they are removed, and a block left empty goes.
 * - An embedded video or a link card survived only as its bare URL set as a heading; it becomes a
 *   paragraph linking to that URL.
 * tests/unit/archive-export-leftovers.test.ts checks both.
 */
const BUILDER_SHORTCODE = /\[\/?vc_[a-z_]*(?:\s[^\]]*)?\]/g;
export function tidyExportLeftovers(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (const b of blocks) {
    if (b.t === "ul") {
      const items = b.items.map((item) => item.replace(BUILDER_SHORTCODE, "").trim()).filter(Boolean);
      if (items.length) out.push({ t: "ul", items });
      continue;
    }
    const x = b.x.replace(BUILDER_SHORTCODE, "").trim();
    if (!x) continue;
    if (b.t === "h" && /^https?:\/\/\S+$/.test(x)) out.push({ t: "p", x: `[${x}](${x})` });
    else out.push(x === b.x ? b : { t: b.t, x });
  }
  return out;
}

/**
 * `verbatim`: the zh-Hans fallback pages (an article with no Simplified record, shown in its source
 * language) keep the source body exactly as pinned by the CP1b gate (scripts/v52/cp1b-lib.mjs
 * checkKhSourceProtection), so the sentence rejoin is not applied there.
 */
export function tidyArticleBlocks(blocks: Block[], slug: string, locale: LegacyLocale, { verbatim = false }: { verbatim?: boolean } = {}): ArticleBlock[] {
  let body: Block[] = stripUnverifiedClaims(stripLeakedCss(blocks), slug, locale);
  const hasRealHeadings = body.some((b) => b.t === "h");
  const n = body.length;
  const heading = (b: Block | undefined, text: string) => b?.t === "h" && b.x.trim() === text;
  if (n >= 4 && heading(body[n - 4], "About FIMMICK") && heading(body[n - 2], "Get Started")) body = body.slice(0, n - 4);
  if (!verbatim) body = rejoinSplitSentences(tidyExportLeftovers(body));
  const out: ArticleBlock[] = [];
  for (let i = 0; i < body.length; i++) {
    const b = body[i];
    const next = body[i + 1];
    if (b.t === "p" && /^explore further\s*[:：]?\s*$/i.test(b.x.trim()) && next && next.t !== "ul") {
      const target = relatedSlug(next.x, slug);
      if (target) {
        const entry = articleBySlug(target)!;
        // The target's title in this article's language when it has one; otherwise its own language.
        // An "en" record can hold Chinese text (hasEnglish), so it counts as English only when it is.
        const titleLocale = (locale === "en" ? hasEnglish(entry) : entry.locales[locale]) ? locale : hasEnglish(entry) ? "en" : entry.locales["zh-hant"] ? "zh-hant" : (Object.keys(entry.locales)[0] as LegacyLocale);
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
/**
 * The locale whose page a link to an article should open from a `locale` page: the same locale, except
 * that an article with no genuine English version lives under zh-hant (its /en URL redirects there,
 * next.config.ts), so links go straight to it.
 */
export function articleLinkLocale(slug: string, locale: LegacyLocale): LegacyLocale {
  const entry = articleBySlug(slug);
  return locale === "en" && entry && !hasEnglish(entry) ? "zh-hant" : locale;
}
export const eventById = (id: string) => legacyEvents.find((e) => e.id === id);

/**
 * An English article that repeats its event's record (same slug, same summary and body): its canonical is
 * the event page, /en/events/<id> (owner's decision, 6 Dec 2026). Five seminars; their Chinese articles
 * are separate texts and keep their own canonicals.
 */
export function eventCopyOf(entry: ArticleIndexEntry): string | null {
  const event = eventById(entry.slug);
  return event && hasEnglish(entry) && entry.locales.en?.summary === event.summary ? event.id : null;
}

/** The locales an article is listed in (sitemap, hreflang): an English event copy is left to its event page. */
export const articleIndexedLocales = (entry: ArticleIndexEntry): LegacyLocale[] => articleLocales(entry).filter((l) => !(l === "en" && eventCopyOf(entry)));

const BODY_ORDER: Record<LegacyLocale, LegacyLocale[]> = { en: ["en", "zh-hant", "zh-hans"], "zh-hant": ["zh-hant", "en", "zh-hans"], "zh-hans": ["zh-hans", "zh-hant", "en"] };
const CJK = /[㐀-鿿]/;

/**
 * The body an article page renders (Dec 2026). In 111 archived articles the export put the Chinese body
 * under the "en" record, and the zh-hant and zh-hans records hold only the "About FIMMICK" block that is
 * omitted at render, so those pages showed a title and nothing else (and two English records are the
 * other way round). A record whose body is empty after tidying borrows the article's first other stored
 * body, same script first, then the original's when the article is an archive duplicate. The text stays
 * verbatim; `lang` is the language it is written in, for the lang attribute.
 */
export async function articleBody(slug: string, source: LegacyLocale, { verbatim = false }: { verbatim?: boolean } = {}): Promise<{ blocks: ArticleBlock[]; from: LegacyLocale; borrowed: boolean; lang: LegacyLocale }> {
  const own = tidyArticleBlocks((await getArticleBlocks(source, slug)) ?? [], slug, source, { verbatim });
  if (own.length) return { blocks: own, from: source, borrowed: false, lang: source };
  const original = ARCHIVE_DUPLICATE_OF[slug];
  for (const s of original ? [slug, original] : [slug]) {
    for (const l of BODY_ORDER[source]) {
      if (s === slug && l === source) continue;
      const blocks = tidyArticleBlocks((await getArticleBlocks(l, s)) ?? [], s, l, { verbatim });
      if (!blocks.length) continue;
      const text = blocks.map((b) => (b.t === "ul" ? b.items.join(" ") : b.t === "rel" ? b.title : b.x)).join(" ");
      return { blocks, from: l, borrowed: true, lang: l === "zh-hans" ? "zh-hans" : CJK.test(text) ? "zh-hant" : "en" };
    }
  }
  return { blocks: own, from: source, borrowed: false, lang: source };
}

/** Sentences, each with its closing punctuation and trailing space; text after the last full stop counts as one. */
const SENTENCES = /.+?(?:[。！？]+|[.!?]+(?=\s|$))["”’)）]*\s*|.+$/g;

/** A number that is not a year (1900–2099), a version or product name (iOS 14, GA4) or a duration in minutes. */
const FIGURE_NUM = String.raw`(?<![A-Za-z]\s?)(?<![\d.])(?!(?:19|20)\d\d(?!\d))\d[\d,.]*(?![\d,.]*\s*(?:分鐘|分钟|minutes?))`;
/**
 * A data figure: a percentage, a money amount, a quantity in 萬/億/million/billion, a multiple (倍/times),
 * or a number quoted from a survey, study or report, or given as an average. Years, list counts
 * ("5 大", "三個秘訣"), versions (iOS 14) and durations are not figures.
 */
const FIGURE = new RegExp(
  [
    String.raw`\d\s*[%％]`,
    String.raw`[$\uFF04]\s*\d`,
    String.raw`\d[\d,.]*\s*(?:千億|千亿|萬|万|億|亿|美元|港元|港幣|港币|元|倍|million|billion|times)`,
    String.raw`[一二三四五六七八九十百千兩两]+\s*(?:萬|万|億|亿|倍)`,
    String.raw`(?:調查|调查|研究|報告|报告|survey|study|report|research)[^。！？.!?]*?${FIGURE_NUM}`,
    String.raw`${FIGURE_NUM}[^。！？.!?]*?(?:調查|调查|研究|報告|报告|survey|study|report|research)`,
    String.raw`平均[^。！？.!?]*?${FIGURE_NUM}`,
  ].join("|"),
  "i",
);

/**
 * Any other number: a year, a list count ("5 大", "三個秘訣", "Top 10"), an age or a quantity. Not a digit
 * inside a Latin name (iOS 14, GA4, B2B, O2O, Web3) and not a duration (5 分鐘, 30 minutes). "一" is left
 * out: in Chinese it is usually the article "a", not a count.
 */
const NUMBER = new RegExp(
  [
    String.raw`(?<![A-Za-z][\s-]?)(?<![\d.,])\d(?![\d,.]*\s*(?:分鐘|分钟|秒|minutes?|seconds?|[A-Za-z]))`,
    String.raw`[二三四五六七八九十兩两百千]+\s*(?:個|个|大|種|种|項|项|步|招|條|条|款|篇|位|間|间|類|类|點|点|方面|範疇|范畴|場|场|周|週|年|成|倍|萬|万|億|亿)`,
    String.raw`\b(?:two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)\b`,
  ].join("|"),
  "i",
);

/**
 * Text without its sentences that cite a data figure (FIGURE) or any other number (NUMBER). Figures,
 * years and counts stay in the article, where their date and context are, and are not shown in a search
 * snippet. Text after the last full stop (a summary cut short) counts as a sentence.
 */
export function withoutNumberSentences(text: string) {
  return (text.match(SENTENCES) ?? [text]).filter((sentence) => !FIGURE.test(sentence) && !NUMBER.test(sentence)).join("").trim();
}

/**
 * The meta description of a Knowledge Hub article: the summary, then sentences from the article's opening
 * paragraphs until it is long enough for a search snippet (describeWith), with markup removed. Sentences
 * with a figure, a year or a count are left out of both (withoutNumberSentences), and a sentence the
 * summary already has is not repeated. Only the article's own body is used, in the same script as the
 * summary, in the page's own language and script (see below).
 */
export function articleDescription(summary: string, body: { blocks: ArticleBlock[]; borrowed: boolean; lang: LegacyLocale }, { pinned = false, locale }: { pinned?: boolean; locale?: LegacyLocale } = {}): string {
  const lead = withoutNumberSentences(summary);
  // The body is used in the page's own language and script. A Traditional body on a Simplified page (a
  // fallback, or one borrowed from another record) is converted with the site's table plus the archive's
  // characters (lib/hans-archive.ts); a pin in lib/kh-hans-pins.generated.json still replaces the result.
  const convert = locale === "zh-hans" && body.lang === "zh-hant";
  if (!convert && ((pinned && locale === "zh-hans") || (body.borrowed && body.lang !== locale))) return lead;
  const script = (x: string) => (convert ? toHansArchive(x) : x);
  const plain = (x: string) => x.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\s+/g, " ").trim();
  const squash = (x: string) => x.replace(/\s+/g, "");
  // Sentences the summary already has (spacing aside) are not repeated.
  const known = squash(summary);
  const fresh = (x: string) => (x.match(SENTENCES) ?? [x]).filter((sentence) => !known.includes(squash(sentence))).join("").trim();
  // Opening paragraphs that still read as sentences (not a date or venue line), in the summary's script.
  const cjk = CJK.test(summary);
  const support = body.blocks
    .filter((b): b is { t: "p"; x: string } => b.t === "p")
    .slice(0, 8)
    .map((b) => fresh(withoutNumberSentences(script(plain(b.x)))))
    .filter((x) => /[.!?。！？]["”’)）]?$/.test(x) && x.length >= (CJK.test(x) ? 12 : 40) && CJK.test(x) === cjk);
  return describeWith(lead, ...support);
}
