import { describe, expect, it } from "vitest";
import products from "@/content/v52/pages/products.json";

/**
 * The product-page layout (app/styles/v52-pages.css, "Product pages") styles the run's lists by
 * position: 1 pain points, 2 how it works (numbered), 3 capabilities (tiles), 4 boundaries (fine print).
 * If a product's run changes order, the wrong list would be numbered or tiled, so the order is held here.
 */
type Node = { el?: string; cls?: string; c?: Node[] } | string;

function prodSecRun(tree: Node[]): string[] | undefined {
  for (const node of tree) {
    if (typeof node === "string" || !node) continue;
    if (node.el === "section" && node.cls === "prod-sec") {
      const container = node.c?.find((c): c is Exclude<Node, string> => typeof c === "object" && c.cls === "container");
      return container?.c?.filter((c): c is Exclude<Node, string> => typeof c === "object" && !!c.el).map((c) => c.el + (c.cls ? `.${c.cls}` : ""));
    }
    if (node.c) {
      const found = prodSecRun(node.c);
      if (found) return found;
    }
  }
  return undefined;
}

describe("product pages keep the long-form run the layout is keyed on", () => {
  for (const [slug, locales] of Object.entries(products as Record<string, Record<string, Node[]>>)) {
    for (const [locale, tree] of Object.entries(locales)) {
      it(`${slug} (${locale}) opens with h2, p, then four h2 + list pairs`, () => {
        const run = prodSecRun(tree);
        expect(run, "no .prod-sec run").toBeDefined();
        expect(run!.slice(0, 10)).toEqual(["h2", "p", "h2", "ul.bul", "h2", "ul.bul", "h2", "ul.bul", "h2", "ul.bul"]);
        // Anything after the run (a diagram, stills) is media, never another heading or list.
        for (const el of run!.slice(10)) expect(el).not.toMatch(/^(h2|ul|ol)/);
      });
    }
  }
});

describe("hub links never show a raw path as their text", () => {
  it("every on-site link in the page content trees reads as words", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const dir = path.resolve("content/v52/pages");
    const offenders: string[] = [];
    const walk = (node: unknown, file: string) => {
      if (Array.isArray(node)) return node.forEach((n) => walk(n, file));
      if (!node || typeof node !== "object") return;
      const n = node as { el?: string; c?: unknown[] };
      if (n.el === "a" && n.c?.length === 1 && typeof n.c[0] === "string" && /^\/(en|zh-hant|zh-hans)\//.test(n.c[0])) offenders.push(`${file}: ${n.c[0]}`);
      Object.values(n).forEach((v) => walk(v, file));
    };
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) walk(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), f);
    expect(offenders).toEqual([]);
  });
});
