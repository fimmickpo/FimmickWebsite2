import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import catalog from "@/content/v52/catalog.json";
import { EDITS } from "@/scripts/v52/t1112-decisions-apply.mjs";

// 12 Nov 2026 copy decisions (docs/v52/COPY-DECISIONS-2026-11-12.md), applied by
// scripts/v52/t1112-decisions-apply.mjs. Every new string is the 9 Nov Content File's own wording.
type Doc = Record<string, string>;
type Catalog = { pages: Record<string, Record<string, Doc>>; hans: Record<string, Doc>; chrome: Record<string, string> };
const c = catalog as unknown as Catalog;
const read = (target: string) => {
  const [kind, a, b, field] = target.split(":");
  if (kind === "chrome") return c.chrome[a];
  if (kind === "hans") return c.hans[a][b];
  return c.pages[a][b][field || "main"];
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
    expect(c.pages.seminars.en.description).toBe(
      "Free, practical AI-search seminars will be published once dates, venue and format are confirmed. No sessions are open for registration yet.",
    );
    expect(c.pages.seminars["zh-hant"].description).toBe("免費 AI 搜尋實務講座將於日期、地點及形式確認後公布。現時未有可報名場次。");
  });
});
