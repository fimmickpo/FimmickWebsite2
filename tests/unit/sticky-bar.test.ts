import { describe, expect, it } from "vitest";
import { publishedChrome } from "../helpers/published";
import type { Locale } from "@/lib/i18n";

// axe "region": the mobile sticky booking bar appears after scrolling and must sit in a landmark.
describe("mobile sticky booking bar", () => {
  it.each(["en", "zh-hant", "zh-hans"] as Locale[])("%s is a named region landmark", (locale) => {
    const html = publishedChrome(locale).header + publishedChrome(locale).footer;
    const bar = html.match(/<div[^>]*id="stickybar"[^>]*>/)?.[0] ?? "";
    expect(bar).toContain('role="region"');
    expect(bar).toMatch(/aria-label="[^"]+"/);
  });
});
