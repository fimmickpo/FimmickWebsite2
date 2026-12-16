import { readScanRegion } from "./scan-input";
import type { GeoContext, IndustryCode, RegionCode } from "./types";

export const INDUSTRY_CODES: readonly IndustryCode[] = [
  "finance",
  "medical",
  "legal",
  "technology",
  "retail_ecommerce",
  "travel_hospitality",
  "education",
  "real_estate",
  "manufacturing",
  "media_entertainment",
  "energy_utilities",
  "general_b2b",
  "general_b2c",
];

export const DEFAULT_INDUSTRY: IndustryCode = "general_b2c";
export const DEFAULT_REGION: RegionCode = "global";

const LEGACY_INDUSTRY: Record<string, IndustryCode> = {
  "Marketing & Advertising": "general_b2b",
  Technology: "technology",
  "Finance & Banking": "finance",
  Healthcare: "medical",
  "Retail & E-commerce": "retail_ecommerce",
  "Real Estate": "real_estate",
  Education: "education",
  Other: "general_b2c",
};

export function readIndustry(value: unknown): IndustryCode | null {
  if (typeof value !== "string") return null;
  return (
    INDUSTRY_CODES.find((code) => code === value) ??
    (Object.hasOwn(LEGACY_INDUSTRY, value) ? LEGACY_INDUSTRY[value] ?? null : null)
  );
}

export function resolveScanContext(input: {
  industry?: unknown;
  region?: unknown;
}): GeoContext | null {
  const industry =
    input.industry == null || input.industry === ""
      ? DEFAULT_INDUSTRY
      : readIndustry(input.industry);
  const region =
    input.region == null || input.region === ""
      ? DEFAULT_REGION
      : readScanRegion(input.region);
  if (!industry || !region) return null;
  return { industry, region };
}
