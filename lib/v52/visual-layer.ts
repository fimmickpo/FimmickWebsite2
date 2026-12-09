/**
 * Pure transforms that add the visual layer to a content tree (lib/v52/pages/tree.ts) without editing the
 * JSON: they insert `{ slot }` nodes (filled through ContentTree's `slots` prop) and CSS classes. None of
 * them mutates its input; untouched subtrees are shared, touched paths are rebuilt.
 */
import { hasLoop } from "@/content/product-loops";
import { firstScreen, type ProductScreen } from "@/lib/v52/demos/screens";
import type { TreeElementNode, TreeNode } from "@/lib/v52/pages/tree";

/** Home job 01 is the AI-age brand (GEO), 02 on-brand creative production (Content Studio), 03 enquiry follow-up (AI CRM). */
export const HOME_JOB_LOOPS = ["geo", "content-studio", "crm-ops"] as const;

const isEl = (n: TreeNode | undefined): n is TreeElementNode => typeof n === "object" && n !== null && !("slot" in n) && !("faq" in n);
const hasCls = (n: TreeNode | undefined, cls: string): n is TreeElementNode => isEl(n) && (n.cls ?? "").split(/\s+/).includes(cls);
const isTag = (n: TreeNode | undefined, el: string, cls?: string): n is TreeElementNode => isEl(n) && n.el === el && (cls === undefined || hasCls(n, cls));

const addCls = (n: TreeElementNode, cls: string): TreeElementNode => {
  const parts = (n.cls ?? "").split(/\s+/).filter(Boolean);
  return parts.includes(cls) ? n : { ...n, cls: [...parts, cls].join(" ") };
};

/** Rebuilds the tree top-down, calling `fn` on every element; `fn` returns the node to use (children are mapped first). */
const mapEl = (nodes: TreeNode[], fn: (n: TreeElementNode) => TreeNode): TreeNode[] =>
  nodes.map((n) => {
    if (!isEl(n)) return n;
    const next = n.c ? { ...n, c: mapEl(n.c, fn) } : n;
    return fn(next);
  });

const reveal = (tree: TreeNode[], skip: (n: TreeElementNode, i: number) => boolean): TreeNode[] =>
  tree.map((n, i) => (isTag(n, "section") && !skip(n, i) ? addCls(n, "vl-reveal") : n));

export function withHomeVisuals(tree: TreeNode[]): TreeNode[] {
  const out = mapEl(tree, (n) => {
    if (isTag(n, "ol", "loop-steps") || isTag(n, "ol", "hitl-flow")) return addCls(n, "vl-diagram");
    return n;
  });

  const withJobs = out.map((n) => {
    if (!isTag(n, "section", "jobs")) return n;
    let k = 0;
    return mapEl([n], (el) => (isTag(el, "li", "job") && k < 3 ? { ...el, c: [...(el.c ?? []), { slot: `job-visual-${++k}` }] } : el))[0];
  });

  const withCatalog = withJobs.map((n) => {
    if (!isTag(n, "section", "catalog")) return n;
    return mapEl([n], (el) => {
      if (!isTag(el, "article", "pcard") || !el.c) return el;
      const h3 = el.c.find((c) => isTag(c, "h3"));
      const link = isEl(h3) ? h3.c?.find((c) => isTag(c, "a", "card-title")) : undefined;
      const key = isEl(link) ? link.href?.match(/^\/[^/]+\/products\/([^/?#]+)$/)?.[1] : undefined;
      if (!key || !hasLoop(key)) return el;
      const at = el.c.indexOf(h3 as TreeNode);
      return { ...el, c: [...el.c.slice(0, at + 1), { slot: `catalog-loop-${key}` }, ...el.c.slice(at + 1)] };
    })[0];
  });

  return reveal(withCatalog, (n) => hasCls(n, "hero") || hasCls(n, "final"));
}

export function withProductHeroVisual(tree: TreeNode[], slug: string): TreeNode[] {
  const firstAt = tree.findIndex((n) => isTag(n, "section"));
  if (firstAt < 0) return tree;
  const swap = hasLoop(slug) || Boolean(firstScreen(slug));
  const out = tree.map((n, i) => {
    if (i !== firstAt || !swap) return n;
    return mapEl([n], (el) => (isTag(el, "img", "infographic") ? { slot: "product-hero-visual" } : el))[0];
  });
  return reveal(out, (n, i) => i === firstAt || hasCls(n, "final"));
}

/** The first screen of the first `/products/<key>` among the hrefs the solution page already lists. */
export function solutionScreen(productHrefs: string[]): ProductScreen | undefined {
  for (const href of productHrefs) {
    const key = href.match(/\/products\/([^/?#]+)/)?.[1];
    const screen = key ? firstScreen(key) : undefined;
    if (screen) return screen;
  }
  return undefined;
}

/**
 * The zh-Hans fallback of a solution page (V52PageBody renders another locale's tree through ContentTree):
 * the process `ol` becomes a diagram and every section after the hero, except the closing call to action,
 * rises in. No screens: the fallback has no product cards to map a screen onto.
 */
export function withSolutionVisuals(tree: TreeNode[]): TreeNode[] {
  const firstAt = tree.findIndex((n) => isTag(n, "section"));
  const out = mapEl(tree, (n) => (isTag(n, "ol") ? addCls(n, "vl-diagram") : n));
  return reveal(out, (n, i) => i === firstAt || hasCls(n, "final"));
}
