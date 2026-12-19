import type { Locale } from "@/lib/i18n";
import { hubDetail } from "@/lib/v52/pages/hubs";
import type { TreeElementNode, TreeNode } from "@/lib/v52/pages/tree";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ProductsHub, type HubCardCopy } from "./ProductsHub";

const JUMP: Record<string, string> = {
  "#pg-get-found": "#pg-growth",
  "#pg-create-content": "#pg-brand",
  "#pg-ads-insight": "#pg-brand",
  "#pg-sales-ops": "#pg-ops",
  "#pg-platform-growth": "#pg-ops",
};

const isEl = (n: TreeNode): n is TreeElementNode => typeof n === "object" && n !== null && "el" in n;

function retarget(nodes: TreeNode[]): TreeNode[] {
  return nodes.map((node) => {
    if (!isEl(node)) return node;
    const href = node.href && JUMP[node.href] ? JUMP[node.href] : node.href;
    return { ...node, href, c: node.c ? retarget(node.c) : node.c };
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
      <ContentTree content={retarget(before)} locale={locale} />
      <ProductsHub locale={locale} cards={hubCards(tree)} />
      <ContentTree content={after} locale={locale} />
    </div>
  );
}
