"use client";

import { usePathname } from "next/navigation";
import { applyLocaleNav } from "@/lib/v52/locale-switch";

/**
 * The catalog chrome is one string per locale, so its language links cannot name the page.
 * This renders those two navs during the server pass from the request pathname, which is
 * what the static HTML contains. No click handler is required for the three hrefs.
 */
export function LocaleChrome({ html }: { html: string }) {
  const pathname = usePathname() || "/en";
  return <div className="v52-chrome" dangerouslySetInnerHTML={{ __html: applyLocaleNav(html, pathname) }} />;
}
