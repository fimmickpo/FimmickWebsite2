/**
 * Content trees for the R9 page families too varied for one fixed schema (products, solutions, legal,
 * hubs, scan and contact, home, the chrome). They were extracted from the catalog and are now edited
 * directly, inside a closed per-family vocabulary (lib/v52/pages/vocabulary.mjs); rendered by
 * components/v52/pages/ContentTree.tsx. FAQ blocks, booking links and slots are typed data.
 */
export type TreeElement = "section" | "div" | "article" | "h1" | "h2" | "h3" | "p" | "span" | "ul" | "ol" | "li" | "a" | "b" | "strong" | "em" | "button" | "label" | "input" | "i" | "br" | "canvas" | "video" | "svg" | "path" | "header" | "footer" | "nav" | "img" | "small" | "figure" | "figcaption" | "table" | "thead" | "tbody" | "tr" | "th" | "td";

export type TreeFaq = { faq: { q: string; a: string }[] };

export type TreeElementNode = {
  el: TreeElement;
  cls?: string;
  id?: string;
  role?: string;
  /** aria-label */
  label?: string;
  /** aria-labelledby */
  labelledby?: string;
  lang?: string;
  /** data-source-file (provenance of a legal body) */
  sourceFile?: string;
  /** Inline style declarations, as in the approved HTML (e.g. "margin-left:12px"). */
  style?: string;
  /** On-site path or mailto (links only). */
  href?: string;
  /** The booking form, /<locale>/contact#book (links only). */
  book?: true;
  /** Any other allowed attribute, verbatim (e.g. aria-pressed, aria-hidden, data-scenario, type, disabled). */
  attrs?: Record<string, string>;
  c?: TreeNode[];
};

/** Where a component renders instead of catalog markup (e.g. the scan and booking forms). */
export type TreeSlot = { slot: string };

export type TreeNode = string | TreeFaq | TreeSlot | TreeElementNode;

export const isSlot = (node: TreeNode): node is TreeSlot => typeof node === "object" && "slot" in node;

export const isFaq = (node: TreeNode): node is TreeFaq => typeof node === "object" && "faq" in node;

/** Every visible FAQ item in the tree, in order (the source of the page's FAQPage JSON-LD). */
export function treeFaqItems(nodes: TreeNode[]): { question: string; answer: string }[] {
  const out: { question: string; answer: string }[] = [];
  const walk = (list: TreeNode[]) => {
    for (const node of list) {
      if (typeof node === "string") continue;
      if (isSlot(node)) continue;
      if (isFaq(node)) for (const { q, a } of node.faq) out.push({ question: q.replace(/\s+/g, " ").trim(), answer: a.replace(/\s+/g, " ").trim() });
      else if (node.c) walk(node.c);
    }
  };
  walk(nodes);
  return out.filter(({ question, answer }) => question && answer);
}
