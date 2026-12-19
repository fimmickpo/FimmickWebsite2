import type { Locale } from "@/lib/i18n";
import { hubDetail } from "@/lib/v52/pages/hubs";
import type { TreeElementNode, TreeNode } from "@/lib/v52/pages/tree";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { HUB_COPY } from "@/lib/v53/product-catalog";
import { ProductsHub, type HubCardCopy } from "./ProductsHub";
import { ProductStartPicker } from "./ProductStartPicker";

const isEl = (n: TreeNode): n is TreeElementNode => typeof n === "object" && n !== null && "el" in n;

function alignHub(nodes: TreeNode[], locale: Locale): TreeNode[] {
  const copy = HUB_COPY[locale];
  return nodes.map((node) => {
    if (!isEl(node)) return node;
    if ((node.cls ?? "").split(/\s+/).includes("ptags")) {
      const start = (node.c ?? []).find((child) => isEl(child) && child.href === "#pg-start");
      return {
        ...node,
        c: [
          { el: "a", cls: "ptag", href: "#pg-growth", c: [copy.growth] },
          { el: "a", cls: "ptag", href: "#pg-brand", c: [copy.brand] },
          { el: "a", cls: "ptag", href: "#pg-ops", c: [copy.ops] },
          start && isEl(start) ? start : { el: "a", cls: "ptag", href: "#pg-start", c: [copy.explore] },
        ],
      };
    }
    if (node.id === "pg-start") {
      const container = (node.c ?? []).find((child) => isEl(child) && child.cls === "container");
      if (container && isEl(container)) {
        const kids = container.c ?? [];
        return { ...node, c: [{ ...container, c: [kids[0], { slot: "v53-start" }, ...kids.slice(1)].filter(Boolean) as TreeNode[] }] };
      }
    }
    return { ...node, c: node.c ? alignHub(node.c, locale) : node.c };
  });
}

function hasGroup(node: TreeNode): boolean {
  if (!isEl(node)) return false;
  if ((node.cls ?? "").split(/\s+/).includes("prod-group")) return true;
  return (node.c ?? []).some(hasGroup);
}

function textOf(node: TreeNode): string {
  if (typeof node === "string") return node;
  if (!isEl(node)) return "";
  return (node.c ?? []).map(textOf).join("");
}

/** Keep the approved hub card names and claim-boundary descriptions. */
function hubCards(tree: TreeNode[]): HubCardCopy[] {
  const cards: HubCardCopy[] = [];
  const walk = (node: TreeNode) => {
    if (!isEl(node)) return;
    if ((node.cls ?? "").split(/\s+/).includes("pcard")) {
      const link = (node.c ?? []).flatMap(function find(n: TreeNode): TreeElementNode[] {
        if (!isEl(n)) return [];
        if (n.el === "a" && n.href?.includes("/products/")) return [n];
        return (n.c ?? []).flatMap(find);
      })[0];
      const slug = link?.href?.split("/products/")[1] ?? "";
      const promise = (node.c ?? []).find((n) => isEl(n) && n.cls === "svc-name");
      const desc = (node.c ?? []).find((n) => isEl(n) && n.cls === "svc-desc");
      if (slug) cards.push({ slug, name: textOf(link ?? ""), promise: promise ? textOf(promise) : "", desc: desc ? textOf(desc) : "" });
      return;
    }
    (node.c ?? []).forEach(walk);
  };
  tree.forEach(walk);
  return cards;
}

/** Products hub: keep the v5.2 introduction and closing sections, replace the card catalogue. */
export function ProductsHubBody({ locale }: { locale: Locale }) {
  const tree = hubDetail("products", locale);
  if (!tree) throw new Error("products hub has no typed content");
  const before: TreeNode[] = [];
  const after: TreeNode[] = [];
  let seen = false;
  for (const node of tree) {
    if (hasGroup(node)) {
      seen = true;
      continue;
    }
    (seen ? after : before).push(node);
  }
  return (
    <div className="v52-products v53-products">
      <ContentTree content={alignHub(before, locale)} locale={locale} slots={{ "v53-start": <ProductStartPicker locale={locale} /> }} />
      <ProductsHub locale={locale} cards={hubCards(tree)} />
      <ContentTree content={after} locale={locale} />
    </div>
  );
}
