import { describe, expect, it } from "vitest";
import {
  MAX_SITEMAP_URLS,
  normalizeSitemapUrls,
  parseSitemapUrls,
} from "@/lib/v52/geo-scan/sitemap-urls";

const makeUrl = (index: number) => `https://example.com/page-${index}`;

describe("parseSitemapUrls", () => {
  it("treats an absent value as an empty list", () => {
    expect(parseSitemapUrls(undefined)).toEqual({ ok: true, urls: [] });
    expect(parseSitemapUrls(null)).toEqual({ ok: true, urls: [] });
  });

  it("accepts and normalizes http and https URLs", () => {
    expect(parseSitemapUrls(["https://example.com/a", " http://example.com/b "])).toEqual({
      ok: true,
      urls: ["https://example.com/a", "http://example.com/b"],
    });
  });

  it.each([
    ["a bare string", "https://example.com/x", "not_an_array"],
    ["an object", { 0: "https://example.com" }, "not_an_array"],
    ["a non-string element", [123], "not_a_string"],
    ["an unparseable element", ["not a url"], "unparseable"],
    ["a file URL", ["file:///etc/passwd"], "bad_protocol"],
    ["a javascript URL", ["javascript:alert(1)"], "bad_protocol"],
    ["embedded credentials", ["https://user:pass@example.com/"], "bad_protocol"],
  ] as const)("rejects %s", (_label, input, reason) => {
    expect(parseSitemapUrls(input)).toEqual({ ok: false, reason });
  });

  it("accepts exactly the cap and rejects one past it", () => {
    const atCap = Array.from({ length: MAX_SITEMAP_URLS }, (_, index) => makeUrl(index));
    expect(parseSitemapUrls(atCap)).toMatchObject({ ok: true });
    expect(parseSitemapUrls([...atCap, makeUrl(MAX_SITEMAP_URLS)])).toEqual({
      ok: false,
      reason: "too_many",
    });
  });

  it("rejects an over-long element", () => {
    expect(parseSitemapUrls([`https://example.com/${"a".repeat(2100)}`])).toEqual({
      ok: false,
      reason: "too_long",
    });
  });
});

describe("normalizeSitemapUrls", () => {
  it.each([
    ["a bare string", "https://example.com/x"],
    ["undefined", undefined],
    ["a number", 42],
    ["an object", {}],
  ])("returns an empty list for %s", (_label, input) => {
    expect(normalizeSitemapUrls(input)).toEqual([]);
  });

  it("drops unusable entries instead of rejecting the whole list", () => {
    expect(
      normalizeSitemapUrls(["https://example.com/keep", "file:///etc/passwd", 123, "not a url"]),
    ).toEqual(["https://example.com/keep"]);
  });

  it("caps a long list rather than rejecting it", () => {
    const oversized = Array.from({ length: MAX_SITEMAP_URLS + 50 }, (_, index) => makeUrl(index));
    expect(normalizeSitemapUrls(oversized)).toHaveLength(MAX_SITEMAP_URLS);
  });
});
