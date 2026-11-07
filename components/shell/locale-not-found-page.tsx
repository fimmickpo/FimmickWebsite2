import type { Metadata } from "next";
import { isLocale, zh } from "@/lib/i18n";
import { LocaleNotFound } from "./LocaleNotFound";

/** Localised 404 title. The header around this page comes from the route's SegmentShell. */
export async function generateLocaleNotFoundMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const title = isLocale(locale) && locale !== "en" ? zh("找不到此頁面", locale) : "Page not found";
  return { title, robots: { index: false, follow: false } };
}

export function LocaleNotFoundPage() {
  return <LocaleNotFound />;
}
