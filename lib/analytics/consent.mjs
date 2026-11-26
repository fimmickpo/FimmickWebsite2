/**
 * Analytics consent by region (decided 23 Nov 2026: banner for EU/EEA, UK and mainland China only).
 *
 * The proxy (proxy.ts) reads Vercel's visitor-country header and sets REGION_COOKIE to "1" where consent
 * is required and "0" elsewhere. The static consent snippet (lib/analytics/gtm-snippets.mjs) reads it:
 * analytics_storage is denied by default where consent is required, until the visitor allows it, and
 * granted elsewhere, as before. Advertising signals stay denied everywhere. The visitor's choice is
 * stored in CHOICE_COOKIE for a year and overrides the default in both directions.
 */

/** EU member states, the other EEA states, the United Kingdom and mainland China (ISO 3166-1 alpha-2). */
export const CONSENT_REQUIRED_COUNTRIES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU",
  "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "IS", "LI", "NO",
  "GB",
  "CN",
];

export const REGION_COOKIE = "fm_cr";
export const CHOICE_COOKIE = "fm_consent";
/** One year, in seconds. */
/** Link to this hash (the footer's "Cookie settings", the cookie policy) to reopen the banner. */
export const CONSENT_SETTINGS_HASH = "#cookie-settings";

export const CHOICE_MAX_AGE = 31536000;

/** Whether a visitor from this country must opt in to analytics. Unknown country: no (as before). */
export function consentRequired(country) {
  return typeof country === "string" && CONSENT_REQUIRED_COUNTRIES.includes(country.trim().toUpperCase());
}

function cookie(cookies, name) {
  const match = String(cookies ?? "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/** The visitor's stored choice, or null when they have not chosen. */
export function storedChoice(cookies) {
  const value = cookie(cookies, CHOICE_COOKIE);
  return value === "granted" || value === "denied" ? value : null;
}

/** analytics_storage for the consent default: the stored choice, else denied where consent is required. */
export function defaultAnalyticsStorage(cookies) {
  return storedChoice(cookies) ?? (cookie(cookies, REGION_COOKIE) === "1" ? "denied" : "granted");
}

/** Whether to show the banner: consent is required here and the visitor has not chosen yet. */
export function bannerNeeded(cookies) {
  return cookie(cookies, REGION_COOKIE) === "1" && storedChoice(cookies) === null;
}

/** The Set-Cookie value (document.cookie form) that stores a choice for a year. */
export function choiceCookie(choice, { secure = true } = {}) {
  if (choice !== "granted" && choice !== "denied") throw new Error(`consent: unknown choice ${choice}`);
  return `${CHOICE_COOKIE}=${choice}; Max-Age=${CHOICE_MAX_AGE}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}
