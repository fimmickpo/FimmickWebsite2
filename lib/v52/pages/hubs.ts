/**
 * Typed content for the v5.2 hub pages: products, services, cases, solutions, about, partners,
 * seminars and ai-transformation (R9). content/v52/pages/hubs.json is the source of truth: the catalog
 * bodies were retired, so copy changes are made there. Each page is a content tree (lib/v52/pages/tree.ts);
 * tests/unit/r9-vocabulary.test.ts keeps it inside its closed vocabulary (lib/v52/pages/vocabulary.mjs)
 * and tests/unit/r9-golden.test.ts fingerprints the published output.
 */
import data from "@/content/v52/pages/hubs.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const hubs = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

/** The migrated content for a hub id such as "products", or null when it is not migrated. */
export function hubDetail(id: string, locale: Locale): TreeNode[] | null {
  return Object.hasOwn(hubs, id) ? (hubs[id][locale] ?? null) : null;
}

export function migratedHubIds(): string[] {
  return Object.keys(hubs);
}
