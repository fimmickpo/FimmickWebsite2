import type { AuthorityTier, IndustryCode } from "../types";
import { INDUSTRY_PACKS } from "./packs";

export interface Layer3Result {
  score: number;
  tier: AuthorityTier;
  multiplier: number;
  adjustedScore: number;
}

export function scoreLayer3(domain: string, industry: IndustryCode): Layer3Result {
  const pack = INDUSTRY_PACKS[industry];
  const clean = domain.toLowerCase().replace(/^www\./, "");
  let score = 0;
  let tier: AuthorityTier = "other";

  if (pack.authorityDomains.tier1.some((item) => clean === item || clean.endsWith(`.${item}`))) {
    score = 10;
    tier = "tier1";
  } else if (
    pack.authorityDomains.tier2.some((item) => clean === item || clean.endsWith(`.${item}`))
  ) {
    score = 7;
    tier = "tier2";
  } else if (
    pack.authorityDomains.tier3.some((item) => clean === item || clean.endsWith(`.${item}`))
  ) {
    score = 5;
    tier = "tier3";
  }

  return {
    score,
    tier,
    multiplier: pack.multiplier,
    adjustedScore: Math.min(10, score * pack.multiplier),
  };
}
