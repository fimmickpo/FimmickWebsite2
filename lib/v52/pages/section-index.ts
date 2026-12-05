/**
 * Section index for long policy pages (design round 8: Privacy, then Terms and Cookies). Built at render
 * from the headings the page already has, so content/v52/pages/legal.json and its copy are untouched: each
 * h2 of the legal body gets an anchor id from its number ("7.6 How to request deletion" → "s7-6", the same
 * in every locale), and a slot before the first h2 holds the index (components/v52/pages/SectionIndex.tsx).
 * The headings sit directly in the body (privacy, terms) or in one nested container (cookies: article >
 * div > section > div > div); the index goes into whichever element holds the first one.
 */
import type { TreeElementNode, TreeNode } from "@/lib/v52/pages/tree";

/** Pages that render the index (terms and cookies added 5 Dec 2026). */
export const SECTION_INDEX_PAGES = new Set(["privacy", "terms", "cookies"]);

export const SECTION_INDEX_SLOT = "section-index";

export type SectionIndexEntry = { id: string; text: string; sub: boolean };

const textOf = (nodes: TreeNode[] = []): string =>
  nodes.map((n) => (typeof n === "string" ? n : "el" in n ? textOf(n.c) : "")).join("").replace(/\s+/g, " ").trim();

/** "7.6 How to request deletion" → "s7-6"; an unnumbered heading falls back to its position. */
export function sectionAnchor(heading: string, position: number): string {
  const m = heading.match(/^(\d+(?:\.\d+)*)\.?\s/);
  return m ? `s${m[1].replace(/\./g, "-")}` : `section-${position + 1}`;
}

const isLegalBody = (n: TreeElementNode): boolean => n.el === "article" && n.id === "legal-body";

/**
 * A copy of the tree with an id on every h2 of the legal body and the index slot before the first one,
 * plus the entries the index lists. The tree is returned unchanged (and no entries) when it has no legal
 * body or fewer than two headings.
 */
export function withSectionIndex(tree: TreeNode[]): { tree: TreeNode[]; entries: SectionIndexEntry[] } {
  const entries: SectionIndexEntry[] = [];
  const isElement = (n: TreeNode): n is TreeElementNode => typeof n === "object" && "el" in n;
  // Inside the legal body: anchor the h2 children of each element, and put the slot before the first h2.
  const inBody = (node: TreeElementNode): TreeElementNode => {
    if (!node.c) return node;
    const c: TreeNode[] = [];
    for (const child of node.c) {
      if (!isElement(child)) c.push(child);
      else if (child.el === "h2") {
        const text = textOf(child.c);
        const id = child.id ?? sectionAnchor(text, entries.length);
        if (!entries.length) c.push({ slot: SECTION_INDEX_SLOT });
        entries.push({ id, text, sub: /^\d+\.\d+/.test(text) });
        c.push({ ...child, id });
      } else c.push(inBody(child));
    }
    return { ...node, c };
  };
  const visit = (nodes: TreeNode[]): TreeNode[] =>
    nodes.map((node) => (!isElement(node) ? node : isLegalBody(node) ? inBody(node) : node.c ? { ...node, c: visit(node.c) } : node));
  const out = visit(tree);
  return entries.length > 1 ? { tree: out, entries } : { tree, entries: [] };
}
