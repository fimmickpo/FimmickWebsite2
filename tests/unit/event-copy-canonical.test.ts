import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { generateMetadata } from "@/app/[locale]/knowledge-hub/[slug]/page";
import { articleIndex, eventCopyOf } from "@/lib/resources";

const SEMINARS = [
  "ai-agent-strategy-seminar",
  "fimmick-50-plus-target-audience-segmenting-webinar",
  "fimmick-graduate-trainee-programme-2021-webinar",
  "fimmick-shoptoplus-ecommerce-webinar",
  "fimmick-social-media-marketing-webinar",
];
const origin = "https://www.fimmick.com";
const meta = (locale: string, slug: string) => generateMetadata({ params: Promise.resolve({ locale, slug }) });

// 6 Dec 2026, owner's decision: five seminars existed twice in English, as /en/events/<id> and as an
// archive article with the same summary and body. The event page is the canonical one.
describe("English articles that repeat their event's record", () => {
  it("are exactly the five seminars", () => {
    expect(articleIndex.filter((a) => eventCopyOf(a)).map((a) => a.slug).sort()).toEqual(SEMINARS);
  });

  it("name the event page as canonical, with no hreflang set of their own", async () => {
    for (const slug of SEMINARS) {
      const m = await meta("en", slug);
      expect(m.alternates?.canonical, slug).toBe(`${origin}/en/events/${slug}`);
      expect(m.alternates?.languages, slug).toBeUndefined();
    }
  });

  it("leave the Chinese articles self-canonical, without an English alternate", async () => {
    for (const slug of SEMINARS) {
      for (const locale of ["zh-hant", "zh-hans"]) {
        const m = await meta(locale, slug);
        expect(m.alternates?.canonical, `${locale} ${slug}`).toBe(`${origin}/${locale}/knowledge-hub/${slug}`);
        const languages = (m.alternates?.languages ?? {}) as Record<string, string>;
        expect(Object.keys(languages).sort(), `${locale} ${slug}`).toEqual(["zh-Hans", "zh-Hant"]);
      }
    }
  });

  it("are left out of the sitemap, which keeps the event pages and the Chinese articles", () => {
    const urls = sitemap().map((e) => e.url);
    for (const slug of SEMINARS) {
      expect(urls).not.toContain(`${origin}/en/knowledge-hub/${slug}`);
      expect(urls).toContain(`${origin}/en/events/${slug}`);
      expect(urls).toContain(`${origin}/zh-hant/knowledge-hub/${slug}`);
    }
  });
});
