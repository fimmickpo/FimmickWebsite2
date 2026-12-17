import { defaultAnalyticsStorage } from "@/lib/analytics/consent.mjs";
import {
  ctaMatchesFunnel,
  EMPTY_LEAD_ATTRIBUTION,
  parseLanding,
  safeCta,
  safeCtaPath,
  safeIntentId,
  safeLandingPath,
  safePlacement,
  safeUtmValue,
  type CtaName,
  type LandingAttribution,
  type LeadAttribution,
} from "@/lib/lead-attribution";

export type { CtaName } from "@/lib/lead-attribution";

export type CtaContext = {
  cta: CtaName;
  placement: string;
  path: string;
  intent: string;
};

const STORAGE_KEY = "fm_cta";
const LANDING_KEY = "fm_landing";
const LEAD_ORIGIN_KEY = "fm_lead_origin";
export const CTA_TTL_MS = 30 * 60 * 1000;
const SAFE_ID = /^[a-z0-9-]{1,40}$/;

export function safeEventId(value: unknown): string | undefined {
  return typeof value === "string" && SAFE_ID.test(value) ? value : undefined;
}

/** Accept only one of the form's published option IDs. */
export function safeChoice<T extends string>(value: unknown, allowed: readonly T[]): T | "" {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : "";
}

function parseCtaObject(value: unknown): CtaContext | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<CtaContext>;
  const cta = safeCta(candidate.cta);
  const placement = safePlacement(candidate.placement);
  const path = safeCtaPath(candidate.path);
  const intent = safeIntentId(candidate.intent);
  if (!cta || !placement || !path || !intent) return null;
  return { cta, placement, path, intent };
}

export function parseCtaContext(raw: string | null): CtaContext | null {
  if (!raw) return null;
  try {
    return parseCtaObject(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Keep CTA origin on the host's form family only; a scan click does not attribute a booking form. */
export function ctaMatchesForm(context: CtaContext, form: string): boolean {
  if (form === "scan") return ctaMatchesFunnel(context.cta, "scan");
  if (form === "call") return ctaMatchesFunnel(context.cta, "call");
  return false;
}

function consentAllowsStorage(): boolean {
  if (typeof document === "undefined") return false;
  try {
    return defaultAnalyticsStorage(document.cookie) === "granted";
  } catch {
    return false;
  }
}

function analyticsStorageAllowed(): boolean {
  if (typeof window === "undefined" || !consentAllowsStorage()) return false;
  try {
    const w = window as unknown as { dataLayer?: unknown };
    return Array.isArray(w.dataLayer);
  } catch {
    return false;
  }
}

export function rememberCta(context: CtaContext, now = Date.now()): void {
  if (!analyticsStorageAllowed()) {
    forgetCta();
    return;
  }
  const safe = parseCtaObject(context);
  if (!safe) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...safe, savedAt: now }));
  } catch {}
}

export function readCta(now = Date.now()): CtaContext | null {
  if (!analyticsStorageAllowed()) {
    forgetCta();
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as { savedAt?: unknown } | null;
    const savedAt = stored && typeof stored === "object" ? stored.savedAt : undefined;
    if (typeof savedAt !== "number" || !Number.isFinite(savedAt) || savedAt > now + 60_000 || now - savedAt > CTA_TTL_MS) {
      forgetCta();
      return null;
    }
    const context = parseCtaObject(stored);
    if (!context) {
      forgetCta();
      return null;
    }
    return context;
  } catch {
    forgetCta();
    return null;
  }
}

