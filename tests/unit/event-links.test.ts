import { describe, expect, it } from "vitest";
import { articleEvent, eventArticle, eventNeighbours, eventNodeId } from "@/lib/event-links";
import { knownLocalePaths } from "@/lib/pages";
import { articleIndex, legacyEvents } from "@/lib/resources";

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

  it("links each event's write-up back to the event, whose page exists in every locale", () => {
    const linked = articleIndex.filter((a) => articleEvent(a.slug));
    expect(linked.length).toBe(legacyEvents.length);
    for (const a of linked) {
      for (const locale of ["en", "zh-hant", "zh-hans"]) expect(pages.has(`/${locale}/events/${a.slug}`), `${locale} ${a.slug}`).toBe(true);
    }
    expect(articleEvent("no-such-article")).toBeNull();
  });

  it("names the event's JSON-LD node on its canonical English page", () => {
    expect(eventNodeId(legacyEvents[0].id)).toMatch(new RegExp(`/en/events/${legacyEvents[0].id}#event$`));
  });
});
