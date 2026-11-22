/**
 * Typed content for the v5.2 hub pages (R9): products, services, cases, solutions, about, partners,
 * seminars and ai-transformation. The data is content/v52/pages/hubs.json, extracted from the approved
 * catalog (after the public render pass) by scripts/v52/extract-hubs.mjs, and kept in step with it by
 * `--check` in the unit tests until the catalog entries are retired. Each page is a content tree
 * (lib/v52/pages/tree.ts). The scan and contact hubs are not part of this family yet.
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
