import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { v52Catalog } from "@/lib/v52/catalog";
import type { Locale } from "@/lib/i18n";
import { fingerprint, publishedChrome, publishedMain } from "../helpers/published";

/**
 * R9 golden: the published output of every v5.2 page body and of the chrome, fingerprinted (token count
 * and sha256 of the token stream, tests/helpers/html-tokens.ts). The fingerprints were recorded when the
 * component output was proven equal to the catalog HTML (before the catalog bodies were retired), so any
 * change to a page's published markup or copy fails here until it is reviewed and the golden updated:
 *
 *   UPDATE_R9_GOLDEN=1 npx vitest run tests/unit/r9-golden.test.ts
 */
const GOLDEN = "tests/unit/r9-golden.json";
// The golden is the production output. Review builds may add draft-only blocks (for example the captured
// product screens, lib/v52/demos/screens.ts), which must never reach production unreviewed.
process.env.SITE_ENV = "production";
const catalog = v52Catalog();
const entries: [string, () => string][] = [];
for (const id of Object.keys(catalog.pages)) {
  // zh-Hans routes render through V52Screen too (English content where there is no override), except the
  // terms and cookies pages, which app/[locale]/[legal] renders from content/legal.ts (privacy joined the
  // v5.2 route on 4 Dec 2026).
  const zhHans = Boolean(catalog.hans[id]) || !["terms", "cookies"].includes(id);
  const locales: Locale[] = zhHans ? ["en", "zh-hant", "zh-hans"] : ["en", "zh-hant"];
  for (const locale of locales) entries.push([`page ${id} ${locale}`, () => publishedMain(locale, id)]);
}
for (const locale of ["en", "zh-hant", "zh-hans"] as Locale[]) {
  entries.push([`chrome header ${locale}`, () => publishedChrome(locale).header], [`chrome footer ${locale}`, () => publishedChrome(locale).footer]);
}

const actual = Object.fromEntries(entries.map(([key, render]) => [key, fingerprint(render())]));
if (process.env.UPDATE_R9_GOLDEN) writeFileSync(GOLDEN, `${JSON.stringify(actual, null, 2)}\n`);
const golden: Record<string, string> = JSON.parse(readFileSync(GOLDEN, "utf8"));

describe("R9 golden: published output is unchanged", () => {
  it("covers every catalog page and the chrome", () => {
    expect(Object.keys(golden).sort()).toEqual(Object.keys(actual).sort());
    expect(entries.length).toBeGreaterThanOrEqual(135);
  });

  it.each(entries.map(([key]) => key))("%s", (key) => {
    expect(actual[key]).toBe(golden[key]);
  });
});
