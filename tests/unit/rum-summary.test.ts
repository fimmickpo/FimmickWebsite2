import { describe, expect, it } from "vitest";
import { p75, rating, readReports, summarise } from "../../scripts/monitoring/rum-summary.mjs";

describe("rum-summary (R11)", () => {
  it("reads plain and JSON-export log lines and ignores the rest", () => {
    const text = [
      '2026-11-24T10:00:00Z info rum {"k":"v","p":"/en","m":{"lcp":2000,"cls":0.02},"w":"s"}',
      JSON.stringify({ message: 'rum {"k":"v","p":"/en","m":{"lcp":3000},"w":"l"}', level: "info" }),
      'warn rum {"k":"e","p":"/en","msg":"boom","src":"/_next/a.js","line":3}',
      "GET /en 200",
      'rum {"k":"v", truncated',
    ].join("\n");
    expect(readReports(text)).toHaveLength(3);
  });

  it("gives p75 per page and for the site, with web.dev ratings", () => {
    expect(p75([1, 2, 3, 4])).toBe(3);
    expect(p75([])).toBeUndefined();
    expect([rating("lcp", 2500), rating("lcp", 3000), rating("cls", 0.3)]).toEqual(["good", "needs improvement", "poor"]);
    const views = [1000, 2000, 3000, 4000].map((lcp) => ({ k: "v", p: "/en/products/geo", m: { lcp }, w: "s" }));
    const { rows, errors } = summarise([...views, { k: "e", p: "/en", msg: "boom" }, { k: "e", p: "/zh-hant", msg: "boom" }]);
    expect(rows[0]).toMatchObject({ page: "(site)", views: 4, lcp: 3000 });
    expect(rows[1]).toMatchObject({ page: "/en/products/geo", views: 4 });
    expect(rows.find((row) => row.page === "(locale: en)")).toMatchObject({ views: 4, lcp: 3000, samples: { lcp: 4, inp: 0 } });
    expect(errors).toEqual([{ error: "boom @ ?:?", count: 2, pages: ["/en", "/zh-hant"] }]);
  });

  it("counts each metric independently and keeps locale totals separate", () => {
    const { rows } = summarise([
      { k: "v", p: "/zh-hant", m: { lcp: 1000, cls: 0 } },
      { k: "v", p: "/zh-hant/products/geo", m: { lcp: 2000 } },
      { k: "v", p: "/zh-hans", m: { inp: 100 } },
    ]);
    expect(rows.find((row) => row.page === "(locale: zh-hant)")).toMatchObject({ views: 2, lcp: 2000, samples: { lcp: 2, cls: 1, inp: 0 } });
    expect(rows[0]).toMatchObject({ page: "(site)", views: 3, samples: { lcp: 2, inp: 1 } });
  });
});
