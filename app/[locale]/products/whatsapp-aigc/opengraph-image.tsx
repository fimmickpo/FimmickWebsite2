import { productById } from "@/content/products";
import { t, zh } from "@/lib/i18n";
import { shareImage, shareImageAlt, shareImageSize } from "@/lib/og";
import { resolveLocale, type LocaleParams } from "@/lib/page";

export const alt = shareImageAlt;
export const size = shareImageSize;
export const contentType = "image/png";
/** Rendered on request and cached (lib/og.tsx explains why not at build). */
export const dynamic = "force-dynamic";

/** The pre-v5.2 product page keeps its name-and-descriptor share card. */
export default async function Image({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const p = productById("whatsapp-aigc");
  return shareImage({ locale, eyebrow: locale === "en" ? `Products · ${p.name}` : `${zh("產品", locale)} · ${p.name}`, title: t(p.descriptor, locale) });
}
