import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Design audit round 6 (2 Dec 2026), mobile lab metrics at 390 px with 4x CPU and a 1.6 Mbps link.

type Node = { el?: string; attrs?: Record<string, string>; c?: unknown } & Record<string, unknown>;

function firstImage(x: unknown): Node | undefined {
  if (Array.isArray(x)) {
    for (const y of x) {
      const hit = firstImage(y);
      if (hit) return hit;
    }
    return undefined;
  }
  if (!x || typeof x !== "object") return undefined;
  const n = x as Node;
  if (n.el === "img") return n;
  return firstImage(Object.values(n));
}

describe("the first screen loads without waiting", () => {
  // The hero banner was the largest paint on product pages and was lazy-loaded, so the browser fetched it
  // only after layout: 1.5 s LCP on /en/products/geo, 0.65 s once eager (React then also preloads it).
  it.each(["products", "solutions", "forms", "hubs", "home"])("%s: no page lazy-loads the image in its first section", (file) => {
    const pages: Record<string, Record<string, unknown>> = JSON.parse(readFileSync(`content/v52/pages/${file}.json`, "utf8"));
    const lazy: string[] = [];
    for (const [id, locales] of Object.entries(pages)) {
      for (const [locale, tree] of Object.entries(locales ?? {})) {
        if (!Array.isArray(tree)) continue;
        const img = firstImage(tree[0]);
        if (img?.attrs?.loading === "lazy") lazy.push(`${id} ${locale}`);
      }
    }
    expect(lazy).toEqual([]);
  });

  // The v5.2 stacks named "Roboto" first, which matches next/font's face but skips its metric-matched
  // "roboto Fallback", so text first set in system-ui and re-wrapped when Roboto arrived (CLS 0.147 on
  // /en/platform). The next/font variable carries both names.
  it("the v5.2 font stacks start with the next/font variable and its fallback", () => {
    const css = readFileSync("app/styles/v52-chrome.css", "utf8");
    for (const name of ["--font-en", "--font-zh", "--font-hans"]) {
      const stack = new RegExp(`${name}:([^;]+);`).exec(css)?.[1] ?? "";
      expect(stack.startsWith("var(--font-roboto"), `${name}: ${stack}`).toBe(true);
    }
  });
});
