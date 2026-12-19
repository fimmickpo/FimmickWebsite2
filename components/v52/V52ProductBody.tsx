import type { Locale } from "@/lib/i18n";
import { cvHeightStyle } from "@/lib/v52/cv-heights";
import { productDetail } from "@/lib/v52/pages/products";
import { ProductDetail } from "@/components/v52/pages/ProductDetail";
import { v52ContentLocale } from "@/components/v52/V52PageBody";

export function V52ProductBody({ id, locale }: { id: string; locale: Locale }) {
  const from = v52ContentLocale(id, locale);
  const product = productDetail(id, from);
  if (!product) throw new Error(`v5.2 product ${id} has no typed content`);
  const slug = id.slice("products/".length);
  return <div className="v52-product v53-products" style={cvHeightStyle(slug, from)}><ProductDetail slug={slug} content={product} locale={locale} /></div>;
}
