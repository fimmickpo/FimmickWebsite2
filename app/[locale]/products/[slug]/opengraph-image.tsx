import { notFound } from "next/navigation";
import { shareImageAlt, shareImageSize } from "@/lib/og";
import { v52ShareImage } from "@/lib/og-v52";
import { resolveLocale, type SlugParams } from "@/lib/page";
import { v52ProductIds } from "@/lib/v52/routes";

export const alt = shareImageAlt;
export const size = shareImageSize;
export const contentType = "image/png";
/** Rendered on request and cached (lib/og.tsx explains why not at build). */
export const dynamic = "force-dynamic";

/** Every [slug] product is a v5.2 screen and uses its own title (lib/og-v52.ts); whatsapp-aigc has its own route and card. */
export default async function Image({ params }: SlugParams) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const v52 = v52ProductIds[slug];
  if (!v52) notFound();
  return v52ShareImage(locale, v52);
}
