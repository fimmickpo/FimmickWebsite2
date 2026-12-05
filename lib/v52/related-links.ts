import type { Locale } from "@/lib/i18n";
import { t, zh } from "@/lib/i18n";
import { casesFor, industriesForService } from "@/content/relations";
import { services } from "@/content/services";
import { solutions } from "@/content/solutions";
import type { ProductId, ServiceId } from "@/content/types";
import { paths, productSlug } from "@/lib/routes";
import { v52Catalog, v52MetaDoc } from "@/lib/v52/catalog";
import { hubDetail } from "@/lib/v52/pages/hubs";
import { isFaq, isSlot, type TreeNode } from "@/lib/v52/pages/tree";
import { v52ProductIds } from "@/lib/v52/routes";

/**
 * Related links for service and solution pages. Nothing here is new copy: each link is one the site
 * already makes, and each label is the target page's own name.
 * - Service pages: the products, case studies and industries the relationship registry
 *   (content/relations.ts) connects to the service.
 * - Solution pages: the products the /solutions hub lists under the solution's card ("Related products"),
 *   and the products the registry's solution record names.
 * Only the 12 official product pages are linked.
 */
export type RelatedLink = { href: string; label: string };
export type RelatedGroup = { key: "products" | "cases" | "industries"; links: RelatedLink[] };

/** A catalog page name: its title without the brand suffix or a strapline after a dash. */
const pageName = (title: string) => title.replace(/\s*[|｜]\s*FIMMICK\s*$/, "").split(/\s+[—–]\s+|——/)[0].trim();

/** A catalog page's name in this locale (zh-Hans without its own entry uses the Traditional one, converted). */
function catalogName(id: string, locale: Locale): string {
  const catalog = v52Catalog();
  if (locale === "zh-hans" && !catalog.hans[id]) return zh(pageName(v52MetaDoc("zh-hant", id).title), locale);
  return pageName(v52MetaDoc(locale, id).title);
}

const unique = (links: RelatedLink[]) => links.filter((link, i) => links.findIndex((other) => other.href === link.href) === i);

function productLinks(slugs: string[], locale: Locale): RelatedLink[] {
  return unique(slugs.filter((slug) => slug in v52ProductIds).map((slug) => ({ href: `/products/${slug}`, label: catalogName(`products/${slug}`, locale) })));
}

/** Public product page slug for a registry product id (AI Content Studio is the creativemax record's page). */
const slugOf = (id: ProductId) => (id === "creativemax" ? "content-studio" : productSlug(id));

export function serviceRelated(serviceId: string, locale: Locale): RelatedGroup[] {
  const service = services.find((s) => s.id === serviceId);
  if (!service) return [];
  const id = service.id as ServiceId;
  return [
    { key: "products" as const, links: productLinks(service.products.map(slugOf), locale) },
    { key: "cases" as const, links: casesFor({ service: id }, 3).map((c) => ({ href: paths.case(c.slug), label: t(c.title, locale) })) },
    { key: "industries" as const, links: industriesForService(id).map((i) => ({ href: paths.industry(i.id), label: t(i.name, locale) })) },
  ].filter((group) => group.links.length);
}

const childNodes = (node: TreeNode): TreeNode[] => (typeof node === "string" || isSlot(node) || isFaq(node) ? [] : (node.c ?? []));

/** Products the /solutions hub lists under each solution card, keyed by solution slug. */
function hubCardProducts(locale: Locale): Record<string, string[]> {
  const tree = hubDetail("solutions", locale) ?? hubDetail("solutions", "en") ?? [];
  const out: Record<string, string[]> = {};
  let current: string | null = null;
  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (typeof node === "string" || isSlot(node) || isFaq(node)) continue;
      const { href, cls, id } = node as { href?: string; cls?: string; id?: string };
      const card = node.el === "a" && cls === "card-title" ? href?.match(/\/solutions\/([a-z0-9-]+)$/) : null;
      if (card) {
        current = card[1];
        out[current] ??= [];
        continue;
      }
      if (/^h[23]$/.test(node.el) && id) current = null;
      if (node.el === "p" && cls === "svc-gen" && current) {
        for (const child of childNodes(node)) {
          const target = typeof child === "object" && "href" in child ? String((child as { href?: string }).href) : "";
          const match = target.match(/\/products\/([a-z0-9-]+)$/);
          if (match) out[current].push(match[1]);
        }
        continue;
      }
      walk(childNodes(node));
    }
  };
  walk(tree);
  return out;
}

export function solutionRelated(solutionSlug: string, locale: Locale): RelatedGroup[] {
  const record = solutions.find((s) => s.id === solutionSlug);
  const slugs = [...(hubCardProducts(locale)[solutionSlug] ?? []), ...(record ? record.products.map(slugOf) : [])];
  return [{ key: "products" as const, links: productLinks(slugs, locale) }].filter((group) => group.links.length);
}
