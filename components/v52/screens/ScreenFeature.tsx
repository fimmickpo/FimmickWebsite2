import type { Locale } from "@/lib/i18n";
import type { ProductScreen } from "@/lib/v52/demos/screens";
import { localizeDemoText } from "./ProductScreens";
import { ScreenReveal } from "./ScreenReveal";

/**
 * One approved product screen shown large, as a brand Mode A card (.vl-feature). The still is the
 * of-record file served byte for byte: whole, at its own aspect ratio, no srcset, crop, mask or zoom.
 * Only the card enters (ScreenReveal). Title and caption are the existing allow-list copy.
 */
export function ScreenFeature({ screen, locale, priority = false }: { screen: ProductScreen; locale: Locale; priority?: boolean }) {
  const t = (text: ProductScreen["title"]) => localizeDemoText(text, locale);
  return (
    <figure className="vl-feature" data-screen-card>
      {/* eslint-disable-next-line @next/next/no-img-element -- the of-record PNG is served byte for byte */}
      <img
        src={screen.src}
        width={screen.width}
        height={screen.height}
        alt={t(screen.alt)}
        decoding="async"
        {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      />
      <figcaption>
        <strong>{t(screen.title)}</strong> <span>{t(screen.caption)}</span>
      </figcaption>
      <ScreenReveal />
    </figure>
  );
}
