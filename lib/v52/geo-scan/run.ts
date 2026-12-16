import { checkBotAccess } from "./checks/botAccess";
import { checkCanonical } from "./checks/canonical";
import { checkChunkability } from "./checks/chunkability";
import { checkCitationDensity } from "./checks/citationDensity";
import { checkContentFreshness } from "./checks/contentFreshness";
import { checkEntitySignals } from "./checks/entitySignals";
import { analyzeExtractability } from "./checks/extractability";
import { checkFactualDensity } from "./checks/factualDensity";
import { checkFaqDetection } from "./checks/faqDetection";
import { checkHeadingStructure } from "./checks/headingStructure";
import { checkInternalLinks } from "./checks/internalLinks";
import { checkLlmsFullTxt } from "./checks/llmsFullTxt";
import { checkLlmsTxt } from "./checks/llmsTxt";
import { checkMcpCard } from "./checks/mcpCard";
import { checkMetaDescription } from "./checks/metaDescription";
import { checkRobots } from "./checks/robots";
import { checkServerText } from "./checks/serverText";
import { checkSitemap } from "./checks/sitemap";
import { analyzeStructuredData } from "./checks/structuredData";
import { checkTopicalAuthority } from "./checks/topicalAuthority";
import { resolveScanContext } from "./context";
import { fetchPublicUrl, isPublicAddress, PublicUrlError, type PublicUrlFetch } from "./public-url";
import { isScannableHost, normalizeScanUrl } from "./scan-input";
import { assessScanResults, assignGrade, isAssessable } from "./scoring";
import { fetchSitemapPageUrls } from "./sitemap-fetch";
import { parseSitemapUrls } from "./sitemap-urls";
import {
  CHECK_KEYS,
  type CheckKey,
  type CheckResult,
  type ChunkabilityResult,
  type CitationDensityResult,
  type GeoContext,
  type IndustryCode,
  type RegionCode,
  type ScanResultMap,
} from "./types";
import { GEO_SCAN_USER_AGENT } from "./user-agent";
import {
  bucketPoints,
  rankFixes,
  type Bucket,
  type BucketPoints,
  type CheckAssessment,
  type FixItem,
} from "./view-model";

const PAGE_TIMEOUT_MS = 15_000;
const SITEMAP_TIMEOUT_MS = 8_000;
const HTML_CONTENT_TYPES = ["text/html", "application/xhtml+xml", "text/plain"];

export type GeoScanErrorCode =
  | "INVALID_INPUT"
  | "SCAN_UNREACHABLE"
  | "SCAN_PAGE_UNAVAILABLE"
  | "SCAN_UNAVAILABLE";

export const GEO_SCAN_ERROR_STATUS: Record<GeoScanErrorCode, number> = {
  INVALID_INPUT: 400,
  SCAN_UNREACHABLE: 422,
  SCAN_PAGE_UNAVAILABLE: 502,
  SCAN_UNAVAILABLE: 503,
};

export class GeoScanError extends Error {
  constructor(
    readonly code: GeoScanErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "GeoScanError";
  }
}

export interface GeoScanInput {
  url: unknown;
  industry?: unknown;
  region?: unknown;
  sitemapUrls?: unknown;
}

export interface NormalizedGeoScanInput {
  requestedUrl: string;
  baseUrl: string;
  domain: string;
  industry: IndustryCode;
  region: RegionCode;
  sitemapUrls: string[];
}

export interface GeoScanDeps {
  fetcher?: PublicUrlFetch;
  fetchSitemapUrls?: typeof fetchSitemapPageUrls;
}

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

