import type { AuthorityTier, RegionCode } from "../types";
import { REGIONAL_PACKS } from "./packs";

export interface Layer4Result {
  score: number;
  tier: AuthorityTier;
}

export function scoreLayer4(domain: string, region: RegionCode): Layer4Result {
  const pack = REGIONAL_PACKS[region];
  const clean = domain.toLowerCase().replace(/^www\./, "");
  for (const [list, score, tier] of [
    [pack.tier1Local, 10, "tier1"],
    [pack.tier2Local, 7, "tier2"],
    [pack.tier3Local, 5, "tier3"],
    [pack.community, 3, "other"],
  ] as const) {
    if (list.some((item) => clean === item || clean.endsWith(`.${item}`))) {
      return { score, tier };
    }
  }
  return { score: 0, tier: "other" };
}
