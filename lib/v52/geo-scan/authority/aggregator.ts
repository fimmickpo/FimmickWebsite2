import type { AuthorityBreakdown, AuthorityTier, IndustryCode, RegionCode } from "../types";
import { cacheGet, cacheSet, CACHE_TTL } from "./cache";
import { scoreLayer1 } from "./layer1-tld";
import { scoreLayer2, type Layer2Deps } from "./layer2-signals";
import { scoreLayer3 } from "./layer3-industry";
import { scoreLayer4 } from "./layer4-regional";

export async function computeAuthority(
  domain: string,
  industry: IndustryCode,
  region: RegionCode,
  dynamicBoost: number | null = null,
  deps: Layer2Deps = {},
): Promise<AuthorityBreakdown> {
  const cacheKey = `authority:${domain}:${industry}:${region}`;
  const cached = cacheGet<AuthorityBreakdown>(cacheKey);
  if (cached) return cached;

  const [layer2, layer3, layer4] = await Promise.all([
    scoreLayer2(domain, deps),
    Promise.resolve(scoreLayer3(domain, industry)),
    Promise.resolve(scoreLayer4(domain, region)),
  ]);
  const layer1 = scoreLayer1(domain);

  const hasDynamic = dynamicBoost !== null && dynamicBoost !== undefined;
  const weights = hasDynamic
    ? { l1: 0.15, l2: 0.3, l3: 0.25, l4: 0.15, l5: 0.15 }
    : { l1: 0.2, l2: 0.35, l3: 0.3, l4: 0.15, l5: 0 };

  const raw =
    layer1.baseScore * weights.l1 +
    layer2.signalScore * weights.l2 +
    layer3.adjustedScore * weights.l3 +
    layer4.score * weights.l4 +
    (hasDynamic ? dynamicBoost! * weights.l5 : 0);

  const finalScore = Math.min(10, raw);
  const tier: AuthorityTier =
    finalScore >= 8
      ? "tier1"
      : finalScore >= 6
        ? "tier2"
        : finalScore >= 3
          ? "tier3"
          : "other";

  const result: AuthorityBreakdown = {
    layer1_tld: { baseScore: layer1.baseScore, category: layer1.category },
    layer2_signals: {
      signalScore: layer2.signalScore,
      signals: layer2.signals as Record<string, unknown>,
    },
    layer3_industry: {
      score: layer3.score,
      tier: layer3.tier,
      multiplier: layer3.multiplier,
    },
    layer4_regional: { score: layer4.score, tier: layer4.tier },
    layer5_dynamic: hasDynamic
      ? { zScore: 0, dynamicBoost: dynamicBoost!, citationFrequency90d: 0 }
      : null,
    finalScore,
    tier,
    totalScore: finalScore,
    layer1Score: layer1.baseScore,
    layer2Score: layer2.signalScore,
    layer3Score: layer3.adjustedScore,
    layer4Score: layer4.score,
  };

  cacheSet(cacheKey, result, CACHE_TTL.AUTHORITY);
  return result;
}

export async function getTier(
  domain: string,
  industry: IndustryCode,
  region: RegionCode,
  deps: Layer2Deps = {},
): Promise<AuthorityTier> {
  return (await computeAuthority(domain, industry, region, null, deps)).tier;
}
