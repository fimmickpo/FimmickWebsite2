import { notFound } from "next/navigation";
import { v52ShareImage } from "@/lib/og-v52";
import { shareImageAlt, shareImageSize } from "@/lib/og";
import { resolveLocale, type SlugParams } from "@/lib/page";
import { v52Catalog } from "@/lib/v52/catalog";

export const alt = shareImageAlt;
export const size = shareImageSize;
export const contentType = "image/png";
/** Rendered on request and cached (lib/og.tsx explains why not at build). */
export const dynamic = "force-dynamic";

/** The case's own title as a share card (lib/og-v52.ts). */
export default async function Image({ params }: SlugParams) {
  const { slug } = await params;
  if (!v52Catalog().pages[`cases/${slug}`]) notFound();
  return v52ShareImage(await resolveLocale(params), `cases/${slug}`);
}
