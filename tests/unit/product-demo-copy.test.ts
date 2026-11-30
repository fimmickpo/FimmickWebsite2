import { describe, expect, it } from "vitest";
import { DEMO_LABELS, NEW_DEMO_COPY_FOR_APPROVAL, NEW_DEMO_SPECS_FOR_APPROVAL, NEW_PROCESS_COPY_FOR_APPROVAL } from "@/lib/v52/demos/copy";
import products from "@/content/v52/pages/products.json";
import { scanText } from "../../scripts/brand/archive-guideline-scan.mjs";

type Text = { en: string; "zh-hant": string };
const isText = (v: unknown): v is Text => typeof v === "object" && v !== null && "en" in v && "zh-hant" in v;
const texts = (v: unknown): Text[] => (isText(v) ? [v] : Array.isArray(v) ? v.flatMap(texts) : typeof v === "object" && v ? Object.values(v).flatMap(texts) : []);

describe("product demo copy", () => {
  const all = [...texts(DEMO_LABELS), ...texts(NEW_DEMO_COPY_FOR_APPROVAL), ...texts(NEW_DEMO_SPECS_FOR_APPROVAL), ...texts(NEW_PROCESS_COPY_FOR_APPROVAL)];

  it("passes the brand guideline scan in both languages", () => {
    const en = all.map((t) => t.en).join("\n");
    const zh = all.map((t) => t["zh-hant"]).join("\n");
    expect(scanText(en, "en").filter((f) => f.severity === "fix")).toEqual([]);
    expect(scanText(zh, "zh").filter((f) => f.severity === "fix")).toEqual([]);
    expect(zh).not.toMatch(/你/);
  });

  it.each(Object.entries(NEW_DEMO_SPECS_FOR_APPROVAL))("%s has one caption per screen", (_, spec) => {
    expect(spec.captions).toHaveLength(spec.screens.length);
  });

  it("places the demo slot once on every product page, in every locale", () => {
    for (const [slug, trees] of Object.entries(products as Record<string, Record<string, unknown>>)) {
      for (const [locale, tree] of Object.entries(trees)) {
        expect(JSON.stringify(tree).split('{"slot":"product-demo"}').length - 1, `${slug} ${locale}`).toBe(1);
      }
    }
  });

  it("draws no product UI for AI Website, AI Social Listening or AI Ops (no captured official screens)", () => {
    for (const id of ["ai-website", "social-listening", "property-tools"]) {
      expect(id in NEW_DEMO_SPECS_FOR_APPROVAL, id).toBe(false);
      expect(Object.keys(NEW_PROCESS_COPY_FOR_APPROVAL[id as keyof typeof NEW_PROCESS_COPY_FOR_APPROVAL])).toEqual(["title", "note", "captions"]);
    }
    expect(JSON.stringify(NEW_PROCESS_COPY_FOR_APPROVAL)).not.toMatch(/online store|網上商店|WhatsApp|私人群組|%/i);
  });

  it("has one caption per screen and a disclaimer on the GEO scan", () => {
    expect(NEW_DEMO_COPY_FOR_APPROVAL.geo.captions).toHaveLength(5);
    expect(NEW_DEMO_COPY_FOR_APPROVAL.geo.note.en).toMatch(/does not track AI mentions or guarantee citations/);
  });
});
