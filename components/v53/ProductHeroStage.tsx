import type { Locale } from "@/lib/i18n";
import { productBySlug, productMarkup } from "@/lib/v53/product-catalog";
import { ProductGraphic } from "./ProductGraphic";

const SCENE_LABEL: Record<Locale, string> = {
  en: "Product preview",
  "zh-hant": "產品預覽",
  "zh-hans": "产品预览",
};

/** Unified v5.3 hero: an animated scene where one exists, otherwise the product graphic. */
export function ProductHeroStage({ slug, locale }: { slug: string; locale: Locale }) {
  const product = productBySlug(slug);
  if (!product) return null;
  const rail = (
    <ol className="v53-hero-rail" aria-hidden="true">
      <li>01 · PREPARE</li>
      <li>02 · GATE</li>
      <li>03 · DECIDE</li>
    </ol>
  );
  if (product.scene) {
    const html = productMarkup(locale).scenes[product.scene];
    return (
      <div className="v53-hero-scene" data-scene={product.scene} role="img" aria-label={SCENE_LABEL[locale]}>
        <div className="hfs-mv is-active" dangerouslySetInnerHTML={{ __html: html }} />
        {rail}
      </div>
    );
  }
  return (
    <div className="v53-hero-scene v53-hero-graphic" role="img" aria-label={SCENE_LABEL[locale]}>
      <ProductGraphic slug={slug} locale={locale} stage />
      {rail}
    </div>
  );
}
