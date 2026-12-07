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

/**
 * Some case pages retell a case-study record under /case-studies (the hospitality page is "Hotel guest
 * experience recovery"): the page's catalog title, before " | Case", is the record's English title. A list
 * that shows the case page leaves that record out, so the same case is not listed twice.
 */
export function sameCaseTitle(catalogTitle: string, recordTitle: string): boolean {
  return catalogTitle.split(" | ")[0].trim() === recordTitle.trim();
}
