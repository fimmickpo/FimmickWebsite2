import { describe, expect, it } from "vitest";
import { eventArticle, eventNeighbours } from "@/lib/event-links";
import { knownLocalePaths } from "@/lib/pages";
import { legacyEvents } from "@/lib/resources";

// Every rendered locale route, including the zh-hans fallback pages the zh-hans Knowledge Hub lists.
const pages = new Set(knownLocalePaths());

describe("event page links", () => {
  it("links each event's Knowledge Hub write-up at a page that exists, never a redirecting /en URL", () => {
    let linked = 0;
    for (const e of legacyEvents) {
      for (const locale of ["en", "zh-hant", "zh-hans"] as const) {
        const article = eventArticle(e.id, locale);
        if (!article) continue;
        linked += 1;
        expect(pages.has(article.path), `${locale} ${e.id} -> ${article.path}`).toBe(true);
        if (locale !== "en") expect(article.locale).toBe(locale);
      }
    }
    expect(linked).toBeGreaterThan(60);
    expect(eventArticle("no-such-event", "en")).toBeNull();
  });

  it("chains every event to its newer and earlier neighbour, in archive order", () => {
    const first = eventNeighbours(legacyEvents[0].id);
    expect(first.newer).toBeNull();
    expect(first.earlier?.id).toBe(legacyEvents[1].id);
    const last = eventNeighbours(legacyEvents.at(-1)!.id);
    expect(last.earlier).toBeNull();
    for (let i = 1; i < legacyEvents.length; i++) expect(eventNeighbours(legacyEvents[i].id).newer?.id).toBe(legacyEvents[i - 1].id);
    expect(eventNeighbours("no-such-event")).toEqual({ newer: null, earlier: null });
  });
});
