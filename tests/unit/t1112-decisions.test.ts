import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import catalog from "@/content/v52/catalog.json";
import { EDITS } from "@/scripts/v52/t1112-decisions-apply.mjs";

// 12 Nov 2026 copy decisions (docs/v52/COPY-DECISIONS-2026-11-12.md), applied by
// scripts/v52/t1112-decisions-apply.mjs. Every new string is the 9 Nov Content File's own wording.
type Catalog = { pages: Record<string, Record<string, { main: string }>>; chrome: Record<string, string> };
const c = catalog as unknown as Catalog;
const read = (target: string) => {
  const [kind, a, b] = target.split(":");
  return kind === "chrome" ? c.chrome[a] : c.pages[a][b].main;
};

describe("12 Nov copy decisions", () => {
  it("are all in the catalog (apply --check)", () => {
    expect(() => execFileSync("node", ["scripts/v52/t1112-decisions-apply.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("each new string appears once and the replaced one is gone", () => {
    for (const [target, from, to] of EDITS) {
      const text = read(target);
      expect(text.split(to).length - 1, `${target}: ${to.slice(0, 60)}`).toBe(1);
      if (!to.includes(from)) expect(text, `${target} still has the old text`).not.toContain(from);
    }
  });

  it("uses the Content File wording verbatim", () => {
    expect(c.pages.products.en.main).toContain("Products built for each job.");
    expect(c.pages.products["zh-hant"].main).toContain("為每項工作而設的產品。");
    expect(c.pages["products/social-listening"].en.main).toContain("<h1>From public conversation to action.</h1>");
    expect(c.pages["products/social-listening"]["zh-hant"].main).toContain("<h1>由網上公開討論，到具體行動。</h1>");
    expect(c.pages["solutions/management"].en.main).toContain(
      "Discuss the work, required inputs and review responsibilities with our team. The starting scope and relevant product requirements will be agreed before proceeding.",
    );
    expect(c.pages.about.en.main).not.toContain("partners , and");
  });
});
