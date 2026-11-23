import { describe, expect, it } from "vitest";
import { DEMO_LABELS, NEW_DEMO_COPY_FOR_APPROVAL } from "@/lib/v52/demos/copy";
import { scanText } from "../../scripts/brand/archive-guideline-scan.mjs";

type Text = { en: string; "zh-hant": string };
const isText = (v: unknown): v is Text => typeof v === "object" && v !== null && "en" in v && "zh-hant" in v;
const texts = (v: unknown): Text[] => (isText(v) ? [v] : Array.isArray(v) ? v.flatMap(texts) : typeof v === "object" && v ? Object.values(v).flatMap(texts) : []);

describe("product demo copy", () => {
  const all = [...texts(DEMO_LABELS), ...texts(NEW_DEMO_COPY_FOR_APPROVAL)];

  it("passes the brand guideline scan in both languages", () => {
    const en = all.map((t) => t.en).join("\n");
    const zh = all.map((t) => t["zh-hant"]).join("\n");
    expect(scanText(en, "en").filter((f) => f.severity === "fix")).toEqual([]);
    expect(scanText(zh, "zh").filter((f) => f.severity === "fix")).toEqual([]);
    expect(zh).not.toMatch(/你/);
  });

  it("has one caption per screen and a disclaimer on the GEO scan", () => {
    expect(NEW_DEMO_COPY_FOR_APPROVAL.geo.captions).toHaveLength(5);
    expect(NEW_DEMO_COPY_FOR_APPROVAL.geo.note.en).toMatch(/does not track AI mentions or guarantee citations/);
  });
});
