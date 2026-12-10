import styles from "./Pages.module.css";
import type { Locale } from "@/lib/i18n";
import { productDetail } from "@/lib/v52/pages/products";
import { hubDetail } from "@/lib/v52/pages/hubs";
import { homeDetail } from "@/lib/v52/pages/home";
import { ProductDetail } from "@/components/v52/pages/ProductDetail";
import { THUMB_PRODUCTS, ProductThumb } from "@/components/v52/demos/ProductDemo";
import { photoSlots } from "@/components/v52/pages/SlotPhoto";
import { ProofSection } from "@/components/v52/proof/ProofSection";
import { ScreenFeature } from "@/components/v52/screens/ScreenFeature";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { HOME_JOB_LOOPS, homeSolutionScreens, homeSolutionSlugs, withHomeVisuals } from "@/lib/v52/visual-layer";
import { PRODUCT_LOOPS } from "@/content/product-loops";
import type { ProductVideoKey } from "@/content/product-videos";
import { CATALOG_LOOP_SIZES, ProductLoop } from "@/components/v52/media/ProductLoop";
import { LoopPlayer } from "@/components/v52/media/LoopPlayer";
import { V52PageBody, rendersV52Media, v52ContentLocale } from "@/components/v52/V52PageBody";
import { cvHeightStyle } from "@/lib/v52/cv-heights";

/** Every product with a loop; withHomeVisuals adds a `catalog-loop-<key>` slot only for catalogue cards among them. */
const LOOP_KEYS = Object.keys(PRODUCT_LOOPS) as ProductVideoKey[];

/** The /products hub: cards for products with captured screens show the first one as a thumbnail. */
const productPreviews = () => Object.fromEntries(THUMB_PRODUCTS.map((slug) => [`product-preview-${slug}`, <ProductThumb key={slug} id={slug} />]));

/**
 * The body of a v5.2 page that plays or shows product media: a product, home, the /products hub
 * (rendersV52Media). Only their routes import this file and pass it to V52Screen as `body`, so the players
 * and loops stay out of every other route's client code. Any other page renders its V52PageBody.
 */
export function V52MediaBody({ id, locale }: { id: string; locale: Locale }) {
  const from = v52ContentLocale(id, locale);
  if (!rendersV52Media(id, from)) return <V52PageBody id={id} locale={locale} />;
  const product = productDetail(id, from);
  if (product) {
    const slug = id.slice("products/".length);
    // Each lazily rendered section reserves this page's own measured height (lib/v52/cv-heights.ts, v52-pages.css),
    // keyed on the content locale rendered: a zh-Hans page without its own content shows English, so English heights.
    return <div className="v52-product" style={cvHeightStyle(slug, from)}><ProductDetail slug={slug} content={product} locale={locale} /></div>;
  }
  const home = homeDetail(id, from);
  if (home) {
    // The visual layer (lib/v52/visual-layer.ts): a loop per job and per catalogue card that has one,
    // diagrams and reveals. No loop takes priority: the hero poster is the LCP. LoopPlayer scans the
    // loops once at mount, so it lives in the page body, not in a layout that outlives a navigation.
    const loops = {
      ...Object.fromEntries(HOME_JOB_LOOPS.map((key, i) => [`job-visual-${i + 1}`, <ProductLoop key={key} id={key} locale={locale} />])),
      ...Object.fromEntries(LOOP_KEYS.map((key) => [`catalog-loop-${key}`, <ProductLoop key={key} id={key} locale={locale} sizes={CATALOG_LOOP_SIZES} />])),
    };
    // Each solution card shows the first screen of the first product its own solution page lists that no
    // earlier card already pictures (homeSolutionScreens): lazy, never the LCP.
    const solutionScreens = homeSolutionScreens(homeSolutionSlugs(home), locale);
    const screens = Object.fromEntries([...solutionScreens].map(([slug, screen]) => [`solution-screen-${slug}`, <ScreenFeature key={slug} screen={screen} locale={locale} className="vl-feature--card" />]));
    return (
      <div className={styles.screen}>
        <ContentTree content={withHomeVisuals(home, new Set(solutionScreens.keys()))} locale={locale} slots={{ proof: <ProofSection locale={locale} />, ...loops, ...screens }} />
        <LoopPlayer />
      </div>
    );
  }
  const hub = hubDetail(id, from);
  if (hub) return <div className="v52-products"><ContentTree content={hub} locale={locale} slots={{ ...photoSlots(locale, id), ...productPreviews() }} /></div>;
  throw new Error(`V52MediaBody: no typed content for "${id}" (${locale})`);
}
