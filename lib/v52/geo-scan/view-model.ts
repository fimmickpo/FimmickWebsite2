import { CORE_PTS, EXT_PTS, GEO_PTS, capScore } from "./scoring";
import type { CheckKey } from "./types";

export type Bucket = "core" | "extended" | "geo";
export type Effort = "minutes" | "hours" | "days";
export type CheckAssessment = "pass" | "warn" | "fail" | "unknown" | "not-applicable";

const BUCKET_WEIGHTS: Record<Bucket, Readonly<Record<string, number>>> = {
  core: CORE_PTS,
  extended: EXT_PTS,
  geo: GEO_PTS,
};

export interface CheckSlot {
  key: CheckKey;
  bucket: Bucket;
  weight: number;
}

export const CHECK_SLOTS: readonly CheckSlot[] = (
  Object.keys(BUCKET_WEIGHTS) as Bucket[]
).flatMap((bucket) =>
  Object.entries(BUCKET_WEIGHTS[bucket]).map(([key, weight]) => ({
    key: key as CheckKey,
    bucket,
    weight,
  })),
);

export const EFFORT_MAP: Record<CheckKey, Effort> = {
  c1_robots: "minutes",
  c2_llms_txt: "minutes",
  c3_bot_access: "days",
  c4_structured_data: "hours",
  c5_extractability: "days",
  c6_llms_full_txt: "minutes",
  c7_mcp_card: "hours",
  c8_sitemap: "minutes",
  c9_meta_desc: "hours",
  c10_headings: "hours",
  c11_faq: "hours",
  c12_canonical: "minutes",
  c13_render: "days",
  c14_internal_links: "hours",
  c15_entity: "hours",
  c16_freshness: "hours",
  c17_citation_density: "days",
  c18_factual_density: "hours",
  c19_topical_authority: "days",
  c20_chunkability: "hours",
};

export interface FixItem {
  key: CheckKey;
  bucket: Bucket;
  assessment: "warn" | "fail";
  points: number;
  effort: Effort;
}

const EFFORT_RANK: Record<Effort, number> = { minutes: 0, hours: 1, days: 2 };
const GEO_TOTAL = Object.values(GEO_PTS).reduce((sum, points) => sum + points, 0);
const round2 = (value: number) => Math.round(value * 100) / 100;

export function geoScale(assessments: Readonly<Record<string, CheckAssessment>>): number {
  const possible = CHECK_SLOTS.filter(
    (slot) =>
      slot.bucket === "geo" &&
      ["pass", "warn", "fail"].includes(String(assessments[slot.key])),
  ).reduce((sum, slot) => sum + slot.weight, 0);
  return possible > 0 ? GEO_TOTAL / possible : 1;
}

export function pointsToGain(
  weight: number,
  assessment: "warn" | "fail",
): number {
  return assessment === "fail" ? weight : weight / 2;
}

export function rankFixes(
  assessments: Readonly<Record<string, CheckAssessment>>,
): FixItem[] {
  const scale = geoScale(assessments);
  return CHECK_SLOTS.flatMap((slot, index) => {
    const assessment = assessments[slot.key];
    if (assessment !== "warn" && assessment !== "fail") return [];
    const points = round2(
      pointsToGain(slot.weight, assessment) * (slot.bucket === "geo" ? scale : 1),
    );
    return [
      {
        item: {
          key: slot.key,
          bucket: slot.bucket,
          assessment,
          points,
          effort: EFFORT_MAP[slot.key] ?? "hours",
        },
        index,
      },
    ];
  })
    .sort(
      (left, right) =>
        right.item.points - left.item.points ||
        EFFORT_RANK[left.item.effort] - EFFORT_RANK[right.item.effort] ||
        left.index - right.index,
    )
    .map((entry) => entry.item);
}

export function potentialScore(score: number, fixes: readonly FixItem[]): number {
  return capScore(
    Math.round((score + fixes.reduce((sum, fix) => sum + fix.points, 0)) * 100) / 100,
  );
}

export interface BucketPoints {
  earned: number;
  max: number;
}

export function bucketPoints(
  assessments: Readonly<Record<string, CheckAssessment>>,
): Record<Bucket, BucketPoints> {
  const result: Record<Bucket, BucketPoints> = {
    core: { earned: 0, max: 0 },
    extended: { earned: 0, max: 0 },
    geo: { earned: 0, max: 0 },
  };
  for (const slot of CHECK_SLOTS) {
    const assessment = assessments[slot.key];
    result[slot.bucket].max += slot.weight;
    result[slot.bucket].earned +=
      assessment === "pass"
        ? slot.weight
        : assessment === "warn"
          ? slot.weight / 2
          : 0;
  }
  result.geo.earned = Math.min(GEO_TOTAL, round2(result.geo.earned * geoScale(assessments)));
  return result;
}

export function visualStatus(
  assessment: CheckAssessment | undefined,
): "pass" | "warn" | "fail" | "unknown" {
  return assessment === "pass" || assessment === "warn" || assessment === "fail"
    ? assessment
    : "unknown";
}

export type CheckFilter = "all" | "fail" | "warn" | "pass" | "unknown";

export function matchesFilter(
  assessment: CheckAssessment | undefined,
  filter: CheckFilter,
): boolean {
  return filter === "all" || visualStatus(assessment) === filter;
}
