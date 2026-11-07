import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { locales } from "@/lib/i18n";
import { publicPages } from "@/lib/pages";
import { knowledgePageCount, legacyEvents } from "@/lib/resources";

/** Locale URLs the build must emit. This does not read .next. */
export function expectedPublicRoutes(): string[] {
  const routes = new Set<string>();
  for (const page of publicPages()) {
    for (const locale of page.locales) {
      const suffix = page.path === "/" ? "" : page.path;
      routes.add(decodeURIComponent(`/${locale}${suffix}`));
    }
  }
  for (const locale of locales) {
    for (let n = 2; n <= knowledgePageCount(locale); n += 1) routes.add(`/${locale}/knowledge-hub/page/${n}`);
  }
  for (const event of legacyEvents) {
    for (const locale of locales) routes.add(`/${locale}/events/${event.id}`);
  }
  return [...routes].sort();
}

const fixturePath = "scripts/v52/fixtures/expected-routes.json";

describe("CP1b expected routes", () => {
  it("matches publicPages, knowledge-hub pagination, and every legacy event locale", () => {
    const routes = expectedPublicRoutes();
    if (process.env.CP1B_WRITE_ROUTES === "1") {
      writeFileSync(fixturePath, `${JSON.stringify({
        provenance: {
          source: "publicPages() plus knowledge-hub pages from 2 and legacy event pages in every locale",
          independentOfEmittedHtml: true,
        },
        routes,
      }, null, 2)}\n`);
    }
    const doc = JSON.parse(readFileSync(fixturePath, "utf8"));
    expect(doc.routes).toEqual(routes);
    expect(doc.routes.some((route: string) => route.includes("*"))).toBe(false);
  });
});
