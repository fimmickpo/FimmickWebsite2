import { notFound } from "next/navigation";
import { shareImage, shareImageAlt, shareImageSize } from "@/lib/og";
import { t, zh } from "@/lib/i18n";
import { resolveLocale, type SlugParams } from "@/lib/page";
import { ABOUT_META } from "@/content/company-meta";

export const alt = shareImageAlt;
export const size = shareImageSize;
export const contentType = "image/png";
/** Rendered on request and cached (lib/og.tsx explains why not at build). */
export const dynamic = "force-dynamic";

/** The About page's own title as a share card, under the section name the /about card uses (lib/og-v52.ts). */
export default async function Image({ params }: SlugParams) {
  const { slug } = await params;
  const meta = ABOUT_META[`/about/${slug}`];
  if (!meta) notFound();
  const locale = await resolveLocale(params);
  return shareImage({ locale, eyebrow: locale === "en" ? "About" : zh("關於", locale), title: t(meta.title, locale) });
}
