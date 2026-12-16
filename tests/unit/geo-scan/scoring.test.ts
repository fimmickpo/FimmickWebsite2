import { describe, expect, it } from "vitest";
import {
  CORE_PTS,
  CORE_TOTAL,
  EXT_PTS,
  EXT_TOTAL,
  GEO_PTS,
  GEO_TOTAL,
  assessScanResults,
  assignGrade,
  calculateGeoScore,
  calculateScore,
  capScore,
  isAssessable,
  scorePts,
} from "@/lib/v52/geo-scan/scoring";
import { CHECK_KEYS, type CheckKey, type CheckResult, type ScanResultMap } from "@/lib/v52/geo-scan/types";

const result = (
  status: CheckResult["status"],
  extra: Partial<CheckResult> = {},
): CheckResult => ({ status, message: "test", ...extra });

const fullResults = (
  overrides: Partial<Record<CheckKey, CheckResult>> = {},
): Record<CheckKey, CheckResult> =>
  ({
    ...Object.fromEntries(CHECK_KEYS.map((key) => [key, result("pass")])),
    ...overrides,
  }) as Record<CheckKey, CheckResult>;

describe("geo scan scoring weights", () => {
  it("keeps the frozen 45 / 30 / 25 split across twenty unique checks", () => {
    expect(CORE_TOTAL).toBe(45);
    expect(EXT_TOTAL).toBe(30);
    expect(GEO_TOTAL).toBe(25);
    expect(CORE_TOTAL + EXT_TOTAL + GEO_TOTAL).toBe(100);

    const live = [...Object.keys(CORE_PTS), ...Object.keys(EXT_PTS), ...Object.keys(GEO_PTS)];
    expect(live).toHaveLength(20);
    expect(new Set(live).size).toBe(20);
    expect(live.sort()).toEqual([...CHECK_KEYS].sort());
  });

  it("awards full points for pass, half for warn and none for fail", () => {
    expect(scorePts(result("pass"), 12)).toBe(12);
    expect(scorePts(result("warn"), 12)).toBe(6);
    expect(scorePts(result("fail"), 12)).toBe(0);
  });

  it("caps totals at 100", () => {
    expect(capScore(0)).toBe(0);
    expect(capScore(87.5)).toBe(87.5);
    expect(capScore(100)).toBe(100);
    expect(capScore(100.1)).toBe(100);
  });
});

describe("geo scan grade bands", () => {
  it.each([
    [100, "A+"],
    [90, "A+"],
    [89.99, "A"],
    [80, "A"],
    [79.99, "B"],
    [70, "B"],
    [69.99, "C"],
    [60, "C"],
    [59.99, "D"],
    [50, "D"],
    [49.99, "F"],
    [0, "F"],
  ] as const)("scores %s as grade %s", (score, grade) => {
    expect(assignGrade(score)).toBe(grade);
  });
});

describe("core, extended and GEO scoring", () => {
  it("calculates core plus extended points out of 75", () => {
    expect(calculateScore(fullResults())).toBe(75);
    expect(calculateScore(fullResults(Object.fromEntries(CHECK_KEYS.map((key) => [key, result("warn")]))))).toBe(37.5);
  });

  it("rescales the GEO bucket only over assessable checks", () => {
    const geo = {
      c17_citation_density: result("pass"),
      c18_factual_density: result("fail", {
        message: "factual_density_unavailable",
        diagnostic: { collection: "partial", reason: "provider-fallback" },
      }),
      c19_topical_authority: result("warn", {
        message: "topical_authority_unavailable",
        diagnostic: { collection: "failed", reason: "provider-fallback" },
      }),
      c20_chunkability: result("pass"),
    } satisfies ScanResultMap;

    expect(calculateGeoScore(geo)).toBe(25);
  });

  it("rescales fractional GEO points and keeps failed findings assessable", () => {
    const geo = {
      c17_citation_density: result("pass"),
      c18_factual_density: result("fail", {
        message: "factual_density_unavailable",
      }),
      c19_topical_authority: result("warn"),
      c20_chunkability: result("fail"),
    } satisfies ScanResultMap;

    expect(calculateGeoScore(geo)).toBe(13.82);
  });

  it("distinguishes outages from confirmed findings", () => {
    expect(
      isAssessable({
        status: "fail",
        message: "structured_data_fetch_error",
        diagnostic: { collection: "failed", reason: "fetch-failed" },
      }),
    ).toBe(false);
    expect(
      isAssessable({
        status: "fail",
        message: "structured_data_missing",
      }),
    ).toBe(true);
    expect(isAssessable(result("warn", { message: "topical_authority_unavailable" }))).toBe(false);
    expect(
      isAssessable(result("warn", { diagnostic: { collection: "partial", reason: "inferred-only" } })),
    ).toBe(true);
  });
});

