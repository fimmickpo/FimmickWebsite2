import { stripLocale, type Locale } from "@/lib/i18n";

/** Public slugs whose English and Traditional pages render the v5.2 document. */
export const v52ProductIds: Record<string, string> = {
  geo: "products/geo",
  "ai-website": "products/ai-website",
  "content-studio": "products/content-studio",
  "content-calendar": "products/content-calendar",
  "ad-copilot": "products/ad-copilot",
  "social-listening": "products/social-listening",
  "crm-ops": "products/crm-ops",
  "ai-ops": "products/ai-ops",
  aip: "products/aip",
  "ai-gtm-os": "products/ai-gtm-os",
  "ai-sme-solution": "products/ai-sme-solution",
  "ai-creator-studio": "products/ai-creator-studio",
};

export const v52SolutionIds: Record<string, string> = {
  property: "solutions/property",
  management: "solutions/management",
  "content-production": "solutions/content-production",
  "customer-engagement": "solutions/customer-engagement",
  "market-intelligence": "solutions/market-intelligence",
  "website-operations": "solutions/website-operations",
};

export const v52ServiceIds: Record<string, string> = {
  digitalmarketing: "services/digitalmarketing",
  "seo-aeo": "services/seo-aeo",
  "koc-community": "services/koc-community",
  "content-creative": "services/content-creative",
  "crm-sales": "services/crm-sales",
  "ecommerce-growth": "services/ecommerce-growth",
  "digital-experience": "services/digital-experience",
  "customer-experience": "services/customer-experience",
  "whatsapp-automation": "services/whatsapp-automation",
  "social-listening": "services/social-listening",
  "business-intelligence": "services/business-intelligence",
  "marketing-automation": "services/marketing-automation",
  "workflow-automation": "services/workflow-automation",
  "data-hub": "services/data-hub",
};

const EXACT = new Set([
  "/",
  "/products",
  "/solutions",
  "/services",
  "/cases",
  "/about",
  "/contact",
  "/partners",
  "/seminars",
  "/scan",
  "/privacy",
  "/terms",
  "/cookies",
  "/data-deletion",
  "/ai-transformation",
  "/products/geo",
  "/products/ai-website",
  "/products/content-studio",
  "/products/content-calendar",
  "/products/ad-copilot",
  "/products/social-listening",
  "/products/crm-ops",
  "/products/ai-ops",
  "/products/aip",
  "/products/ai-gtm-os",
  "/products/ai-sme-solution",
  "/products/ai-creator-studio",
  "/solutions/property",
  "/solutions/management",
  "/solutions/content-production",
  "/solutions/customer-engagement",
  "/solutions/market-intelligence",
  "/solutions/website-operations",
]);

// Only these Wave A service documents have Simplified Chinese catalog entries.
// Other service slugs remain legacy to avoid falling back to English.
export const waveAHansServiceSlugs = new Set([
  "business-intelligence", "content-creative", "customer-experience", "data-hub",
  "digital-experience", "ecommerce-growth", "koc-community", "social-listening",
  "whatsapp-automation", "workflow-automation",
]);

/** zh-hans pages that keep the pre-v5.2 approved text (no Tess file for that page). */
export function preservedHansPath(rest: string): boolean {
  // /contact is not listed: its page renders the v5.2 screen in all three locales. Nor is /privacy (4 Dec
  // 2026): zh-Hans shows the current English policy, as /zh-hans/data-deletion does, not the older
  // content/legal.ts text. /terms and /cookies still render content/legal.ts.
  if (rest === "/terms" || rest === "/cookies") return true;
  if (rest === "/products/whatsapp-aigc") return true;
  if (rest.startsWith("/services/")) return !waveAHansServiceSlugs.has(rest.slice("/services/".length));
  if (rest === "/ai-transformation" || rest.startsWith("/ai-transformation/")) return true;
  return false;
}

export function isV52Path(rest: string): boolean {
  if (EXACT.has(rest)) return true;
  if (rest.startsWith("/cases/")) return true;
  if (rest.startsWith("/services/") && v52ServiceIds[rest.slice("/services/".length)]) return true;
  return false;
}

/** v5.2 document id for a locale-neutral path, when this locale should render it. */
export function v52IdFor(locale: Locale, rest: string): string | null {
  if (locale === "zh-hans" && preservedHansPath(rest)) return null;
  if (!isV52Path(rest)) return null;
  if (rest === "/") return "home";
  return rest.slice(1);
}

export function v52Mode(pathname: string): "v52" | "legacy" {
  const { locale, rest } = stripLocale(pathname || "/en");
  if (!locale) return "legacy";
  return v52IdFor(locale, rest) ? "v52" : "legacy";
}
