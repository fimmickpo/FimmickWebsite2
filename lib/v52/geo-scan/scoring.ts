import type {
  CheckKey,
  CheckResult,
  CheckStatus,
  ScanResultMap,
} from "./types";

export const CORE_PTS = {
  c1_robots: 12,
  c2_llms_txt: 10,
  c3_bot_access: 10,
  c4_structured_data: 7,
  c5_extractability: 6,
} as const;

export const EXT_PTS = {
  c6_llms_full_txt: 3,
  c7_mcp_card: 3,
  c8_sitemap: 3,
  c9_meta_desc: 2,
  c10_headings: 3,
  c11_faq: 3,
  c12_canonical: 2,
  c13_render: 3,
  c14_internal_links: 3,
  c15_entity: 3,
  c16_freshness: 2,
} as const;

export const GEO_PTS = {
  c17_citation_density: 7,
  c18_factual_density: 6,
  c19_topical_authority: 7,
  c20_chunkability: 5,
} as const;

export const CORE_TOTAL = Object.values(CORE_PTS).reduce((sum, points) => sum + points, 0);
export const EXT_TOTAL = Object.values(EXT_PTS).reduce((sum, points) => sum + points, 0);
export const GEO_TOTAL = Object.values(GEO_PTS).reduce((sum, points) => sum + points, 0);

const CORE_EXT_KEYS = [...Object.keys(CORE_PTS), ...Object.keys(EXT_PTS)] as CheckKey[];
const ALL_KEYS = [...CORE_EXT_KEYS, ...Object.keys(GEO_PTS)] as CheckKey[];
const REQUIRED_FOR_GRADE = new Set<CheckKey>(CORE_EXT_KEYS);

export function scorePts(result: CheckResult, weight: number): number {
  return result.status === "pass" ? weight : result.status === "warn" ? weight * 0.5 : 0;
}

export function assignGrade(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 50) return "D";
  return "F";
}

export function capScore(value: number): number {
  return Math.min(100, value);
}

function sumWeightedScore(results: ScanResultMap, points: Record<string, number>): number {
  return Object.keys(points).reduce((sum, key) => {
    const result = results[key as CheckKey] ?? { status: "fail", message: "" };
    return sum + scorePts(result, points[key] ?? 0);
  }, 0);
}

export function calculateScore(results: ScanResultMap): number {
  return sumWeightedScore(results, CORE_PTS) + sumWeightedScore(results, EXT_PTS);
}

export function isAssessable(result: CheckResult | undefined): boolean {
  const collection = result?.diagnostic?.collection;
  if (collection === "failed" || collection === "unsupported") return false;
  return !result?.message?.endsWith("_unavailable");
}

export function calculateGeoScore(results: ScanResultMap): number {
  let earned = 0;
  let possible = 0;
  for (const [key, points] of Object.entries(GEO_PTS)) {
    const result = results[key as CheckKey];
    if (result && !isAssessable(result)) continue;
    possible += points;
    earned += scorePts(result ?? { status: "fail", message: "" }, points);
  }
  if (possible === 0) return 0;
  return Math.round(((earned * GEO_TOTAL) / possible) * 100) / 100;
}

export interface ScanAssessment {
  total: number;
  assessed: number;
  unassessed: number;
  missing: number;
  outcomes: Record<CheckStatus, number>;
  gradable: boolean;
  score: number | null;
  grade: string | null;
}

export function assessScanResults(results: ScanResultMap): ScanAssessment {
  let assessed = 0;
  let unassessed = 0;
  let missing = 0;
  let gradable = true;
  const outcomes: Record<CheckStatus, number> = { pass: 0, warn: 0, fail: 0 };

  for (const key of ALL_KEYS) {
    const result = results[key];
    if (!result) {
      missing += 1;
      gradable = false;
      continue;
    }
    if (!isAssessable(result)) {
      unassessed += 1;
      if (REQUIRED_FOR_GRADE.has(key)) gradable = false;
      continue;
    }
    assessed += 1;
    outcomes[result.status] += 1;
  }

  const score = gradable ? capScore(calculateScore(results) + calculateGeoScore(results)) : null;
  return {
    total: ALL_KEYS.length,
    assessed,
    unassessed,
    missing,
    outcomes,
    gradable,
    score,
    grade: score === null ? null : assignGrade(score),
  };
}
