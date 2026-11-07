import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { notFound } from "next/navigation";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return v52Metadata(locale, "home");
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <V52Screen locale={locale} id="home" />;
}
