import type { Locale } from "@/lib/i18n";
import type { ProductNode } from "@/lib/v52/pages/products";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ProductDemo } from "@/components/v52/demos/ProductDemo";
import { ProductFilm } from "@/components/v52/demos/ProductFilm";
import { ProductScreens } from "@/components/v52/screens/ProductScreens";
import { ProductVideo } from "@/components/v52/demos/ProductVideo";
import { hasProductScreens } from "@/lib/v52/demos/screens";
import { isProduction } from "@/lib/env";

/**
 * A v5.2 product detail page as a component (R9). The pages are near-bespoke, so the content is a
 * content tree (lib/v52/pages/tree.ts), rendered with the same elements and class names the catalog's
 * locked HTML used. FAQ blocks are data; booking links go to the on-site form directly. The "product-demo"
 * slot is the sample walkthrough (components/v52/demos), keyed by the product slug; "product-film" (only on
 * aip) is the FIMMICK AI Platform explainer film.
 *
 * The delivered 60-second product videos (content/product-videos.ts) follow the demo on GEO and AI CRM,
 * and sit in the AI Content Studio section of aip ("product-video-studio"), in every build.
 *
 * Review builds only (draft, for approval): products with allow-listed captured screens show them in
 * place of the drawn walkthrough (lib/v52/demos/screens.ts). Production is unchanged until approved.
 */
export function ProductDetail({ slug, content, locale }: { slug: string; content: ProductNode[]; locale: Locale }) {
  return <ContentTree content={content} locale={locale} slots={{
        "product-demo": (
          <>
            {!isProduction() && hasProductScreens(slug) ? <ProductScreens id={slug} locale={locale} /> : <ProductDemo id={slug} locale={locale} />}
            <ProductVideo id={slug} locale={locale} />
          </>
        ),
        "product-film": <ProductFilm locale={locale} />,
        "product-video-studio": <ProductVideo id="content-studio" locale={locale} />,
      }} />;
}
