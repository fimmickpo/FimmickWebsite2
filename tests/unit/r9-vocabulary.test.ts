import { describe, expect, it } from "vitest";
import { treeProblems } from "@/lib/v52/pages/vocabulary.mjs";
import products from "@/content/v52/pages/products.json";
import solutions from "@/content/v52/pages/solutions.json";
import legal from "@/content/v52/pages/legal.json";
import hubs from "@/content/v52/pages/hubs.json";
import forms from "@/content/v52/pages/forms.json";
import home from "@/content/v52/pages/home.json";
import chrome from "@/content/v52/pages/chrome.json";

/**
 * R9: the content trees are the source of truth (the catalog bodies are retired), so each must stay
 * inside its family's closed vocabulary (lib/v52/pages/vocabulary.mjs): no element, class, attribute,
 * link or slot the family never had. Rendering is checked by tests/unit/r9-golden.test.ts.
 */
const pages = { products, solutions, legal, hubs, forms, home } as unknown as Record<string, Record<string, Record<string, unknown[]>>>;
const cases: [string, string, unknown[]][] = [];
for (const [family, data] of Object.entries(pages)) for (const [slug, locales] of Object.entries(data)) for (const [locale, nodes] of Object.entries(locales)) cases.push([family, `${slug} ${locale}`, nodes]);
for (const [locale, parts] of Object.entries(chrome as unknown as Record<string, Record<string, unknown[]>>)) for (const [part, nodes] of Object.entries(parts)) cases.push(["chrome", `${part} ${locale}`, nodes]);

describe("R9 vocabulary", () => {
  it("checks every tree", () => expect(cases.length).toBeGreaterThanOrEqual(70));

  it.each(cases)("%s: %s stays inside its vocabulary", (family, where, nodes) => {
    expect(treeProblems(family, nodes, where)).toEqual([]);
  });

  it("rejects what the extractors rejected", () => {
    expect(treeProblems("legal", [{ el: "script", c: ["x"] }])).toHaveLength(1);
    expect(treeProblems("legal", [{ el: "a", href: "https://evil.example" , c: ["x"] }])).toHaveLength(1);
    expect(treeProblems("hubs", [{ el: "div", cls: "new-class" }])).toHaveLength(1);
    expect(treeProblems("chrome", [{ el: "button", cls: "hamburger", attrs: { onclick: "x()" } }])).toHaveLength(1);
    expect(treeProblems("legal", [{ slot: "scan-form" }])).toHaveLength(1);
  });
});