export function forgetCta(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

function hasLandingValue(landing: LandingAttribution): boolean {
  return Boolean(
    landing.landingPath || landing.utmSource || landing.utmMedium || landing.utmCampaign || landing.utmContent || landing.utmTerm,
  );
}

function parseLandingObject(value: unknown): LandingAttribution | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<Record<keyof LandingAttribution, unknown>>;
  const landing: LandingAttribution = {
    landingPath: safeLandingPath(candidate.landingPath),
    utmSource: safeUtmValue(candidate.utmSource),
    utmMedium: safeUtmValue(candidate.utmMedium),
    utmCampaign: safeUtmValue(candidate.utmCampaign),
    utmContent: safeUtmValue(candidate.utmContent),
    utmTerm: safeUtmValue(candidate.utmTerm),
  };
  return hasLandingValue(landing) ? landing : null;
}

/** First valid landing page and allowlisted UTM IDs in this tab, when storage consent allows. */
export function rememberLanding(pathname: string, search = ""): void {
  if (typeof window === "undefined" || !consentAllowsStorage()) {
    forgetLanding();
    return;
  }
  try {
    if (readLanding()) return;
    const landing = parseLanding(pathname, search);
    if (hasLandingValue(landing)) window.sessionStorage.setItem(LANDING_KEY, JSON.stringify(landing));
  } catch {}
}

export function readLanding(): LandingAttribution | null {
  if (!consentAllowsStorage()) {
    forgetLanding();
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(LANDING_KEY);
    if (!raw) return null;
    const landing = parseLandingObject(JSON.parse(raw));
    if (!landing) {
      forgetLanding();
      return null;
    }
    return landing;
  } catch {
    forgetLanding();
    return null;
  }
}

export function forgetLanding(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(LANDING_KEY);
  } catch {}
}

/** CRM origin CTA: separate from the analytics-only fm_cta so leads can be attributed without GTM. */
export function rememberLeadOrigin(context: CtaContext, now = Date.now()): void {
  if (typeof window === "undefined" || !consentAllowsStorage()) {
    forgetLeadOrigin();
    return;
  }
  const safe = parseCtaObject(context);
  if (!safe) return;
  try {
    window.sessionStorage.setItem(LEAD_ORIGIN_KEY, JSON.stringify({ ...safe, savedAt: now }));
  } catch {}
}

export function readLeadOrigin(now = Date.now()): CtaContext | null {
  if (!consentAllowsStorage()) {
    forgetLeadOrigin();
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(LEAD_ORIGIN_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as { savedAt?: unknown } | null;
    const savedAt = stored && typeof stored === "object" ? stored.savedAt : undefined;
    if (typeof savedAt !== "number" || !Number.isFinite(savedAt) || savedAt > now + 60_000 || now - savedAt > CTA_TTL_MS) {
      forgetLeadOrigin();
      return null;
    }
    const context = parseCtaObject(stored);
    if (!context) {
      forgetLeadOrigin();
      return null;
    }
    return context;
  } catch {
    forgetLeadOrigin();
    return null;
  }
}

export function forgetLeadOrigin(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(LEAD_ORIGIN_KEY);
  } catch {}
}

export function forgetLeadAttribution(): void {
  forgetLanding();
  forgetLeadOrigin();
}

/** Snake-case fields appended to the lead form body; the API validates them again. */
export function leadAttribution(form: string): { payload: LeadAttribution; fields: Record<string, string> } {
  const stored = readLeadOrigin();
  const origin = stored && ctaMatchesForm(stored, form) ? stored : null;
  const landing = readLanding();
  const payload: LeadAttribution = {
    ...EMPTY_LEAD_ATTRIBUTION,
    originCta: origin?.cta ?? "",
    originPlacement: origin?.placement ?? "",
    originPath: origin?.path ?? "",
    originIntent: origin?.intent ?? "",
    ...(landing ?? {}),
  };
  return {
    payload,
    fields: {
      origin_cta: payload.originCta,
      origin_placement: payload.originPlacement,
      origin_path: payload.originPath,
      origin_intent: payload.originIntent,
      landing_path: payload.landingPath,
      utm_source: payload.utmSource,
      utm_medium: payload.utmMedium,
      utm_campaign: payload.utmCampaign,
      utm_content: payload.utmContent,
      utm_term: payload.utmTerm,
    },
  };
}
