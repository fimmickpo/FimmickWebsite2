import type { CSSProperties } from "react";
import type { Locale } from "@/lib/i18n";
import type { ProductScreen } from "@/lib/v52/demos/screens";
import { localizeDemoText } from "./ProductScreens";
import { ScreenReveal } from "./ScreenReveal";

/**
 * One approved product screen shown large, as a brand Mode A card (.vl-feature). The still is the
 * of-record file served byte for byte: whole, at its own aspect ratio, no srcset, crop, mask or zoom.
 * Only the card enters (ScreenReveal). Title and caption are the existing allow-list copy.
 * A priority card is above the fold (the LCP candidate): `data-priority` exempts it from the hidden
 * start state (visual-layer.css), so it is never held back waiting for the entry motion.
 * `className` adds a variant, such as `vl-feature--card` (the compact screen inside a product card).
 * `--ar` is the still's own aspect ratio, so a variant can size the image box before a lazy still loads.
 */
export function ScreenFeature({ screen, locale, priority = false, className }: { screen: ProductScreen; locale: Locale; priority?: boolean; className?: string }) {
  const t = (text: ProductScreen["title"]) => localizeDemoText(text, locale);
  return (
    <figure className={className ? `vl-feature ${className}` : "vl-feature"} data-screen-card data-priority={priority ? "" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the of-record PNG is served byte for byte */}
      <img
        src={screen.src}
        width={screen.width}
        height={screen.height}
        style={{ "--ar": screen.width / screen.height } as CSSProperties}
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
