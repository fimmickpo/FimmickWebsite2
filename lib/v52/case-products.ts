import type { CaseSlug } from "@/content/case-photos";

/** The products each case names under "Products / capabilities used" (checked by tests/unit/case-visuals.test.ts). */
export const CASE_PRODUCTS: Partial<Record<CaseSlug, string[]>> = { "b2b-exporter": ["geo"], property: ["ai-ops"] };
