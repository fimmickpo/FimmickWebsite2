/**
 * Typed content for the v5.2 legal pages (R9): privacy, terms, cookies and data-deletion in en and
 * zh-Hant, plus the zh-Hans data-deletion override. The data is content/v52/pages/legal.json, extracted
 * from the approved catalog by scripts/v52/extract-legal.mjs (and kept in step with it by `--check` in
 * the unit tests until the catalog entries are retired). Each page is a content tree (lib/v52/pages/tree.ts).
 * The zh-Hans privacy, terms and cookies pages come from content/legal.ts and are not part of this family.
 */
import data from "@/content/v52/pages/legal.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const legal = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

/** The migrated content for a catalog id such as "privacy", or null when it is not migrated. */
export function legalDetail(id: string, locale: Locale): TreeNode[] | null {
  return Object.hasOwn(legal, id) ? (legal[id][locale] ?? null) : null;
}

export function migratedLegalIds(): string[] {
  return Object.keys(legal);
}
