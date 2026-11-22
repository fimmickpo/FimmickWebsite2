/**
 * Typed content for the v5.2 hubs with forms, scan and contact (R9). content/v52/pages/forms.json is the source of truth: the catalog
 * bodies were retired, so copy changes are made there. Each page is a content tree (lib/v52/pages/tree.ts);
 * tests/unit/r9-vocabulary.test.ts keeps it inside its closed vocabulary (lib/v52/pages/vocabulary.mjs)
 * and tests/unit/r9-golden.test.ts fingerprints the published output.
 * Each has one slot where its form component renders: `scan-form` (components/v52/forms/ScanLeadForm.tsx)
 * or `booking-form` (components/v52/forms/BookingForm.tsx).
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
