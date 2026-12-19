import type { Locale } from "@/lib/i18n";
import { productDetail } from "@/lib/v52/pages/products";
import type { TreeElementNode, TreeNode } from "@/lib/v52/pages/tree";
import { v52ContentLocale } from "@/components/v52/V52PageBody";

const isEl = (n: TreeNode | undefined): n is TreeElementNode => typeof n === "object" && n !== null && "el" in n;

function textOf(node: TreeNode): string {
  if (typeof node === "string") return node;
  if (!isEl(node)) return "";
  return (node.c ?? []).map(textOf).join("");
}

/** The visible #p-how steps, used by the approval-flow strip. */
export function productHowSteps(slug: string, locale: Locale): string[] {
  const from = v52ContentLocale(`products/${slug}`, locale);
  const tree = productDetail(`products/${slug}`, from) ?? [];
  const how = tree.find((n) => isEl(n) && n.id === "p-how");
  if (!how || !isEl(how)) return [];
  const steps: string[] = [];
  const walk = (node: TreeNode) => {
    if (!isEl(node)) return;
    if ((node.cls ?? "").split(/\s+/).includes("step")) {
      const text = textOf(node).replace(/\s+/g, " ").trim();
      if (text) steps.push(text);
      return;
    }
    (node.c ?? []).forEach(walk);
  };
  walk(how);
  return steps;
}
