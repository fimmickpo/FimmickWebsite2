import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { resolveLocale, type LocaleParams } from "@/lib/page";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return v52Metadata(locale, "contact");
}

/** All three locales use the mailto consultation page. There is no on-site form. */
export default async function ContactPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  return <V52Screen locale={locale} id="contact" />;
}
