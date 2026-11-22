/**
 * The script policy (R10), dependency-free so next.config.ts, the build step that writes each page's CSP
 * (scripts/v52/csp-meta.mjs) and tests share one definition.
 *
 * Pages are prerendered, so a per-request nonce is not possible without dynamic rendering. Instead each
 * page carries <meta http-equiv="Content-Security-Policy"> with the SHA-256 hashes of its own inline
 * scripts: no 'unsafe-inline'. 'self' covers the Next chunks; blob: the locked hero script (ChromeBehavior
 * loads public/hero-c2.js through a blob: URL); the Google hosts, Tag Manager and Analytics.
 */
export const GOOGLE_HOSTS = ["https://www.googletagmanager.com", "https://*.google-analytics.com", "https://*.analytics.google.com"];

/** script-src for a page, from the hashes of its inline scripts (sha256 base64 strings). */
export function scriptSrc(hashes) {
  return ["script-src", "'self'", ...[...new Set(hashes)].sort().map((h) => `'sha256-${h}'`), "blob:", ...GOOGLE_HOSTS].join(" ");
}
