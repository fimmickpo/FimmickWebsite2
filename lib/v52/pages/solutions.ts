/**
 * Typed content for the v5.2 solution detail pages (R9). The data is content/v52/pages/solutions.json,
 * extracted from the approved catalog by scripts/v52/extract-solutions.mjs (and kept in step with it by
 * `--check` in the unit tests until the catalog entries are retired). Each page is a content tree
 * (lib/v52/pages/tree.ts).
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

export function migratedSolutionSlugs(): string[] {
  return Object.keys(solutions);
}
