import { describe, expect, it } from "vitest";
import data from "@/content/v52/pages/legal.json";
import type { TreeNode } from "@/lib/v52/pages/tree";
import { SECTION_INDEX_SLOT, sectionAnchor, withSectionIndex } from "@/lib/v52/pages/section-index";

const legal = data as unknown as Record<string, Record<string, TreeNode[]>>;

/** Design round 8: the Privacy section index is built at render from the page's own headings. */
describe("policy section index", () => {
  it("anchors each heading by its number, the same in every locale", () => {
    expect(sectionAnchor("7.6 How to request deletion", 13)).toBe("s7-6");
    expect(sectionAnchor("1. Information We Collect", 0)).toBe("s1");
    expect(sectionAnchor("1. 我們收集的資訊", 0)).toBe("s1");
    expect(sectionAnchor("Contact", 4)).toBe("section-5");
  });

  it("lists every Privacy heading in order, with matching anchors in English and Traditional Chinese", () => {
    const en = withSectionIndex(legal.privacy.en);
    const zh = withSectionIndex(legal.privacy["zh-hant"]);
    expect(en.entries).toHaveLength(14);
    expect(en.entries.map((e) => e.id)).toEqual(zh.entries.map((e) => e.id));
    expect(new Set(en.entries.map((e) => e.id)).size).toBe(14);
    expect(en.entries.find((e) => e.id === "s7-6")).toEqual({ id: "s7-6", text: "7.6 How to request deletion", sub: true });
    expect(en.entries[0]).toEqual({ id: "s1", text: "1. Information We Collect", sub: false });
  });

  it("lists the ten Terms headings, with matching anchors in English and Traditional Chinese", () => {
    const en = withSectionIndex(legal.terms.en);
    const zh = withSectionIndex(legal.terms["zh-hant"]);
    expect(en.entries.map((e) => e.id)).toEqual(["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10"]);
    expect(zh.entries.map((e) => e.id)).toEqual(en.entries.map((e) => e.id));
    expect(en.entries.every((e) => !e.sub)).toBe(true);
    const body = (withSectionIndex(legal.terms.en).tree[0] as { c: { c: TreeNode[] }[] }).c[0].c;
    expect(body.length).toBeLessThan(60);
  });

  it("finds the Cookies headings inside their nested container, and puts the index beside them", () => {
    const { tree, entries } = withSectionIndex(legal.cookies.en);
    expect(entries.map((e) => e.id)).toEqual(["s1", "s2", "s3", "s4", "s5", "s6"]);
    expect(withSectionIndex(legal.cookies["zh-hant"]).entries.map((e) => e.id)).toEqual(entries.map((e) => e.id));
    // article > div > section > div > div holds the headings; the slot sits right before the first one
    const holder = (((tree[0] as { c: { c: { c: { c: { c: TreeNode[] }[] }[] }[] }[] }).c[0].c[0].c[2].c[0].c[0]) as unknown as { c: TreeNode[] }).c;
    expect(holder[0]).toEqual({ slot: SECTION_INDEX_SLOT });
    expect(holder[1]).toMatchObject({ el: "h2", id: "s1" });
    expect(holder.length).toBeLessThan(60);
  });

  it("puts the index right before the first section and leaves the source tree and its copy untouched", () => {
    const before = JSON.stringify(legal.privacy.en);
    const { tree } = withSectionIndex(legal.privacy.en);
    expect(JSON.stringify(legal.privacy.en)).toBe(before);
    const body = (tree[0] as { c: { c: TreeNode[] }[] }).c[0].c;
    const at = body.findIndex((n) => typeof n === "object" && "slot" in n && n.slot === SECTION_INDEX_SLOT);
    expect(at).toBeGreaterThan(0);
    expect(body[at + 1]).toMatchObject({ el: "h2", id: "s1" });
    // The desktop layout spans the index over 60 grid rows (app/styles/v52-pages.css).
    expect(body.length).toBeLessThan(60);
    const text = (nodes: TreeNode[]): string => nodes.map((n) => (typeof n === "string" ? n : "c" in n && n.c ? text(n.c) : "")).join("");
    expect(text(tree)).toBe(text(legal.privacy.en));
  });
});
