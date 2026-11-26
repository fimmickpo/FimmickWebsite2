import { describe, expect, it } from "vitest";
import { clsFrom, inpFrom, parseRum, viewportBucket } from "@/lib/monitoring/rum";

describe("field monitoring (R11)", () => {
  it("takes CLS from the largest session window", () => {
    expect(clsFrom([])).toBe(0);
    // Two shifts in one window (0.1 + 0.05), then a gap over 1 s starts a new window (0.12).
    expect(clsFrom([{ value: 0.1, startTime: 100 }, { value: 0.05, startTime: 600 }, { value: 0.12, startTime: 2000 }])).toBe(0.15);
    // A window never runs past 5 s.
    const steady = Array.from({ length: 12 }, (_, i) => ({ value: 0.01, startTime: i * 900 }));
    expect(clsFrom(steady)).toBeLessThanOrEqual(0.06);
  });

  it("estimates INP as the worst interaction, skipping one in every 50", () => {
    expect(inpFrom(new Map())).toBeUndefined();
    expect(inpFrom(new Map([[1, 80], [2, 240], [3, 120]]))).toBe(240);
    const many = new Map(Array.from({ length: 100 }, (_, i) => [i + 1, i === 0 ? 900 : i === 1 ? 800 : 100] as [number, number]));
    expect(inpFrom(many)).toBe(100); // the two worst of 100 are skipped
  });

  it("buckets the viewport", () => {
    expect([viewportBucket(390), viewportBucket(820), viewportBucket(1440)]).toEqual(["s", "m", "l"]);
  });

  it("accepts only the strict vitals shape, without anything identifying", () => {
    expect(parseRum({ k: "v", p: "/zh-hant/products/geo", m: { lcp: 2312.6, cls: 0.01234, inp: 88, ttfb: -1, x: 5 }, w: "s", c: "4g", n: "navigate", ua: "Mozilla", id: "abc" })).toEqual({
      k: "v", p: "/zh-hant/products/geo", m: { lcp: 2313, cls: 0.012, inp: 88 }, w: "s", c: "4g", n: "navigate",
    });
    expect(parseRum({ k: "v", p: "/en/scan?email=a@b.c", m: { lcp: 1 }, w: "l" })).toBeNull(); // query strings are refused
    expect(parseRum({ k: "v", p: "https://evil.example/", m: { lcp: 1 }, w: "l" })).toBeNull();
    expect(parseRum({ k: "v", p: "/en", m: { lcp: Number.NaN }, w: "l" })).toBeNull();
    expect(parseRum({ k: "v", p: "/en", m: { lcp: 1 }, w: "xl" })).toBeNull();
    expect(parseRum({ k: "v", p: "/en", m: { lcp: 1 }, w: "l", c: "wifi-6" })).toEqual({ k: "v", p: "/en", m: { lcp: 1 }, w: "l" });
  });

  it("accepts errors with a short message and a same-origin source path only", () => {
    expect(parseRum({ k: "e", p: "/en", msg: "x".repeat(500), src: "/_next/static/chunks/a.js", line: 12 })).toMatchObject({ msg: "x".repeat(200), src: "/_next/static/chunks/a.js", line: 12 });
    expect(parseRum({ k: "e", p: "/en", msg: "boom", src: "chrome-extension://abc/x.js" })).toEqual({ k: "e", p: "/en", msg: "boom" });
    expect(parseRum({ k: "e", p: "/en", msg: "  " })).toBeNull();
    expect(parseRum({ k: "z", p: "/en" })).toBeNull();
    expect(parseRum(null)).toBeNull();
  });
});
