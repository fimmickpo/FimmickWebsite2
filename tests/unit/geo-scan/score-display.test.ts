import { describe, expect, it } from "vitest";
import {
  SCAN_GRADE_BANDS,
  formatDensityDetails,
  formatScanScore,
  formatSignedScoreDelta,
} from "@/lib/v52/geo-scan/score-display";
import { assignGrade } from "@/lib/v52/geo-scan/scoring";

describe("formatScanScore", () => {
  it.each([0, 49.97, 50, 59.97, 60, 63.5, 69.97, 70, 74, 79.97, 80, 89.97, 90, 100])(
    "preserves persisted scan score %s",
    (score) => {
      expect(formatScanScore(score)).toBe(String(score));
    },
  );

  it.each([NaN, Infinity, -1, 101])("rejects unknown or invalid score %s", (score) => {
    expect(() => formatScanScore(score)).toThrow(RangeError);
  });
});

describe("grade band agreement", () => {
  it("covers every legal hundredth exactly once with the scorer grade", () => {
    for (let n = 0; n <= 10000; n++) {
      const score = n / 100;
      const bands = SCAN_GRADE_BANDS.filter(
        (band) =>
          score >= band.minInclusive && (band.maxExclusive === null || score < band.maxExclusive),
      );
      expect(bands, `score ${score}`).toHaveLength(1);
      expect(bands[0]?.grade).toBe(assignGrade(score));
    }
  });
});

describe("score detail formatting", () => {
  it("keeps decimal signed deltas at two places", () => {
    expect(formatSignedScoreDelta(3.456)).toBe("+3.46");
    expect(formatSignedScoreDelta(-3.456)).toBe("-3.46");
    expect(formatSignedScoreDelta(0)).toBe("+0");
  });

  it("formats fractional density details without inventing precision", () => {
    expect(formatDensityDetails("Quality score 7.142857/100")).toBe("Quality score 7.14/100");
    expect(formatDensityDetails("Quality score 30/100")).toBe("Quality score 30/100");
    expect(formatDensityDetails("Quality score 70/100")).toBe("Quality score 70/100");
    expect(formatDensityDetails("Provider unavailable")).toBe("Provider unavailable");
  });
});
