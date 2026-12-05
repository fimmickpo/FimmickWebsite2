import type { Locale } from "@/lib/i18n";
import { t, zh } from "@/lib/i18n";
import { hubDetail } from "@/lib/v52/pages/hubs";
import type { TreeNode } from "@/lib/v52/pages/tree";
import { isFaq, isSlot } from "@/lib/v52/pages/tree";
import { casesFor, industriesForProduct, servicesForProduct } from "@/content/relations";
import { v52Catalog, v52MetaDoc } from "@/lib/v52/catalog";
import { products } from "@/content/products";
import { paths, productSlug } from "@/lib/routes";

/**
 * Where a product fits, for its own page. Nothing here is new copy: every link is the reverse of one the
 * site already publishes.
 * - Solutions and scenarios: the /solutions hub lists "Related products" under each solution card and
 *   each scenario heading. A product page links back to every one that names it.
 * - Services, case studies and industries: the relationship registry (content/relations.ts), through the record
 *   whose public path is this product's page.
 */
export type ContextLink = { href: string; label: string };
export type ProductContext = { solutions: ContextLink[]; scenarios: ContextLink[]; services: ContextLink[]; cases: ContextLink[]; industries: ContextLink[] };

/** A catalog page name: its title without the brand suffix or a strapline after a dash. */
export const pageName = (title: string) => title.replace(/\s*[|｜]\s*FIMMICK\s*$/, "").split(/\s+[—–]\s+|——/)[0].trim();

const text = (node: TreeNode): string => {
  if (typeof node === "string") return node;
  if (isSlot(node) || isFaq(node)) return "";
  return (node.c ?? []).map(text).join("");
};

type Group = { kind: "solutions" | "scenarios"; link: ContextLink; products: string[] };

/** The solutions hub in document order: each solution card or scenario heading with the products listed under it. */
function solutionGroups(locale: Locale): Group[] {
  const tree = hubDetail("solutions", locale) ?? hubDetail("solutions", "en") ?? [];
  const groups: Group[] = [];
  let current: Group | null = null;
  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (typeof node === "string" || isSlot(node) || isFaq(node)) continue;
      const href = node.attrs?.href ?? (node as { href?: string }).href;
      const cls = (node as { cls?: string }).cls ?? node.attrs?.class;
      if (node.el === "a" && cls === "card-title" && href && /\/solutions\/[a-z0-9-]+$/.test(href)) {
        current = { kind: "solutions", link: { href: href.replace(/^\/(en|zh-hant|zh-hans)/, ""), label: text(node).trim() }, products: [] };
        groups.push(current);
        continue;
      }
      const id = (node as { id?: string }).id ?? node.attrs?.id;
      if (/^h[23]$/.test(node.el) && id?.startsWith("scenario-")) {
        current = { kind: "scenarios", link: { href: `/solutions#${id}`, label: text(node).trim() }, products: [] };
        groups.push(current);
        continue;
      }
      if (node.el === "p" && cls === "svc-gen" && current) {
        const listed = (node.c ?? []).flatMap((child) => {
          if (typeof child === "string" || isSlot(child) || isFaq(child)) return [];
          const target = child.attrs?.href ?? (child as { href?: string }).href ?? "";
          const match = target.match(/\/products\/([a-z0-9-]+)$/);
          return match ? [match[1]] : [];
        });
        current.products.push(...listed);
        continue;
      }
      if (node.c) walk(node.c);
    }
  };
  walk(tree);
  return groups;
}

export function productContext(slug: string, locale: Locale): ProductContext {
  const groups = solutionGroups(locale).filter((g) => g.products.includes(slug));
  const unique = (links: ContextLink[]) => links.filter((link, i) => links.findIndex((other) => other.href === link.href) === i);
  const record = products.find((p) => p.id !== "creativemax" && productSlug(p.id) === slug) ?? (slug === "content-studio" ? products.find((p) => p.id === "creativemax") : undefined);
  return {
    solutions: unique(groups.filter((g) => g.kind === "solutions").map((g) => g.link)),
    scenarios: unique(groups.filter((g) => g.kind === "scenarios").map((g) => g.link)),
    services: record
      ? servicesForProduct(record.id).map((service) => {
          const path = paths.service(service.id);
          const id = path.slice(1);
          const catalog = v52Catalog();
          if (!catalog.pages[id]) return { href: path, label: t(service.name, locale) };
          // A zh-Hans page without its own catalog entry falls back to English; its name is the Traditional one, converted.
          const label = locale === "zh-hans" && !catalog.hans[id] ? zh(pageName(v52MetaDoc("zh-hant", id).title), locale) : pageName(v52MetaDoc(locale, id).title);
          return { href: path, label };
        })
      : [],
    cases: record ? casesFor({ product: record.id }, 3).map((c) => ({ href: paths.case(c.slug), label: t(c.title, locale) })) : [],
    industries: record ? industriesForProduct(record.id).map((i) => ({ href: paths.industry(i.id), label: t(i.name, locale) })) : [],
  };
}
