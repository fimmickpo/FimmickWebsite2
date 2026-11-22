/**
 * Typed content for the v5.2 product detail pages (R9). content/v52/pages/products.json is the source of truth: the catalog
 * bodies were retired, so copy changes are made there. Each page is a content tree (lib/v52/pages/tree.ts);
 * tests/unit/r9-vocabulary.test.ts keeps it inside its closed vocabulary (lib/v52/pages/vocabulary.mjs)
 * and tests/unit/r9-golden.test.ts fingerprints the published output.
 * FAQ blocks are data (the source of the FAQPage JSON-LD).
 */
import data from "@/content/v52/pages/products.json";
import type { Locale } from "@/lib/i18n";
import { treeFaqItems, type TreeNode } from "@/lib/v52/pages/tree";

export type ProductNode = TreeNode;

const products = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

/** The migrated content for a catalog id such as "products/geo", or null when it is not migrated. */
export function productDetail(id: string, locale: Locale): TreeNode[] | null {
  if (!id.startsWith("products/")) return null;
  return products[id.slice("products/".length)]?.[locale] ?? null;
}

export function migratedProductSlugs(): string[] {
  return Object.keys(products);
}

/** Every visible FAQ item on the page, in order (the source of its FAQPage JSON-LD). */
export const productFaqItems = treeFaqItems;
