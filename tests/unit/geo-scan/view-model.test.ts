import { describe, expect, it } from "vitest";
import { calculateGeoScore } from "@/lib/v52/geo-scan/scoring";
import { CHECK_KEYS } from "@/lib/v52/geo-scan/types";
import {
  CHECK_SLOTS,
  bucketPoints,
  geoScale,
  matchesFilter,
  potentialScore,
  rankFixes,
  visualStatus,
  type CheckAssessment,
} from "@/lib/v52/geo-scan/view-model";

describe("result view model", () => {
  it("lists all 20 checks once, in scoring order and weight", () => {
    expect(CHECK_SLOTS).toHaveLength(20);
    expect(CHECK_SLOTS.map((slot) => slot.key)).toEqual([...CHECK_KEYS]);
    expect(CHECK_SLOTS.reduce((sum, slot) => sum + slot.weight, 0)).toBe(100);
  });

  it("ranks fixes by points to gain, then quicker effort, and skips unverified checks", () => {
    const assessments: Record<string, CheckAssessment> = {
      c1_robots: "fail",
      c2_llms_txt: "warn",
      c3_bot_access: "unknown",
      c19_topical_authority: "fail",
      c11_faq: "fail",
      c8_sitemap: "pass",
      c6_llms_full_txt: "not-applicable",
    };
    const fixes = rankFixes(assessments);

    expect(fixes.map((fix) => fix.key)).not.toContain("c3_bot_access");
    expect(fixes.map((fix) => fix.key)).not.toContain("c6_llms_full_txt");
    for (let index = 1; index < fixes.length; index++) {
      expect(fixes[index - 1]?.points).toBeGreaterThanOrEqual(fixes[index]?.points ?? 0);
    }
    expect(fixes.find((fix) => fix.key === "c1_robots")?.points).toBe(12);
    expect(fixes.find((fix) => fix.key === "c2_llms_txt")?.points).toBe(5);
  });

  it("caps potential score at two decimals and never above 100", () => {
    expect(potentialScore(63.5, rankFixes({ c1_robots: "fail" }))).toBe(75.5);
    expect(potentialScore(99, rankFixes({ c1_robots: "fail" }))).toBe(100);
    expect(potentialScore(10.335, [])).toBe(10.34);
  });

  it("earns full points for pass, half for warn and none for unverified checks", () => {
    const points = bucketPoints({
      c1_robots: "pass",
      c2_llms_txt: "warn",
      c3_bot_access: "unknown",
    });
    expect(points.core).toEqual({ earned: 17, max: 45 });
    expect(points.extended.max).toBe(30);
    expect(points.geo).toEqual({ earned: 0, max: 25 });
  });

  it("reads not-applicable and missing verdicts as not checked", () => {
    expect(visualStatus("not-applicable")).toBe("unknown");
    expect(visualStatus(undefined)).toBe("unknown");
    expect(matchesFilter("not-applicable", "unknown")).toBe(true);
    expect(matchesFilter("fail", "all")).toBe(true);
    expect(matchesFilter("fail", "pass")).toBe(false);
  });

  it("rescales GEO fixes and points over the assessed GEO checks", () => {
    const assessments: Record<string, CheckAssessment> = {
      c17_citation_density: "fail",
      c18_factual_density: "unknown",
      c19_topical_authority: "pass",
      c20_chunkability: "pass",
    };
    const before = calculateGeoScore({
      c17_citation_density: { status: "fail", message: "" },
      c18_factual_density: { status: "fail", message: "factual_density_unavailable" },
      c19_topical_authority: { status: "pass", message: "" },
      c20_chunkability: { status: "pass", message: "" },
    });
    const after = calculateGeoScore({
      c17_citation_density: { status: "pass", message: "" },
      c18_factual_density: { status: "fail", message: "factual_density_unavailable" },
      c19_topical_authority: { status: "pass", message: "" },
      c20_chunkability: { status: "pass", message: "" },
    });
    const c17 = rankFixes(assessments).find((fix) => fix.key === "c17_citation_density");

    expect(c17?.points).toBeCloseTo(after - before, 1);
    expect(c17?.points).toBe(9.21);
    expect(bucketPoints(assessments).geo.earned).toBeCloseTo(before, 1);
    expect(geoScale({})).toBe(1);
  });
});
