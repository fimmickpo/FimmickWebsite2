import type { FunctionId } from "@/content/functions";
import type { CapabilityId } from "@/content/platform-pages";
import type { IndustryId, MemberId, ProductId, ServiceId, SolutionId, WorkstreamId } from "@/content/types";
import { contextQuery, type EnquiryContext } from "./intent";

/**
 * Public URL slug. Product ids stay as they are (enquiry context, relations); the page slug is the
 * approved one: `aiso` → `/products/geo`, `website-cms` → `/products/ai-website`,
 * `customer-ops` → `/products/crm-ops` (t979u, D13).
 */
const productSlugs: Partial<Record<ProductId, string>> = {
  aiso: "geo",
  "website-cms": "ai-website",
  "customer-ops": "crm-ops",
};
export function productSlug(id: ProductId): string {
  return productSlugs[id] ?? id;
}

/** AI Content Studio has no page of its own: it is a section of the platform page (D13). */
export const CONTENT_STUDIO_PATH = "/products/aip#creativemax";

/** Locale-neutral canonical paths for each record type. */
export const paths = {
  solution: (id: SolutionId) => `/solutions/${id}`,
  product: (id: ProductId) => (id === "creativemax" ? CONTENT_STUDIO_PATH : `/products/${productSlug(id)}`),
  service: (id: ServiceId) => (id === "ai-transformation" ? "/ai-transformation" : id === "ai-training" ? "/seminars" : `/services/${id}`),
  industry: (id: IndustryId) => `/industries/${id}`,
  workstream: (id: WorkstreamId) => `/ai-transformation/${id}`,
  member: (id: MemberId) => `/fimmick-ecosystem/${id}`,
  function: (id: FunctionId) => `/functions/${id}`,
  capability: (id: CapabilityId) => `/platform/${id}`,
  case: (slug: string) => `/case-studies/${slug}`,
  article: (slug: string) => `/knowledge-hub/${slug}`,
  event: (slug: string) => `/events/${slug}`,
  contact: (context: Partial<EnquiryContext> = {}) => `/contact${contextQuery(context)}`,
};
