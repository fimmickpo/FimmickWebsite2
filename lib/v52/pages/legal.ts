/**
 * Typed content for the v5.2 legal pages: privacy, terms, cookies and data-deletion in en and
 * zh-Hant, plus the zh-Hans data-deletion override (R9). content/v52/pages/legal.json is the source of truth: the catalog
 * bodies were retired, so copy changes are made there. Each page is a content tree (lib/v52/pages/tree.ts);
 * tests/unit/r9-vocabulary.test.ts keeps it inside its closed vocabulary (lib/v52/pages/vocabulary.mjs)
 * and tests/unit/r9-golden.test.ts fingerprints the published output.
 * The zh-Hans privacy, terms and cookies pages come from content/legal.ts.
 */
import data from "@/content/v52/pages/legal.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const legal = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

/**
 * Policies whose own text in a locale is an older draft and must not be published. The zh-Hant privacy and
 * data-deletion bodies still call a dozen points "待確認" (retention, storage location, deletion timing,
 * what a request must include) that the current English policy states. Those routes render the English
 * policy, as zh-Hans already does; the article carries lang="en". Remove an entry here once a reviewed
 * translation of the current English policy replaces the locale's body in content/v52/pages/legal.json.
 */
export const SUPERSEDED_LEGAL: Partial<Record<Locale, readonly string[]>> = { "zh-hant": ["privacy", "data-deletion"] };

/** The migrated content for a catalog id such as "privacy", or null when it is not migrated. */
export function legalDetail(id: string, locale: Locale): TreeNode[] | null {
  if (!Object.hasOwn(legal, id)) return null;
  if (SUPERSEDED_LEGAL[locale]?.includes(id)) return legal[id].en ?? null;
  return legal[id][locale] ?? null;
}

export function migratedLegalIds(): string[] {
  return Object.keys(legal);
}
