import { computeAuthority } from "../authority/aggregator";
import { formatDensityDetails } from "../score-display";
import type {
  AuthorityTier,
  CitationDensityResult,
  GeoContext,
  GeoCheckResult,
} from "../types";
import { stripNonVisible, visibleText } from "./visibleText";

const AUTHORITY_CONCURRENCY = 5;

export async function checkCitationDensity(
  html: string,
  baseUrl: string,
  context: GeoContext,
): Promise<GeoCheckResult<CitationDensityResult>> {
  const base = new URL(baseUrl);
  const linkPattern = /<a\s[^>]*href=["']([^"']+)["'][^>]*>/gi;
  const externalLinks: string[] = [];
  let match: RegExpExecArray | null;
  const visibleHtml = stripNonVisible(html);
  while ((match = linkPattern.exec(visibleHtml)) !== null) {
    try {
      const href = new URL(match[1], baseUrl);
      if (href.hostname !== base.hostname) externalLinks.push(href.href);
    } catch {}
  }

  const textContent = visibleText(html);
  const words = textContent.split(/\s+/).filter(Boolean).length;
  const citationsPerK = words > 0 ? (externalLinks.length / words) * 1000 : 0;
  const statsMatches =
    textContent.match(/\d+(\.\d+)?%|\$[\d,]+|\d+\s?(million|billion|thousand)/gi) ?? [];
  const sourcePattern = /source:|according to|cites?|reference:|study by/i;
  const statsWithSource = statsMatches.filter((stat) => {
    const index = textContent.indexOf(stat);
    const nearby = textContent.slice(Math.max(0, index - 200), index + 200);
    return sourcePattern.test(nearby);
  }).length;

  const domainsToScore = [
    ...new Set(
      externalLinks
        .slice(0, 20)
        .map((url) => {
          try {
            return new URL(url).hostname;
          } catch {
            return null;
          }
        })
        .filter(Boolean) as string[],
    ),
  ];

  const authorityResults: PromiseSettledResult<
    Awaited<ReturnType<typeof computeAuthority>>
  >[] = [];
  for (let index = 0; index < domainsToScore.length; index += AUTHORITY_CONCURRENCY) {
    const batch = domainsToScore.slice(index, index + AUTHORITY_CONCURRENCY);
    authorityResults.push(
      ...(await Promise.allSettled(
        batch.map((domain) => computeAuthority(domain, context.industry, context.region)),
      )),
    );
  }

  const tierCounts: Record<string, number> = { tier1: 0, tier2: 0, tier3: 0, other: 0 };
  const linkDetails: CitationDensityResult["details"] = [];
  authorityResults.forEach((result, index) => {
    if (result.status === "fulfilled") {
      const { tier, finalScore } = result.value;
      tierCounts[tier] = (tierCounts[tier] ?? 0) + 1;
      linkDetails.push({
        url: externalLinks[index] ?? "",
        domain: domainsToScore[index] ?? "",
        tier: tier as AuthorityTier,
        authorityScore: finalScore,
      });
    }
  });

  const qualityScore = Math.min(
    100,
    (tierCounts.tier1 ?? 0) * 15 +
      (tierCounts.tier2 ?? 0) * 8 +
      (tierCounts.tier3 ?? 0) * 3 +
      Math.min(20, statsWithSource * 5) +
      Math.min(10, citationsPerK * 5),
  );

  const geoDetails: CitationDensityResult = {
    qualityScore,
    totalLinks: externalLinks.length,
    externalLinks: externalLinks.length,
    authorityBreakdown: {
      tier1: tierCounts.tier1 ?? 0,
      tier2: tierCounts.tier2 ?? 0,
      tier3: tierCounts.tier3 ?? 0,
      other: tierCounts.other ?? 0,
    },
    citationsPerThousandWords: Math.round(citationsPerK * 10) / 10,
    hasStatistics: statsMatches.length > 0,
    statisticsWithSource: statsWithSource,
    details: linkDetails,
  };
  const status = qualityScore >= 30 ? "pass" : qualityScore >= 15 ? "warn" : "fail";

  return {
    diagnostic: {
      collection: domainsToScore.length ? "partial" : "complete",
      ...(domainsToScore.length
        ? {
            reason: authorityResults.some((result) => result.status === "rejected")
              ? ("provider-fallback" as const)
              : ("inferred-only" as const),
          }
        : {}),
    },
    status,
    message: `citation_density_${status}`,
    details: formatDensityDetails(`Quality score ${qualityScore}/100`),
    geoDetails,
  };
}
