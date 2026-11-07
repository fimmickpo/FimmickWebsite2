import { stripLocale, type Locale } from "@/lib/i18n";

/** Public slugs whose English and Traditional pages render the v5.2 document. */
export const v52ProductIds: Record<string, string> = {
  geo: "products/geo",
  "website-cms": "products/website-cms",
  "social-listening": "products/social-listening",
  aip: "products/aip",
  "customer-ops": "products/customer-ops",
  "property-tools": "products/property-tools",
  creativemax: "products/aip",
};

export const v52SolutionIds: Record<string, string> = {
  property: "solutions/property",
  management: "solutions/management",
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
  "ai-training": "services/ai-training",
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
  "/products/website-cms",
  "/products/social-listening",
  "/products/aip",
  "/products/customer-ops",
  "/products/property-tools",
  "/products/creativemax",
  "/solutions/property",
  "/solutions/management",
]);

/** zh-hans pages that keep the pre-v5.2 approved text (no Tess file for that page). */
export function preservedHansPath(rest: string): boolean {
  if (rest === "/contact" || rest === "/privacy" || rest === "/terms" || rest === "/cookies") return true;
  if (rest === "/products/creativemax" || rest === "/products/whatsapp-aigc") return true;
  if (rest.startsWith("/services/")) return true;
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
