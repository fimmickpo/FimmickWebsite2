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

  // 8 Dec 2026 (phase 2 reread): staff naming rules, approval rules for the site itself, roadmap notes and
  // notes about search traffic had reached the product, solution and service pages in all three languages.
  it("carries no staff naming rules, roadmap notes or notes about search traffic", () => {
    const note = new RegExp(
      [
        "thirteenth product", "第十三項產品", "第十三项产品",
        "always called AI Ops", "一律稱為", "一律称为", "in public copy", "對外一律使用", "对外一律使用",
        "approved them in writing", "書面批准的位置", "书面批准的位置", "separately confirmed in writing",
        "future onboarding direction", "未來開通方向", "未来开通方向", "does not yet offer",
        "This (?:service )?page (?:insists|refuses|keeps|stays|is how)", "本頁(?:堅持|拒絕|兩者皆拒絕|留在|仍先)", "本页(?:坚持|拒绝)",
        "searches? (?:often|still need)", "search language", "agency language", "代理語言", "代理形態", "搜尋用語", "搜尋往往",
        "myths", "迷思", "how we land", "落地整合工作", "我們如何落地", "(?:product|website) rail", "產品軌道", "網站軌道",
        "unverified scope figures", "unconfirmed store capability", "尚未確認的商店能力", "尚未确认的商店能力",
        "on-site service name", "已在站上的服務名稱", "已在站上的服务名称", "official name remains", "官方名稱仍為", "官方名称仍为",
      ].join("|"),
    );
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
