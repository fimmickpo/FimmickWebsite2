import { notFound } from "next/navigation";
import { products } from "@/content/products";
import { t, zh } from "@/lib/i18n";
import { shareImage, shareImageAlt, shareImageSize } from "@/lib/og";
import { v52ShareImage } from "@/lib/og-v52";
import { resolveLocale, type SlugParams } from "@/lib/page";
import { productSlug } from "@/lib/routes";
import { v52ProductIds } from "@/lib/v52/routes";

export const alt = shareImageAlt;
export const size = shareImageSize;
export const contentType = "image/png";
/** Rendered on request and cached (lib/og.tsx explains why not at build). */
export const dynamic = "force-dynamic";

/** v5.2 products use their own title (lib/og-v52.ts); other product pages their name and descriptor. */
export default async function Image({ params }: SlugParams) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const v52 = v52ProductIds[slug];
  if (v52) return v52ShareImage(locale, v52);
  const p = products.find((x) => x.id !== "creativemax" && productSlug(x.id) === slug);
  if (!p) notFound();
  return shareImage({ locale, eyebrow: locale === "en" ? `Products · ${p.name}` : `${zh("產品", locale)} · ${p.name}`, title: t(p.descriptor, locale) });
}
