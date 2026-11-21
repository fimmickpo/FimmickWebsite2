/**
 * Typed content for the v5.2 product detail pages (R9). The data is content/v52/pages/products.json,
 * extracted from the approved catalog by scripts/v52/extract-products.mjs (and kept in step with it by
 * `--check` in the unit tests until the catalog entries are retired). The product pages are near-bespoke
 * (17 layouts across 18 page/locale pairs), so each is a content tree (lib/v52/pages/tree.ts).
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
