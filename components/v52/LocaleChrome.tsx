import { applyLocaleNav } from "@/lib/v52/locale-switch";
import { serverPathname } from "@/lib/v52/server-pathname";

/**
 * Server-rendered header. The browser does not hydrate this markup or replace it.
 * Query, hash, and in-app route changes update the existing anchors in ChromeBehavior.
 */
export async function LocaleChrome({ html }: { html: string }) {
  const pathname = await serverPathname();
  return <div className="v52-chrome" dangerouslySetInnerHTML={{ __html: applyLocaleNav(html, pathname) }} />;
}
