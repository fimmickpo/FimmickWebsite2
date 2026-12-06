import { localeMeta, type Locale } from "@/lib/i18n";
import { localeUrl } from "@/lib/seo";
import { ARCHIVE_DUPLICATE_OF, articleListing, eventCopyOf, knowledgeArticles, type ArticleIndexEntry } from "@/lib/resources";

/** How many of the newest articles a feed carries. */
export const FEED_SIZE = 30;

export const feedPath = "/knowledge-hub/feed.xml";

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** "2026-06-06" → RFC 822 at midnight UTC, as RSS 2.0 asks. */
const rfc822 = (isoDate: string) => new Date(`${isoDate.slice(0, 10)}T00:00:00Z`).toUTCString();

/**
 * The articles a locale's feed carries: the ones its Knowledge Hub lists, newest first, without the
 * archive duplicates (their originals are listed) or, in English, the seminar records whose page is
 * the event page.
 */
export function feedArticles(locale: Locale): ArticleIndexEntry[] {
  return knowledgeArticles(locale)
    .filter((a) => !ARCHIVE_DUPLICATE_OF[a.slug] && !(locale === "en" && eventCopyOf(a)))
    .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug))
    .slice(0, FEED_SIZE);
}

/**
 * RSS 2.0 for one locale's Knowledge Hub. Each item is the title and summary its hub card shows,
 * linked to the article page the card links to, dated by the article's original publish date.
 */
export function knowledgeFeed(locale: Locale, channel: { title: string; description: string }): string {
  const articles = feedArticles(locale);
  const items = articles.map((a) => {
    const { meta } = articleListing(a, locale);
    const link = localeUrl(locale, `/knowledge-hub/${a.slug}`);
    return [
      "    <item>",
      `      <title>${escapeXml(meta.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <pubDate>${rfc822(a.published)}</pubDate>`,
      meta.section ? `      <category>${escapeXml(meta.section)}</category>` : "",
      `      <description>${escapeXml(meta.summary)}</description>`,
      "    </item>",
    ]
      .filter(Boolean)
      .join("\n");
  });
  const newest = articles[0]?.published;
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">`,
    "  <channel>",
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(localeUrl(locale, "/knowledge-hub"))}</link>`,
    `    <atom:link href="${escapeXml(localeUrl(locale, feedPath))}" rel="self" type="application/rss+xml"/>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <language>${localeMeta[locale].hreflang}</language>`,
    newest ? `    <lastBuildDate>${rfc822(newest)}</lastBuildDate>` : "",
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ]
    .filter((line) => line !== "")
    .join("\n")
    .concat("\n");
}
