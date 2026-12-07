import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SeminarPastEvents } from "@/components/v52/pages/SeminarPastEvents";
import { eventIsoDate, legacyEvents } from "@/lib/resources";

describe("/seminars past events", () => {
  const newest = [...legacyEvents].sort((a, b) => eventIsoDate(b.date).localeCompare(eventIsoDate(a.date))).slice(0, 3);

  it("shows the three most recent event records, newest first, each linking to its own page", () => {
    const html = renderToStaticMarkup(createElement(SeminarPastEvents, { locale: "en" }));
    const links = [...html.matchAll(/class="card-title" href="(\/en\/events\/[^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(newest.map((e) => `/en/events/${e.id}`));
    expect(html).toContain(`(${legacyEvents.length})`);
    expect(html).toContain('href="/en/events"');
  });

  it("points the Chinese pages to the English archive, as /events does", () => {
    for (const locale of ["zh-hant", "zh-hans"] as const) {
      const html = renderToStaticMarkup(createElement(SeminarPastEvents, { locale }));
      expect(html, locale).not.toContain("/events/");
      const link = html.match(/<a [^>]*href="\/en\/events"[^>]*>/)?.[0] ?? "";
      expect(link, locale).toMatch(/\blang="en"/);
      expect(link, locale).toMatch(/\bhrefLang="en"/i);
    }
  });
});
