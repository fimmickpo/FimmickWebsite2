/**
 * The /cases hub cards and the case pages they describe. The hub copy (content/v52/pages/hubs.json) numbers each
 * card ("Case 01 · Property"); each number is one of the case pages under /cases/{slug}. Until 7 Dec 2026 the
 * cards had no link, so the six case pages had no link from any other page.
 */
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

/** Case number on the hub card → case page slug. */
export const CASE_PAGES: Record<string, string> = {
  "01": "property",
  "02": "b2b-exporter",
  "20": "food-and-beverage",
  "13": "hospitality",
  "23": "cross-border-ecommerce",
  "15": "education",
};

/** The industry page each case belongs to (content/industries.ts). Education has no industry page. */
export const CASE_INDUSTRY: Record<string, string | null> = {
  property: "property-real-estate",
  "b2b-exporter": "b2b-professional-services",
  "food-and-beverage": "food-beverage",
  hospitality: "hospitality-travel",
  "cross-border-ecommerce": "retail-ecommerce",
  education: null,
};

export const casesForIndustry = (industry: string) => Object.keys(CASE_INDUSTRY).filter((slug) => CASE_INDUSTRY[slug] === industry);

type El = { el: string; cls?: string; c?: TreeNode[]; href?: string };
const isEl = (n: TreeNode): n is TreeNode & El => typeof n === "object" && n !== null && "el" in n;
const text = (n: TreeNode): string => (typeof n === "string" ? n : isEl(n) ? (n.c ?? []).map(text).join("") : "");

/** The case number a hub card names, from its "Case 01 · …" line. */
export function caseNumber(card: TreeNode): string | null {
  if (!isEl(card)) return null;
  const find = (n: TreeNode): string | null => {
    if (!isEl(n)) return null;
    if (n.cls === "meta") return text(n).match(/(\d{2})/)?.[1] ?? null;
    for (const c of n.c ?? []) {
      const hit = find(c);
      if (hit) return hit;
    }
    return null;
  };
  return find(card);
}

/**
 * The hub tree with each case card's bold lead line turned into a link to its case page. The words are
 * unchanged; the card's stylesheet stretches the link over the whole card.
 */
export function linkCaseCards(tree: TreeNode[], locale: Locale): TreeNode[] {
  const visit = (node: TreeNode): TreeNode => {
    if (!isEl(node)) return node;
    if (node.cls === "ccard") {
      const slug = CASE_PAGES[caseNumber(node) ?? ""];
      if (!slug) throw new Error(`cases hub: card "${text(node).slice(0, 40)}" names no known case page`);
      let linked = false;
      const link = (n: TreeNode): TreeNode => {
        if (!isEl(n) || linked) return n;
        if (n.el === "b") {
          linked = true;
          return { ...(n as El), c: [{ el: "a", cls: "ccard-link", href: `/${locale}/cases/${slug}`, c: n.c ?? [] } as TreeNode] } as TreeNode;
        }
        return n.c ? ({ ...(n as El), c: n.c.map(link) } as TreeNode) : n;
      };
      const out = link(node);
      if (!linked) throw new Error(`cases hub: case ${slug} card has no lead line to link`);
      return out;
    }
    return node.c ? ({ ...(node as El), c: node.c.map(visit) } as TreeNode) : node;
  };
  return tree.map(visit);
}

/** The text of a card's first node with the given class ("meta", "ptag"), or "". */
const classText = (card: TreeNode, cls: string): string => {
  const find = (n: TreeNode): string | null => {
    if (!isEl(n)) return null;
    if (n.cls === cls) return text(n);
    for (const c of n.c ?? []) {
      const hit = find(c);
      if (hit !== null) return hit;
    }
    return null;
  };
  return find(card) ?? "";
};

/** The sector a hub card names, from its "Case 01 · Property" line: the same words as its Sector chip. */
export const cardSector = (card: TreeNode) => classText(card, "meta").split(" · ").slice(1).join(" · ").trim();

/** The product a hub card is tagged with ("AI Ops"), or "" when it has no tag: the same words as its Product chip. */
export const cardProduct = (card: TreeNode) => classText(card, "ptag").trim();

const cards = (tree: TreeNode[]): (TreeNode & El)[] => {
  const out: (TreeNode & El)[] = [];
  const walk = (n: TreeNode) => {
    if (!isEl(n)) return;
    if (n.cls === "ccard") out.push(n);
    else (n.c ?? []).forEach(walk);
  };
  tree.forEach(walk);
  return out;
};

/**
 * The hub tree with each case card marked with the sector and product its Sector and Product chips name, so
 * the filters (components/v52/pages/CasesFilters.tsx) can show and hide it. The words are unchanged.
 */
export function tagCaseCards(tree: TreeNode[]): TreeNode[] {
  const visit = (node: TreeNode): TreeNode => {
    if (!isEl(node)) return node;
    if (node.cls === "ccard") {
      const attrs = { ...((node as TreeNode & { attrs?: Record<string, string> }).attrs ?? {}), "data-sector": cardSector(node), "data-product": cardProduct(node) };
      return { ...(node as El), attrs } as TreeNode;
    }
    return node.c ? ({ ...(node as El), c: node.c.map(visit) } as TreeNode) : node;
  };
  return tree.map(visit);
}

/** The hub's sector label for each industry a case page belongs to (content/industries.ts id → "Property"). */
export function sectorLabels(tree: TreeNode[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const card of cards(tree)) {
    const industry = CASE_INDUSTRY[CASE_PAGES[caseNumber(card) ?? ""] ?? ""];
    if (industry) out[industry] = cardSector(card);
  }
  return out;
}

/**
 * Some case pages retell a case-study record under /case-studies (the hospitality page is "Hotel guest
 * experience recovery"): the page's catalog title, before " | Case", is the record's English title. A list
 * that shows the case page leaves that record out, so the same case is not listed twice.
 */
export function sameCaseTitle(catalogTitle: string, recordTitle: string): boolean {
  return catalogTitle.split(" | ")[0].trim() === recordTitle.trim();
}
