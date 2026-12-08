import { CASE_PHOTOS, type CasePhoto, type CaseSlug } from "@/content/case-photos";
import { ScreenFeature } from "@/components/v52/screens/ScreenFeature";
import { toHans } from "@/lib/hans";
import type { Locale } from "@/lib/i18n";
import { CASE_PRODUCTS } from "@/lib/v52/case-products";
import { PRODUCT_SCREENS, type ProductScreen } from "@/lib/v52/demos/screens";

export type CaseVisualPick = { kind: "photo"; photo: CasePhoto } | { kind: "screen"; screen: ProductScreen };

/** The first approved screen of a product that shows no number: case pages publish no figures. */
function firstFigureFreeScreen(productKey: string): ProductScreen | undefined {
  for (const group of PRODUCT_SCREENS[productKey] ?? []) {
    const screen = group.screens.find((s) => !s.showsFigure);
    if (screen) return screen;
  }
  return undefined;
}

/** The first owner photo for the case, else the first named product's approved screen that shows no figure, else nothing. */
export function pickCaseVisual(slug: CaseSlug, photos: CasePhoto[] = CASE_PHOTOS): CaseVisualPick | null {
  const photo = photos.find((p) => p.case === slug);
  if (photo) return { kind: "photo", photo };
  for (const key of CASE_PRODUCTS[slug] ?? []) {
    const screen = firstFigureFreeScreen(key);
    if (screen) return { kind: "screen", screen };
  }
  return null;
}

/**
 * The case page's visual. It closes the "Products / capabilities used" section (see CaseDetail), well below the fold on a phone, and loads lazily:
 * placed right under the title (or after the first section, still on screen) it was the LCP and, sharing a 1.6 Mbps link with the script and the
 * Traditional Chinese font files, painted at 3.7 s on zh-Hant (budget 2.5 s). The text now paints first.
 */
export function CaseVisual({ slug, locale, photos }: { slug: CaseSlug; locale: Locale; photos?: CasePhoto[] }) {
  const pick = pickCaseVisual(slug, photos);
  if (!pick) return null;
  if (pick.kind === "screen") return <ScreenFeature screen={pick.screen} locale={locale} />;
  const { photo } = pick;
  const alt = locale === "en" ? photo.alt.en : locale === "zh-hans" ? toHans(photo.alt["zh-hant"]) : photo.alt["zh-hant"];
  return (
    <figure className="vl-case-photo">
      {/* eslint-disable-next-line @next/next/no-img-element -- an owner-supplied file served as is */}
      <img src={photo.src} width={photo.width} height={photo.height} alt={alt} decoding="async" loading="lazy" />
    </figure>
  );
}
