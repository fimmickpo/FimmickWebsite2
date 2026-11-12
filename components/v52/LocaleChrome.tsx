import type { Locale } from "@/lib/i18n";
import { applyLocaleNav } from "@/lib/v52/locale-switch";
import { presentPublicHtml } from "@/lib/v52/public-surface";

/**
 * Server-rendered header for a pathname the page already knows.
 * The browser does not replace this markup. Query, hash, and in-app route changes
 * update the existing anchors in ChromeBehavior.
 */
export function LocaleChrome({ html, pathname, locale }: { html: string; pathname: string; locale: Locale }) {
  return <div className="v52-chrome" dangerouslySetInnerHTML={{ __html: applyLocaleNav(presentPublicHtml(html, locale), pathname) }} />;
}
