import { defaultAnalyticsStorage } from "@/lib/analytics/consent.mjs";
import { canonicalIntent } from "@/lib/intent-parse";

export type CtaName = "book" | "contact" | "scan";

export type CtaContext = {
  cta: CtaName;
  placement: string;
  path: string;
  intent: string;
};

const STORAGE_KEY = "fm_cta";
export const CTA_TTL_MS = 30 * 60 * 1000;
const SAFE_ID = /^[a-z0-9-]{1,40}$/;
const SAFE_PLACEMENT = /^[a-z0-9_-]{1,40}$/;
const SAFE_PATH = /^\/[^\s?#@]{0,79}$/;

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
  if (candidate.cta !== "book" && candidate.cta !== "contact" && candidate.cta !== "scan") return null;
  if (typeof candidate.placement !== "string" || !SAFE_PLACEMENT.test(candidate.placement)) return null;
  if (typeof candidate.path !== "string" || !SAFE_PATH.test(candidate.path)) return null;
  if (typeof candidate.intent !== "string") return null;
  const intent = canonicalIntent(candidate.intent) ?? (candidate.intent === "other" ? "other" : null);
  if (!intent) return null;
  return { cta: candidate.cta, placement: candidate.placement, path: candidate.path, intent };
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
  if (form === "scan") return context.cta === "scan";
  if (form === "call") return context.cta === "book" || context.cta === "contact";
  return false;
}

function analyticsStorageAllowed(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const w = window as unknown as { dataLayer?: unknown };
    return Array.isArray(w.dataLayer) && defaultAnalyticsStorage(document.cookie) === "granted";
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
