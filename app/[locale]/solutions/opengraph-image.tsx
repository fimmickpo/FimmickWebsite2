import { v52ShareImage } from "@/lib/og-v52";
import { shareImageAlt, shareImageSize } from "@/lib/og";
import { resolveLocale, type LocaleParams } from "@/lib/page";

export const alt = shareImageAlt;
export const size = shareImageSize;
export const contentType = "image/png";
/** Rendered on request and cached (lib/og.tsx explains why not at build). */
export const dynamic = "force-dynamic";

/** The page's own title as a share card (lib/og-v52.ts). */
export default async function Image({ params }: LocaleParams) {
  return v52ShareImage(await resolveLocale(params), "solutions");
}
