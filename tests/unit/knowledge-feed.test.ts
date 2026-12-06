import { describe, expect, it } from "vitest";
import { locales } from "@/lib/i18n";
import { FEED_SIZE, feedArticles, feedPath, knowledgeFeed } from "@/lib/knowledge-feed";
import { ARCHIVE_DUPLICATE_OF, articleListing, eventCopyOf, knowledgeArticles } from "@/lib/resources";
import { knowledgeHubMetadata } from "@/app/[locale]/knowledge-hub/hub";

const channel = { title: "FIMMICK Knowledge Hub", description: "Archive & <notes>" };

describe("Knowledge Hub RSS feed", () => {
  it.each(locales)("%s carries the newest listed articles, newest first", (locale) => {
    const items = feedArticles(locale);
    expect(items.length).toBe(Math.min(FEED_SIZE, items.length));
    expect(items.length).toBeGreaterThan(0);
    const listed = new Set(knowledgeArticles(locale).map((a) => a.slug));
    for (const a of items) {
      expect(listed.has(a.slug)).toBe(true);
      expect(ARCHIVE_DUPLICATE_OF[a.slug]).toBeUndefined();
      if (locale === "en") expect(eventCopyOf(a)).toBeNull();
    }
    const dates = items.map((a) => a.published);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it.each(locales)("%s is well-formed RSS 2.0 with the hub cards' titles and links", (locale) => {
    const xml = knowledgeFeed(locale, channel);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"')).toBe(true);
    expect(xml).toContain(`<atom:link href="https://www.fimmick.com/${locale}${feedPath}" rel="self" type="application/rss+xml"/>`);
    expect(xml).toContain("<description>Archive &amp; &lt;notes&gt;</description>");
    const first = feedArticles(locale)[0];
    expect(xml).toContain(`<link>https://www.fimmick.com/${locale}/knowledge-hub/${first.slug}</link>`);
    expect(xml).toContain(articleListing(first, locale).meta.title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;"));
    expect(xml.match(/<item>/g)?.length).toBe(feedArticles(locale).length);
    // Nothing unescaped slips into element text.
    for (const m of xml.matchAll(/<(title|description|category)>([^<]*)<\/\1>/g)) expect(m[2]).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/);
    for (const m of xml.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)) expect(Number.isNaN(Date.parse(m[1]))).toBe(false);
  });

  it("every hub page points feed readers at its locale's feed", () => {
    for (const locale of locales) {
      const types = knowledgeHubMetadata(locale, 1).alternates?.types as Record<string, { url: string }[]>;
      expect(types["application/rss+xml"][0].url).toBe(`https://www.fimmick.com/${locale}${feedPath}`);
      expect(knowledgeHubMetadata(locale, 1).alternates?.canonical).toBe(`https://www.fimmick.com/${locale}/knowledge-hub`);
    }
  });
});

describe("Knowledge Hub feed discovery", () => {
  it("llms.txt names the English feed beside the Knowledge Hub", async () => {
    const { GET } = await import("@/app/llms.txt/route");
    const body = await (await GET(new Request("https://www.fimmick.com/llms.txt", { headers: { host: "www.fimmick.com", "x-forwarded-proto": "https" } }))).text();
    expect(body).toContain("[feed.xml](https://www.fimmick.com/en/knowledge-hub/feed.xml)");
  });
});
