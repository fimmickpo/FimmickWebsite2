import type { Bucket, BucketPoints, FixItem } from "./view-model";

export const CHECK_KEYS = [
  "c1_robots",
  "c2_llms_txt",
  "c3_bot_access",
  "c4_structured_data",
  "c5_extractability",
  "c6_llms_full_txt",
  "c7_mcp_card",
  "c8_sitemap",
  "c9_meta_desc",
  "c10_headings",
  "c11_faq",
  "c12_canonical",
  "c13_render",
  "c14_internal_links",
  "c15_entity",
  "c16_freshness",
  "c17_citation_density",
  "c18_factual_density",
  "c19_topical_authority",
  "c20_chunkability",
] as const;

export type CheckKey = (typeof CHECK_KEYS)[number];
export type CheckStatus = "pass" | "warn" | "fail";

export type CollectionState =
  | "complete"
  | "partial"
  | "blocked"
  | "failed"
  | "unsupported"
  | "unknown";

export type DiagnosticReason =
  | "provider-fallback"
  | "inferred-only"
  | "no-input"
  | "fetch-failed"
  | "parse-failed";

export interface CheckDiagnostic {
  collection: CollectionState;
  reason?: DiagnosticReason;
}

export interface CollectorAccess {
  crawler: string;
  role: "search" | "training" | "user_triggered";
  policy: "allowed" | "blocked" | "unknown";
  probe: "reachable" | "unreachable" | "not_measured";
}

export interface CheckResult {
  collectorAccess?: CollectorAccess[];
  status: CheckStatus;
  message: string;
  details?: string;
  diagnostic?: CheckDiagnostic;
}

export type GeoCheckResult<T> = CheckResult & { geoDetails?: T };
export type ScanResultMap = Partial<Record<CheckKey, CheckResult>>;

export interface ScanResults {
  c1_robots: CheckResult;
  c2_llms_txt: CheckResult;
  c3_bot_access: CheckResult;
  c4_structured_data: CheckResult;
  c5_extractability: CheckResult;
  c6_llms_full_txt?: CheckResult;
  c7_mcp_card?: CheckResult;
  c8_sitemap?: CheckResult;
  c9_meta_desc?: CheckResult;
  c10_headings?: CheckResult;
  c11_faq?: CheckResult;
  c12_canonical?: CheckResult;
  c13_render?: CheckResult;
  c14_internal_links?: CheckResult;
  c15_entity?: CheckResult;
  c16_freshness?: CheckResult;
}

export type IndustryCode =
  | "finance"
  | "medical"
  | "legal"
  | "technology"
  | "retail_ecommerce"
  | "travel_hospitality"
  | "education"
  | "real_estate"
  | "manufacturing"
  | "media_entertainment"
  | "energy_utilities"
  | "general_b2b"
  | "general_b2c";

export type RegionCode =
  | "HK"
  | "TW"
  | "SG"
  | "JP"
  | "KR"
  | "US"
  | "UK"
  | "EU"
  | "AU"
  | "CA"
  | "global";

export type AuthorityTier = "tier1" | "tier2" | "tier3" | "other" | "blacklist";

export interface AuthorityBreakdown {
  layer1_tld: { baseScore: number; category: string };
  layer2_signals: { signalScore: number; signals: Record<string, unknown> };
  layer3_industry: { score: number; tier: AuthorityTier; multiplier: number };
  layer4_regional: { score: number; tier: AuthorityTier };
  layer5_dynamic: {
    zScore: number;
    dynamicBoost: number;
    citationFrequency90d: number;
  } | null;
  finalScore: number;
  tier: AuthorityTier;
  totalScore?: number;
  layer1Score?: number;
  layer2Score?: number;
  layer3Score?: number;
  layer4Score?: number;
}

export interface CheckContext {
  industry: IndustryCode;
  region: RegionCode;
  clientId?: string;
}

export interface CitationDensityResult {
  qualityScore: number;
  totalLinks: number;
  externalLinks: number;
  authorityBreakdown: { tier1: number; tier2: number; tier3: number; other: number };
  citationsPerThousandWords: number;
  hasStatistics: boolean;
  statisticsWithSource: number;
  details: Array<{ url: string; domain: string; tier: AuthorityTier; authorityScore: number }>;
}

export interface FactualDensityResult {
  qualityScore: number | null;
  numberDensity: number;
  namedEntityDensity: number;
  dateReferences: number;
  hasComparativeData: boolean;
  hasTimeSeriesData: boolean;
  uniquenessScore: number | null;
  uniquenessStatus: "observed" | "unavailable";
  uniqueClaims: string[];
}

export interface TopicalAuthorityResult {
  topicalCoverageScore: number;
  detectedClusters: Array<{
    topic: string;
    pillarPageUrl: string;
    pillarPageWordCount: number;
    clusterArticles: Array<{ url: string; title: string; wordCount: number }>;
    interlinkCount: number;
    completenessScore: number;
  }>;
  totalClusters: number;
  hasOrphanPages: number;
}

export interface ChunkabilityResult {
  avgChunkLength: number;
  optimalChunkRatio: number;
  hasFaqStyle: boolean;
  totalChunks: number;
  chunkAnalysis: Array<{
    heading: string;
    wordCount: number;
    tokenEstimate: number;
    isAnswerFirst: boolean;
    isSelfContained: boolean;
    hasDefinition: boolean;
    hasList: boolean;
    extractabilityScore: number;
  }>;
}

export interface ScanResultsV3 {
  c17_citation_density?: CitationDensityResult;
  c18_factual_density?: FactualDensityResult;
  c19_topical_authority?: TopicalAuthorityResult;
  c20_chunkability?: ChunkabilityResult;
  geoScore?: number;
  grade?: string;
}

export type GeoContext = Pick<CheckContext, "industry" | "region">;

export interface GeoScanCheckSummary {
  status: CheckResult["status"];
  message: string;
  details?: string;
  diagnostic?: CheckResult["diagnostic"];
  collectorAccess?: CheckResult["collectorAccess"];
  geoDetails?: unknown;
}

export interface GeoScanResult {
  requestedUrl: string;
  url: string;
  domain: string;
  industry: IndustryCode;
  region: RegionCode;
  score: number | null;
  grade: string | null;
  accessDenied: boolean;
  assessed: number;
  total: number;
  buckets: Record<Bucket, BucketPoints>;
  checks: Record<CheckKey, GeoScanCheckSummary>;
  fixes: FixItem[];
}
