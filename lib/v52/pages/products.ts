/**
 * Typed content for the v5.2 product detail pages (R9). The data is content/v52/pages/products.json,
 * extracted from the approved catalog by scripts/v52/extract-products.mjs (and kept in step with it by
 * `--check` in the unit tests until the catalog entries are retired).
 *
 * The product pages are near-bespoke (17 layouts across 18 page/locale pairs), so each is a tree of
 * content nodes from a closed vocabulary (the extractor's ALLOWED list) rather than one fixed schema.
 * FAQ blocks and booking links are typed data.
 */
import data from "@/content/v52/pages/products.json";
import type { Locale } from "@/lib/i18n";

export type ProductElement = "section" | "div" | "article" | "h1" | "h2" | "p" | "span" | "ul" | "ol" | "li" | "a" | "b" | "strong" | "em";

export type ProductFaq = { faq: { q: string; a: string }[] };

export type ProductElementNode = {
  el: ProductElement;
  cls?: string;
  id?: string;
  role?: string;
  label?: string;
  /** On-site path or mailto (links only). */
  href?: string;
  /** The booking form, /<locale>/contact#book (links only). */
  book?: true;
  c?: ProductNode[];
};

export type ProductNode = string | ProductFaq | ProductElementNode;

const products = data as unknown as Record<string, Partial<Record<Locale, ProductNode[]>>>;

/** The migrated content for a catalog id such as "products/geo", or null when it is not migrated. */
export function productDetail(id: string, locale: Locale): ProductNode[] | null {
  if (!id.startsWith("products/")) return null;
  return products[id.slice("products/".length)]?.[locale] ?? null;
}

export function migratedProductSlugs(): string[] {
  return Object.keys(products);
}

export const isFaq = (node: ProductNode): node is ProductFaq => typeof node === "object" && "faq" in node;

/** Every visible FAQ item on the page, in order (the source of its FAQPage JSON-LD). */
export function productFaqItems(nodes: ProductNode[]): { question: string; answer: string }[] {
  const out: { question: string; answer: string }[] = [];
  const walk = (list: ProductNode[]) => {
    for (const node of list) {
      if (typeof node === "string") continue;
      if (isFaq(node)) for (const { q, a } of node.faq) out.push({ question: q.replace(/\s+/g, " ").trim(), answer: a.replace(/\s+/g, " ").trim() });
      else if (node.c) walk(node.c);
    }
  };
  walk(nodes);
  return out.filter(({ question, answer }) => question && answer);
}
