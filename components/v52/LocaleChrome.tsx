import { applyLocaleNav } from "@/lib/v52/locale-switch";

/**
 * Server-rendered header for a pathname the page already knows.
 * The browser does not replace this markup. Query, hash, and in-app route changes
 * update the existing anchors in ChromeBehavior.
 */
export function LocaleChrome({ html, pathname }: { html: string; pathname: string }) {
  return <div className="v52-chrome" dangerouslySetInnerHTML={{ __html: applyLocaleNav(html, pathname) }} />;
}
