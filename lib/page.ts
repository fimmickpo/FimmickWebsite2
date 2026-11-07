import { notFound } from "next/navigation";
import { isLocale, locales, type Locale } from "./i18n";
import { publishPageParams } from "./v52/server-pathname";

export type LocaleParams = { params: Promise<{ locale: string }> };
export type SlugParams = { params: Promise<{ locale: string; slug: string }> };

/** Resolve and validate the locale segment, or 404. Also records the page params for the server-rendered language nav. */
export async function resolveLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const resolved = await params;
  publishPageParams(resolved);
  if (!isLocale(resolved.locale)) notFound();
  return resolved.locale;
}

/** Static params for every locale × slug. */
export function localeSlugParams(slugs: string[]) {
  return locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}
