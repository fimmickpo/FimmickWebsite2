import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { generateStaticParams as solutionParams } from "@/app/[locale]/solutions/[slug]/page";
import { generateStaticParams as productParams } from "@/app/[locale]/products/[slug]/page";
import { generateStaticParams as whatsappParams } from "@/app/[locale]/products/whatsapp-aigc/page";
import { v52ProductIds, v52SolutionIds } from "@/lib/v52/routes";
import { locales } from "@/lib/i18n";

// Phase 12: the legacy solution and product bodies were unreachable for every slug but whatsapp-aigc, yet their
// diagram and example components and sheets shipped on every page of the route.
const read = (p: string) => fs.readFileSync(p, "utf8");
const slugPages = ["app/[locale]/solutions/[slug]/page.tsx", "app/[locale]/products/[slug]/page.tsx"];
const heavy = ["blocks-diagrams", "blocks-examples", "diagrams.css", "examples.css"];

describe("route sheets and components", () => {
  it.each(slugPages)("%s imports no diagram or example code or sheet", (file) => {
    const src = read(file);
    for (const word of heavy) expect(src, word).not.toContain(word);
  });

  it("whatsapp-aigc keeps the example block and its sheets (diagrams.css styles the FlowStrip it renders)", () => {
    const src = read("app/[locale]/products/whatsapp-aigc/page.tsx");
    expect(src).toContain("blocks-examples");
    expect(src).toContain("examples.css");
    expect(src).toContain("diagrams.css");
    const sheets = [...src.matchAll(/import "@\/app\/styles\/([a-z0-9-]+\.css)"/g)].map((m) => m[1]);
    expect(sheets).toEqual(["v52-pages.css", "diagrams.css", "examples.css", "products.css", "visual-layer.css"]);
  });

  it("solution slugs are exactly the v5.2 ones", () => {
    const slugs = (params: { locale: string; slug: string }[]) => [...new Set(params.map((p) => p.slug))].sort();
    expect(slugs(solutionParams())).toEqual(Object.keys(v52SolutionIds).sort());
    expect(solutionParams()).toHaveLength(locales.length * Object.keys(v52SolutionIds).length);
  });

  it("product slugs are the v5.2 ones; whatsapp-aigc has its own route", () => {
    const slugs = [...new Set(productParams().map((p) => p.slug))].sort();
    expect(slugs).toEqual(Object.keys(v52ProductIds).sort());
    expect(whatsappParams().map((p) => p.locale).sort()).toEqual([...locales].sort());
  });
});
