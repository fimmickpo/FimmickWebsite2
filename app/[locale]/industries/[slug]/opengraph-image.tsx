import { notFound } from "next/navigation";
import { industries } from "@/content/industries";
import { t, zh } from "@/lib/i18n";
import { shareImage, shareImageAlt, shareImageSize } from "@/lib/og";
import { resolveLocale, type SlugParams } from "@/lib/page";

export const alt = shareImageAlt;
export const size = shareImageSize;
export const contentType = "image/png";
/** Rendered on request and cached (lib/og.tsx explains why not at build). */
export const dynamic = "force-dynamic";

/** The same eyebrow, headline and accent as the industry page's hero. */
export default async function Image({ params }: SlugParams) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const i = industries.find((x) => x.id === slug);
  if (!i) notFound();
  return shareImage({
    locale,
    eyebrow: `${locale === "en" ? "Industry application" : zh("行業應用", locale)} · ${t(i.name, locale)}`,
    title: t(i.output, locale),
    accent: i.headlineAccent ? t(i.headlineAccent, locale) : undefined,
  });
}
