/**
 * Typed content for the v5.2 solution detail pages (R9). content/v52/pages/solutions.json is the source of truth: the catalog
 * bodies were retired, so copy changes are made there. Each page is a content tree (lib/v52/pages/tree.ts);
 * tests/unit/r9-vocabulary.test.ts keeps it inside its closed vocabulary (lib/v52/pages/vocabulary.mjs)
 * and tests/unit/r9-golden.test.ts fingerprints the published output.
 */
import data from "@/content/v52/pages/solutions.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const solutions = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

/** The migrated content for a catalog id such as "solutions/property", or null when it is not migrated. */
export function solutionDetail(id: string, locale: Locale): TreeNode[] | null {
  if (!id.startsWith("solutions/")) return null;
  return solutions[id.slice("solutions/".length)]?.[locale] ?? null;
}

/**
 * True for a solution detail page with its own copy in this locale: it renders in the solution landing
 * layout (components/v52/pages/SolutionLanding.tsx), on the legacy component classes.
 */
export function isSolutionLanding(id: string | null, locale: Locale): boolean {
  return Boolean(id && solutionDetail(id, locale));
}

export function migratedSolutionSlugs(): string[] {
  return Object.keys(solutions);
}
