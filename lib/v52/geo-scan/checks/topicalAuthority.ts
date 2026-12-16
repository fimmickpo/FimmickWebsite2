import {
  callOpenRouter,
  fenceUntrusted,
  UNTRUSTED_SYSTEM_RULE,
  type JsonSchemaFormat,
} from "../ai";
import { INDUSTRY_PACKS } from "../authority/packs";
import { normalizeSitemapUrls } from "../sitemap-urls";
import type {
  GeoCheckResult,
  IndustryCode,
  TopicalAuthorityResult,
} from "../types";

type DetectedCluster = TopicalAuthorityResult["detectedClusters"][number];

const MAX_CLUSTERS = 5;
const MAX_ARTICLES_PER_CLUSTER = 3;
const MAX_TEXT_FIELD = 300;
const OPENROUTER_TIMEOUT_MS = 20_000;

const CLUSTERS_FORMAT: JsonSchemaFormat = {
  name: "topical_clusters",
  schema: {
    type: "object",
    properties: {
      clusters: {
        type: "array",
        items: {
          type: "object",
          properties: {
            topic: { type: "string" },
            pillarPageUrl: {
              type: ["string", "null"],
              description: "One of the given URLs, or null.",
            },
            clusterArticles: {
              type: "array",
              description: `At most ${MAX_ARTICLES_PER_CLUSTER} representative URLs from the cluster.`,
              items: {
                type: "object",
                properties: {
                  url: { type: "string" },
                  title: { type: "string", description: "Inferred from the URL slug." },
                },
                required: ["url", "title"],
                additionalProperties: false,
              },
            },
            completenessScore: {
              type: "integer",
              description: "0-100: how fully the URLs cover the topic.",
            },
          },
          required: ["topic", "pillarPageUrl", "clusterArticles", "completenessScore"],
          additionalProperties: false,
        },
      },
    },
    required: ["clusters"],
    additionalProperties: false,
  },
};

function text(value: unknown): string {
  return typeof value === "string" ? value.slice(0, MAX_TEXT_FIELD) : "";
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : 0;
}

function parseClusters(raw: string): DetectedCluster[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.match(/\[[\s\S]+\]/)?.[0] ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  if (
    parsed.length === 1 &&
    parsed[0] &&
    typeof parsed[0] === "object" &&
    Array.isArray((parsed[0] as Record<string, unknown>).clusters)
  ) {
    parsed = (parsed[0] as Record<string, unknown>).clusters;
  }
  const entries: unknown[] = Array.isArray(parsed) ? parsed : [];

  return entries.slice(0, MAX_CLUSTERS).flatMap((entry: unknown): DetectedCluster[] => {
    if (typeof entry !== "object" || entry === null) return [];
    const cluster = entry as Record<string, unknown>;
    const articles = Array.isArray(cluster.clusterArticles) ? cluster.clusterArticles : [];
    return [
      {
        topic: text(cluster.topic),
        pillarPageUrl: text(cluster.pillarPageUrl),
        pillarPageWordCount: count(cluster.pillarPageWordCount),
        clusterArticles: articles
          .slice(0, MAX_ARTICLES_PER_CLUSTER)
          .flatMap((article): DetectedCluster["clusterArticles"] => {
            if (typeof article !== "object" || article === null) return [];
            const record = article as Record<string, unknown>;
            return [
              {
                url: text(record.url),
                title: text(record.title),
                wordCount: count(record.wordCount),
              },
            ];
          }),
        interlinkCount: count(cluster.interlinkCount),
        completenessScore: count(cluster.completenessScore),
      },
    ];
  });
}

export async function checkTopicalAuthority(
  sitemapUrlsInput: readonly string[] | unknown,
  _clientId: string,
  industry: IndustryCode,
): Promise<GeoCheckResult<TopicalAuthorityResult>> {
  const sitemapUrls = normalizeSitemapUrls(sitemapUrlsInput);
  if (!sitemapUrls.length) {
    return {
      status: "warn",
      message: "topical_authority_no_sitemap",
      diagnostic: { collection: "unsupported", reason: "no-input" },
      geoDetails: {
        topicalCoverageScore: 0,
        detectedClusters: [],
        totalClusters: 0,
        hasOrphanPages: 0,
      },
    };
  }

  const slugGroups: Record<string, string[]> = {};
  for (const url of sitemapUrls) {
    try {
      const parts = new URL(url).pathname.split("/").filter(Boolean);
      if (parts.length >= 2) {
        const prefix = parts[0];
        slugGroups[prefix] = [...(slugGroups[prefix] ?? []), url];
      }
    } catch {}
  }

  if (!Object.values(slugGroups).some((group) => group.length >= 2)) {
    return {
      status: "warn",
      message: "topical_authority_unstructured",
      diagnostic: { collection: "unsupported", reason: "no-input" },
      geoDetails: {
        topicalCoverageScore: 0,
        detectedClusters: [],
        totalClusters: 0,
        hasOrphanPages: 0,
      },
    };
  }

  const industryKeywords = INDUSTRY_PACKS[industry]?.topicalKeywords?.slice(0, 10) ?? [];
  let providerFallback = false;
  let detectedClusters: DetectedCluster[] = [];
  try {
    const prompt =
      "Identify up to 5 topical clusters from the URL groups, each with at most " +
      `${MAX_ARTICLES_PER_CLUSTER} representative articles. You see URLs only, not page content.\n` +
      `Industry keywords: ${industryKeywords.join(", ")}\n` +
      fenceUntrusted("URL GROUPS", JSON.stringify(slugGroups).slice(0, 1500));

    const response = await callOpenRouter({
      model: "anthropic/claude-haiku-4-5",
      messages: [
        { role: "system", content: UNTRUSTED_SYSTEM_RULE },
        { role: "user", content: prompt },
      ],
      maxTokens: 1500,
      responseFormat: CLUSTERS_FORMAT,
      signal: AbortSignal.timeout(OPENROUTER_TIMEOUT_MS),
    });
    detectedClusters = parseClusters(response);
    try {
      const parsed = JSON.parse(response.match(/\[[\s\S]*\]/)?.[0] ?? "null");
      providerFallback = !Array.isArray(parsed) && !Array.isArray(parsed?.clusters);
    } catch {
      providerFallback = true;
    }
  } catch {
    providerFallback = true;
  }

  if (providerFallback) {
    return {
      status: "warn",
      message: "topical_authority_unavailable",
      diagnostic: { collection: "failed", reason: "provider-fallback" },
      geoDetails: {
        topicalCoverageScore: 0,
        detectedClusters: [],
        totalClusters: 0,
        hasOrphanPages: 0,
      },
    };
  }

  const orphanPages = sitemapUrls.filter((url) => {
    try {
      return new URL(url).pathname.split("/").filter(Boolean).length === 1;
    } catch {
      return false;
    }
  }).length;
  const topicalCoverageScore = Math.min(
    100,
    detectedClusters.length * 15 + Math.max(0, 20 - orphanPages * 2),
  );
  const status =
    topicalCoverageScore >= 60 ? "pass" : topicalCoverageScore >= 30 ? "warn" : "fail";

  return {
    diagnostic: { collection: "partial", reason: "inferred-only" },
    status,
    message: `topical_authority_${status}`,
    details: `${detectedClusters.length} clusters detected`,
    geoDetails: {
      topicalCoverageScore,
      detectedClusters,
      totalClusters: detectedClusters.length,
      hasOrphanPages: orphanPages,
    },
  };
}