describe("partial scan safeguards", () => {
  it("never presents an offline subset as a full grade", () => {
    const partial: ScanResultMap = {
      c4_structured_data: result("fail", { message: "structured_data_missing" }),
      c9_meta_desc: result("pass", { message: "meta_desc_good" }),
      c10_headings: result("warn", { message: "headings_shallow" }),
    };

    expect(assessScanResults(partial)).toEqual({
      total: 20,
      assessed: 3,
      unassessed: 0,
      missing: 17,
      outcomes: { pass: 1, warn: 1, fail: 1 },
      gradable: false,
      score: null,
      grade: null,
    });
  });

  it("separates missing, unassessed and confirmed checks", () => {
    const mixed: ScanResultMap = {
      c4_structured_data: result("fail", {
        message: "structured_data_fetch_error",
        diagnostic: { collection: "failed", reason: "fetch-failed" },
      }),
      c9_meta_desc: result("fail", { message: "meta_desc_missing" }),
    };

    expect(assessScanResults(mixed)).toMatchObject({
      assessed: 1,
      unassessed: 1,
      missing: 18,
      outcomes: { pass: 0, warn: 0, fail: 1 },
      gradable: false,
      score: null,
      grade: null,
    });
  });

  it("allows a complete scan with provider-backed GEO checks unassessed", () => {
    const results = fullResults({
      c18_factual_density: result("fail", {
        message: "factual_density_unavailable",
        diagnostic: { collection: "partial", reason: "provider-fallback" },
      }),
      c19_topical_authority: result("warn", {
        message: "topical_authority_unavailable",
        diagnostic: { collection: "failed", reason: "provider-fallback" },
      }),
    });

    expect(assessScanResults(results)).toMatchObject({
      total: 20,
      assessed: 18,
      unassessed: 2,
      missing: 0,
      outcomes: { pass: 18, warn: 0, fail: 0 },
      gradable: true,
      score: 100,
      grade: "A+",
    });
  });

  it("does not grade a missing or unassessed required core/extended check", () => {
    const unassessedCore = fullResults({
      c1_robots: result("fail", {
        message: "robots_fetch_error",
        diagnostic: { collection: "failed", reason: "fetch-failed" },
      }),
    });
    expect(assessScanResults(unassessedCore)).toMatchObject({
      assessed: 19,
      unassessed: 1,
      gradable: false,
      score: null,
      grade: null,
    });

    const missing: ScanResultMap = fullResults();
    delete missing.c10_headings;
    expect(assessScanResults(missing)).toMatchObject({
      assessed: 19,
      missing: 1,
      gradable: false,
      score: null,
      grade: null,
    });
  });

  it("grades a complete scan whose checks all produced confirmed failures", () => {
    const allFail = Object.fromEntries(
      CHECK_KEYS.map((key) => [key, result("fail", { message: "confirmed_failure" })]),
    ) as Record<CheckKey, CheckResult>;

    expect(assessScanResults(allFail)).toEqual({
      total: 20,
      assessed: 20,
      unassessed: 0,
      missing: 0,
      outcomes: { pass: 0, warn: 0, fail: 20 },
      gradable: true,
      score: 0,
      grade: "F",
    });
  });
});
