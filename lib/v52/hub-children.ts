import type { Locale } from "@/lib/i18n";
import { v52Catalog, v52MetaDoc, v52Route } from "@/lib/v52/catalog";
import { publicPages } from "@/lib/pages";

/**
 * The pages a hub's ItemList names: the catalog pages of its section (the cases hub its cases), in catalog
 * order, that this locale actually serves. A catalog page without a route (services/ai-training redirects to
 * /seminars) is left out, as /llms-full.txt leaves it out. The layout's Organization offer catalog uses the
 * products hub's list, so it lives here rather than in a component (importing V52Screen into the layout
 * would change the CSS chunks the R12 sheets rely on).
 */
export function hubChildren(locale: Locale, id: string) {
  const routed = new Set(publicPages().filter((p) => p.locales.includes(locale)).map((p) => p.path));
  return Object.keys(v52Catalog().pages)
    .filter((child) => child.startsWith(`${id}/`) && routed.has(v52Route(child)))
    .map((child) => ({ name: v52MetaDoc(locale, child).title, path: v52Route(child) }));
}
