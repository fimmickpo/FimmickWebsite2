import { describe, expect, it } from "vitest";
import products from "@/content/v52/pages/products.json";
import { treeFaqItems, type TreeElementNode, type TreeNode } from "@/lib/v52/pages/tree";

const isEl = (node: TreeNode): node is TreeElementNode => typeof node === "object" && node !== null && "el" in node;

const geo = products.geo as Record<string, TreeNode[]>;

function section(locale: string): TreeElementNode {
  const found = geo[locale].find((node) => isEl(node) && node.id === "buyer-answers");
  if (!found || !isEl(found)) throw new Error(`missing buyer answers: ${locale}`);
  return found;
}

function text(nodes: TreeNode[] | undefined): string {
  return (nodes ?? [])
    .map((node) => {
      if (typeof node === "string") return node;
      if ("faq" in node) return node.faq.map((item) => `${item.q} ${item.a}`).join(" ");
      if ("slot" in node || !node.c) return "";
      return text(node.c);
    })
    .join(" ");
}

describe("Track 4 GEO buyer answers", () => {
  it.each([
    ["en", "/en/scan", "Run the free GEO scan"],
    ["zh-hant", "/zh-hant/scan", "免費執行 GEO 掃描"],
    ["zh-hans", "/zh-hans/scan", "免费执行 GEO 扫描"],
  ])("%s answers both buyer questions and links to the readiness scan", (locale, href, label) => {
    const node = section(locale);
    expect(node.cls).toBe("sec");
    const body = node.c?.find(isEl)?.c ?? [];
    const headings = body.filter((child) => isEl(child) && child.el === "h2").map((child) => (isEl(child) ? child.c?.[0] : ""));
    expect(headings).toHaveLength(3);
    expect(String(headings[0]).length).toBeGreaterThan(10);
    expect(String(headings[1]).length).toBeGreaterThan(10);
    const link = body.find((child) => isEl(child) && child.el === "a");
    expect(link && isEl(link) ? link.href : "").toBe(href);
    expect(link && isEl(link) ? link.c?.[0] : "").toBe(label);
    const faq = treeFaqItems([node]);
    expect(faq).toHaveLength(3);
    const copy = text(node.c);
    expect(copy.toLowerCase()).not.toMatch(/pdf|saved history|share link|guarantee citations/);
    expect(copy).toMatch(locale === "en" ? /does not measure/ : /不會量度|不会衡量/);
    expect(copy).toMatch(locale === "en" ? /separate/ : /分開|分开/);
  });
});
