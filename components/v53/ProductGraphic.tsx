import type { Locale } from "@/lib/i18n";
import { productBySlug, productMarkup } from "@/lib/v53/product-catalog";

/** Approved v5.3 product graphic, reused from the homepage cards. */
export function ProductGraphic({ slug, locale, stage = false }: { slug: string; locale: Locale; stage?: boolean }) {
  const product = productBySlug(slug);
  if (!product) return null;
  const card = productMarkup(locale).cards[product.graphic];
  return (
    <div className={stage ? "pg v53-stage-gfx" : "pg"} aria-hidden="true">
      <div className="vp">
        <div className="gfx" dangerouslySetInnerHTML={{ __html: card.gfx }} />
      </div>
    </div>
  );
}
