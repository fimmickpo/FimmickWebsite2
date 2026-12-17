import { canonicalIntent } from "@/lib/intent-parse";

export type CtaName = "book" | "contact" | "scan";
export type LeadFunnel = "call" | "scan";

export const UTM_FIELDS = [
  ["utm_source", "utmSource"],
  ["utm_medium", "utmMedium"],
  ["utm_campaign", "utmCampaign"],
  ["utm_content", "utmContent"],
  ["utm_term", "utmTerm"],
] as const;

export type UtmParameter = (typeof UTM_FIELDS)[number][0];
export type UtmField = (typeof UTM_FIELDS)[number][1];

export type LandingAttribution = {
  landingPath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
};

export type LeadAttribution = LandingAttribution & {
  originCta: CtaName | "";
  originPlacement: string;
  originPath: string;
  originIntent: string;
};

export const EMPTY_LANDING: LandingAttribution = {
  landingPath: "",
  utmSource: "",
  utmMedium: "",
  utmCampaign: "",
  utmContent: "",
  utmTerm: "",
};

export const EMPTY_LEAD_ATTRIBUTION: LeadAttribution = {
  ...EMPTY_LANDING,
  originCta: "",
  originPlacement: "",
  originPath: "",
  originIntent: "",
};

const SAFE_PLACEMENT = /^[a-z0-9_-]{1,40}$/;
const SAFE_CTA_PATH = /^\/[^\s?#@]{0,79}$/;
const LOCALE_PATH = /^\/(?:en|zh-hant|zh-hans)(?:\/|$)/;
const SAFE_UTM_VALUE = /^[a-z0-9][a-z0-9_-]{0,39}$/;

export function safeCta(value: unknown): CtaName | "" {
  return value === "book" || value === "contact" || value === "scan" ? value : "";
}

export function ctaMatchesFunnel(cta: CtaName | "", funnel: LeadFunnel): boolean {
  if (funnel === "scan") return cta === "scan";
  return cta === "book" || cta === "contact";
}

export function safePlacement(value: unknown): string {
  return typeof value === "string" && SAFE_PLACEMENT.test(value) ? value : "";
}

export function safeCtaPath(value: unknown): string {
  return typeof value === "string" && SAFE_CTA_PATH.test(value) ? value : "";
}

export function safeIntentId(value: unknown): string {
  if (typeof value !== "string") return "";
  return canonicalIntent(value) ?? (value === "other" ? "other" : "");
}

/** A locale-prefixed site pathname only: no query, hash, userinfo or control characters. */
export function safeLandingPath(value: unknown): string {
  if (typeof value !== "string" || value.length > 100 || !LOCALE_PATH.test(value)) return "";
  if (/[?#@\s\u0000-\u001f\u007f]/.test(value)) return "";
  try {
    const decoded = decodeURIComponent(value);
    if (decoded.length > 100 || /[?#@\u0000-\u001f\u007f]/.test(decoded)) return "";
  } catch {
    return "";
  }
  return value;
}

/** Allow only a bounded campaign ID, never free text or a URL. */
export function safeUtmValue(value: unknown): string {
  if (typeof value !== "string") return "";
  const normalized = value.trim().toLowerCase();
  return SAFE_UTM_VALUE.test(normalized) ? normalized : "";
}

export function parseLanding(pathname: unknown, search: unknown): LandingAttribution {
  const landingPath = safeLandingPath(pathname);
  const parameters = new URLSearchParams(typeof search === "string" ? search : "");
  const result: LandingAttribution = { ...EMPTY_LANDING, landingPath };
  for (const [parameter, field] of UTM_FIELDS) {
    result[field] = safeUtmValue(parameters.get(parameter));
  }
  return result;
}

function landingFromFields(input: Record<string, unknown>): LandingAttribution {
  return {
    landingPath: safeLandingPath(input.landing_path),
    utmSource: safeUtmValue(input.utm_source),
    utmMedium: safeUtmValue(input.utm_medium),
    utmCampaign: safeUtmValue(input.utm_campaign),
    utmContent: safeUtmValue(input.utm_content),
    utmTerm: safeUtmValue(input.utm_term),
  };
}

export function parseLeadAttribution(input: Record<string, unknown> | null | undefined, funnel: LeadFunnel): LeadAttribution {
  const source = input ?? {};
  const cta = safeCta(source.origin_cta);
  const originCta = cta && ctaMatchesFunnel(cta, funnel) ? cta : "";
  return {
    originCta,
    originPlacement: originCta ? safePlacement(source.origin_placement) : "",
    originPath: originCta ? safeCtaPath(source.origin_path) : "",
    originIntent: originCta ? safeIntentId(source.origin_intent) : "",
    ...landingFromFields(source),
  };
}