export function normalizeGeoScanInput(input: GeoScanInput): NormalizedGeoScanInput {
  if (typeof input.url !== "string" || !input.url.trim()) {
    throw new GeoScanError("INVALID_INPUT", "Invalid URL");
  }

  let requestedUrl: string;
  let parsed: URL;
  try {
    requestedUrl = normalizeScanUrl(input.url);
    parsed = new URL(requestedUrl);
  } catch {
    throw new GeoScanError("INVALID_INPUT", "Invalid URL format");
  }
  if (parsed.username || parsed.password) {
    throw new GeoScanError("INVALID_INPUT", "URL must use HTTP or HTTPS without credentials");
  }
  if (!isScannableHost(parsed.hostname)) {
    throw new GeoScanError("INVALID_INPUT", "Invalid URL format");
  }
  if (
    (/^\[|^(?:\d{1,3}\.){3}\d{1,3}$/.test(parsed.hostname)) &&
    !isPublicAddress(parsed.hostname)
  ) {
    throw new GeoScanError(
      "INVALID_INPUT",
      "URL must resolve to a public HTTP or HTTPS address",
    );
  }

  const industryInput =
    typeof input.industry === "string" ? input.industry.trim() : input.industry;
  const regionInput =
    typeof input.region === "string" ? input.region.trim() : input.region;
  const context = resolveScanContext({ industry: industryInput, region: regionInput });
  if (!context) throw new GeoScanError("INVALID_INPUT", "Invalid scan context");

  const sitemapUrls = parseSitemapUrls(input.sitemapUrls);
  if (!sitemapUrls.ok) throw new GeoScanError("INVALID_INPUT", "Invalid sitemapUrls");

  return {
    requestedUrl,
    baseUrl: parsed.origin,
    domain: parsed.hostname,
    industry: context.industry,
    region: context.region,
    sitemapUrls: sitemapUrls.urls,
  };
}

function errorCheck(): CheckResult {
  return {
    status: "fail",
    message: "check_error",
    diagnostic: { collection: "failed", reason: "parse-failed" },
  };
}

function settledValue<T extends CheckResult>(
  settled: PromiseSettledResult<T>,
  fallback: CheckResult,
): T | CheckResult {
  return settled.status === "fulfilled" ? settled.value : fallback;
}

function sanitizeGeoDetails(key: CheckKey, value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  if (key === "c17_citation_density") {
    const data = value as CitationDensityResult;
    return {
      ...data,
      details: data.details.slice(0, 20).map((detail) => ({
        ...detail,
        url: detail.url.slice(0, 500),
        domain: detail.domain.slice(0, 253),
      })),
    };
  }
  if (key === "c20_chunkability") {
    const data = value as ChunkabilityResult;
    return {
      ...data,
      chunkAnalysis: data.chunkAnalysis.slice(0, 50).map((chunk) => ({
        ...chunk,
        heading: chunk.heading.slice(0, 300),
      })),
    };
  }
  return value;
}

function summarizeCheck(key: CheckKey, result: CheckResult): GeoScanCheckSummary {
  const summary: GeoScanCheckSummary = {
    status: result.status,
    message: result.message,
  };
  if (result.details !== undefined) summary.details = result.details;
  if (result.diagnostic) summary.diagnostic = result.diagnostic;
  if (result.collectorAccess) summary.collectorAccess = result.collectorAccess;
  if ("geoDetails" in result && result.geoDetails) {
    summary.geoDetails = sanitizeGeoDetails(key, result.geoDetails);
  }
  return summary;
}

export async function runGeoScan(
  input: GeoScanInput,
  deps: GeoScanDeps = {},
): Promise<GeoScanResult> {
  const normalized = normalizeGeoScanInput(input);
  const fetcher = deps.fetcher ?? fetchPublicUrl;
  const context: GeoContext = {
    industry: normalized.industry,
    region: normalized.region,
  };

  let pageResponse: Response;
  try {
    pageResponse = await fetcher(normalized.baseUrl, {
      headers: { "User-Agent": GEO_SCAN_USER_AGENT },
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof PublicUrlError) {
      if (error.code === "UNSAFE_URL") {
        throw new GeoScanError(
          "INVALID_INPUT",
          "URL must resolve to a public HTTP or HTTPS address",
        );
      }
      throw new GeoScanError("SCAN_PAGE_UNAVAILABLE", "SCAN_PAGE_UNAVAILABLE");
    }
    throw new GeoScanError("SCAN_UNREACHABLE", "SCAN_UNREACHABLE");
  }

  const accessDenied = [401, 403, 429].includes(pageResponse.status);
  const contentType = pageResponse.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (
    !accessDenied &&
    (!pageResponse.ok || (contentType && !HTML_CONTENT_TYPES.includes(contentType)))
  ) {
    await pageResponse.body?.cancel().catch(() => {});
    throw new GeoScanError("SCAN_PAGE_UNAVAILABLE", "SCAN_PAGE_UNAVAILABLE");
  }

  let html = "";
  if (accessDenied) {
    await pageResponse.body?.cancel().catch(() => {});
  } else {
    try {
      html = await pageResponse.text();
    } catch {
      throw new GeoScanError("SCAN_PAGE_UNAVAILABLE", "SCAN_PAGE_UNAVAILABLE");
    }
    if (!html.trim()) {
      throw new GeoScanError("SCAN_PAGE_UNAVAILABLE", "SCAN_PAGE_UNAVAILABLE");
    }
  }

  const sitemapPromise = normalized.sitemapUrls.length
    ? Promise.resolve(normalized.sitemapUrls)
    : (deps.fetchSitemapUrls ?? fetchSitemapPageUrls)(fetcher, normalized.baseUrl, {
        timeoutMs: SITEMAP_TIMEOUT_MS,
      }).catch(() => []);

  const coreAndExtended = Promise.allSettled([
    checkRobots(normalized.baseUrl, fetcher),
    checkLlmsTxt(normalized.baseUrl, fetcher),
    checkBotAccess(normalized.baseUrl, fetcher),
    Promise.resolve().then(() => analyzeStructuredData(html)),
    Promise.resolve().then(() => analyzeExtractability(html)),
    checkLlmsFullTxt(normalized.baseUrl, fetcher),
    checkMcpCard(normalized.baseUrl, html, fetcher),
    checkSitemap(normalized.baseUrl, fetcher),
    Promise.resolve().then(() => checkMetaDescription(html, normalized.baseUrl)),
    Promise.resolve().then(() => checkHeadingStructure(html, normalized.baseUrl)),
    Promise.resolve().then(() => checkFaqDetection(html, normalized.baseUrl)),
    Promise.resolve().then(() => checkCanonical(html, normalized.baseUrl)),
    Promise.resolve().then(() => checkServerText(html, normalized.baseUrl)),
    Promise.resolve().then(() => checkInternalLinks(html, normalized.baseUrl)),
    Promise.resolve().then(() => checkEntitySignals(html, normalized.baseUrl)),
    Promise.resolve().then(() => checkContentFreshness(html, normalized.baseUrl)),
  ]);

  const geoChecks: Promise<CheckResult>[] = [
    checkCitationDensity(html, normalized.baseUrl, context),
    checkFactualDensity(html, context),
    sitemapPromise
      .catch(() => [])
      .then((urls) => checkTopicalAuthority(urls, "", context.industry)),
    checkChunkability(html, context),
  ];

  const [coreSettled, geoSettled] = await Promise.all([
    coreAndExtended,
    Promise.allSettled(geoChecks),
  ]);
  const checkError = errorCheck();
  const [
    c1_robots,
    c2_llms_txt,
    c3_bot_access,
    c4_structured_data,
    c5_extractability,
    c6_llms_full_txt,
    c7_mcp_card,
    c8_sitemap,
    c9_meta_desc,
    c10_headings,
    c11_faq,
    c12_canonical,
    c13_render,
    c14_internal_links,
    c15_entity,
    c16_freshness,
  ] = coreSettled.map((result) => settledValue(result, checkError));
  const [c17_citation_density, c18_factual_density, c19_topical_authority, c20_chunkability] =
    geoSettled.map((result) => settledValue(result, checkError));

  const results = {
    c1_robots,
    c2_llms_txt,
    c3_bot_access,
    c4_structured_data,
    c5_extractability,
    c6_llms_full_txt,
    c7_mcp_card,
    c8_sitemap,
    c9_meta_desc,
    c10_headings,
    c11_faq,
    c12_canonical,
    c13_render,
    c14_internal_links,
    c15_entity,
    c16_freshness,
    c17_citation_density,
    c18_factual_density,
    c19_topical_authority,
    c20_chunkability,
  } as Record<CheckKey, CheckResult>;

  const assessment = assessScanResults(results as ScanResultMap);
  const assessments: Record<string, CheckAssessment> = {};
  for (const key of CHECK_KEYS) {
    const result = results[key];
    assessments[key] =
      accessDenied || !isAssessable(result) ? "unknown" : result.status;
  }
  const score = accessDenied || !assessment.gradable ? null : assessment.score;
  const grade = score === null ? null : assignGrade(score);

  return {
    requestedUrl: normalized.requestedUrl,
    url: normalized.baseUrl,
    domain: normalized.domain,
    industry: context.industry,
    region: context.region,
    score,
    grade,
    accessDenied,
    assessed: accessDenied ? 0 : assessment.assessed,
    total: CHECK_KEYS.length,
    buckets: bucketPoints(assessments),
    checks: Object.fromEntries(
      CHECK_KEYS.map((key) => [key, summarizeCheck(key, results[key])]),
    ) as Record<CheckKey, GeoScanCheckSummary>,
    fixes: accessDenied ? [] : rankFixes(assessments),
  };
}
