import type { Locale } from "@/lib/i18n";
import type { ProductNode } from "@/lib/v52/pages/products";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ProductDemo } from "@/components/v52/demos/ProductDemo";
import { ProductFilm } from "@/components/v52/demos/ProductFilm";

/**
 * A v5.2 product detail page as a component (R9). The pages are near-bespoke, so the content is a
 * content tree (lib/v52/pages/tree.ts), rendered with the same elements and class names the catalog's
 * locked HTML used. FAQ blocks are data; booking links go to the on-site form directly. The "product-demo"
 * slot is the sample walkthrough (components/v52/demos), keyed by the product slug; "product-film" (only on
 * aip) is the FIMMICK AI Platform explainer film.
 */
export function ProductDetail({ slug, content, locale }: { slug: string; content: ProductNode[]; locale: Locale }) {
  return <ContentTree content={content} locale={locale} slots={{ "product-demo": <ProductDemo id={slug} locale={locale} />, "product-film": <ProductFilm locale={locale} /> }} />;
}
