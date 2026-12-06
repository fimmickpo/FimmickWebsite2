import { describe, expect, it } from "vitest";
import { v52Catalog } from "@/lib/v52/catalog";
import { v52RenderedTree } from "@/components/v52/V52PageBody";

type Node = string | { el?: string; c?: Node[]; faq?: { q: string; a: string }[] } | Node[];

/** Every visible string of a page: its text nodes and its FAQ questions and answers. */
function strings(node: Node, out: string[] = []): string[] {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((n) => strings(n, out));
  else if (node && typeof node === "object") {
    for (const f of node.faq ?? []) out.push(f.q, f.a);
    (node.c ?? []).forEach((n) => strings(n, out));
  }
  return out;
}

function headings(node: Node, out: string[] = []): string[] {
  if (Array.isArray(node)) node.forEach((n) => headings(n, out));
  else if (node && typeof node === "object") {
    if (node.el === "h2") out.push(strings(node.c ?? []).join(""));
    (node.c ?? []).forEach((n) => headings(n, out));
  }
  return out;
}

const LOCALES = ["en", "zh-hant", "zh-hans"] as const;
const pages = () => Object.keys(v52Catalog().pages).flatMap((id) => LOCALES.map((locale) => ({ id, locale, tree: v52RenderedTree(id, locale) as Node | null })).filter((p) => p.tree));

describe("public page copy", () => {
  // 6 Dec 2026: a writer instruction ("If a service must be named, use only on-site names…", 須另行確認)
  // and a FAQ answer about the page's own wording had reached /solutions and /solutions/management.
  it("carries no instructions to the writer", () => {
    const note = /use only on-site names|must be confirmed separately|remains? to be confirmed|只使用站上|須另行確認|须另行确认|本頁只使用|本页只使用/;
    const leaks = pages().flatMap(({ id, locale, tree }) => strings(tree!).filter((s) => note.test(s)).map((s) => `${locale} ${id}: ${s.slice(0, 80)}`));
    expect(leaks).toEqual([]);
  });

  // The same date: the Chinese solution pages showed the h2 "Process" in English.
  it("has no untranslated English section headings on the Chinese pages", () => {
    const english = /^(Process|Pains|How we help|Questions)$/;
    const leaks = pages().filter((p) => p.locale !== "en").flatMap(({ id, locale, tree }) => headings(tree!).filter((h) => english.test(h)).map((h) => `${locale} ${id}: ${h}`));
    expect(leaks).toEqual([]);
  });
});
