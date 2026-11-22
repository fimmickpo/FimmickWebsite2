/**
 * Typed content for the v5.2 hubs with forms (R9): scan and contact. The data is
 * content/v52/pages/forms.json, extracted from the approved catalog (after the public render pass) by
 * scripts/v52/extract-forms.mjs, kept in step with it by `--check` in the unit tests until the catalog
 * entries are retired. Each page is a content tree (lib/v52/pages/tree.ts) with one slot where its form
 * component renders: `scan-form` (components/v52/forms/ScanLeadForm.tsx) or `booking-form`
 * (components/v52/forms/BookingForm.tsx).
 */
import data from "@/content/v52/pages/forms.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const forms = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

export function formPageDetail(id: string, locale: Locale): TreeNode[] | null {
  return Object.hasOwn(forms, id) ? (forms[id][locale] ?? null) : null;
}

export function migratedFormPageIds(): string[] {
  return Object.keys(forms);
}
