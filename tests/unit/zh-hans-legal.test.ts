import { describe, expect, it } from "vitest";
import { v52RenderedTree } from "@/components/v52/V52PageBody";
import { v52MetaDoc } from "@/lib/v52/catalog";
import { toHans } from "@/lib/hans";

type Node = string | { el?: string; c?: Node[]; href?: string; lang?: string } | Node[];
const strings = (n: Node, out: string[] = []): string[] => {
  if (typeof n === "string") out.push(n);
  else if (Array.isArray(n)) n.forEach((x) => strings(x, out));
  else if (n && typeof n === "object") (n.c ?? []).forEach((x) => strings(x, out));
  return out;
};
const attrs = (n: Node, key: "href" | "lang", out: string[] = []): string[] => {
  if (Array.isArray(n)) n.forEach((x) => attrs(x, key, out));
  else if (n && typeof n === "object") {
    if (n[key]) out.push(n[key]!);
    (n.c ?? []).forEach((x) => attrs(x, key, out));
  }
  return out;
};

// 6 Dec 2026 (owner's go-ahead): the zh-Hans terms and cookies pages showed the English policy. They are
// now the zh-Hant text converted with the site's own table (lib/hans), as every other zh-Hans page is.
// Privacy and data deletion stayed English while their zh-Hant text was an older draft that called points
// "待確認". 8 Dec 2026: the zh-Hant text follows the current English policy, so all four are converted.
describe("zh-Hans legal pages", () => {
  for (const id of ["terms", "cookies", "privacy", "data-deletion"]) {
    it(`${id} is the zh-Hant text converted to Simplified, with zh-Hans links`, () => {
      const hant = v52RenderedTree(id, "zh-hant") as unknown as Node;
      const hans = v52RenderedTree(id, "zh-hans") as unknown as Node;
      expect(strings(hans)).toEqual(strings(hant).map(toHans));
      for (const href of attrs(hans, "href")) expect(href, id).not.toMatch(/^\/(en|zh-hant)(\/|$)/);
      expect(attrs(hans, "lang"), id).not.toContain("zh-Hant");
      const meta = v52MetaDoc("zh-hans", id);
      expect(meta.title).toBe(toHans(v52MetaDoc("zh-hant", id).title));
      expect(meta.description).toBe(toHans(v52MetaDoc("zh-hant", id).description));
    });
  }

  it("never carry a to-be-confirmed marker", () => {
    for (const id of ["privacy", "terms", "cookies", "data-deletion"]) {
      const text = strings(v52RenderedTree(id, "zh-hans") as unknown as Node).join(" ");
      expect(text, id).not.toMatch(/待确认|待確認/);
    }
  });
});
