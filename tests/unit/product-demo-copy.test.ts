import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import * as copy from "@/lib/v52/demos/copy";
import { NEW_PROCESS_COPY_FOR_APPROVAL } from "@/lib/v52/demos/copy";
import { PRODUCT_SCREEN_COPY, PRODUCT_SCREENS } from "@/lib/v52/demos/screens";
import products from "@/content/v52/pages/products.json";
import { scanText } from "../../scripts/brand/archive-guideline-scan.mjs";

type Text = { en: string; "zh-hant": string };
const isText = (v: unknown): v is Text => typeof v === "object" && v !== null && "en" in v && "zh-hant" in v;
const texts = (v: unknown): Text[] => (isText(v) ? [v] : Array.isArray(v) ? v.flatMap(texts) : typeof v === "object" && v ? Object.values(v).flatMap(texts) : []);

describe("product page visuals: captured screens or text, never drawn UI", () => {
  const all = [...texts(NEW_PROCESS_COPY_FOR_APPROVAL), ...texts(PRODUCT_SCREEN_COPY), ...texts(PRODUCT_SCREENS)];

  it("passes the brand guideline scan in both languages", () => {
    const en = all.map((t) => t.en).join("\n");
    const zh = all.map((t) => t["zh-hant"]).join("\n");
    expect(scanText(en, "en").filter((f) => f.severity === "fix")).toEqual([]);
    expect(scanText(zh, "zh").filter((f) => f.severity === "fix")).toEqual([]);
    expect(zh).not.toMatch(/你/);
  });

  it("keeps no drawn walkthrough or preview machinery (removed 30 Nov 2026)", () => {
    expect(Object.keys(copy).sort()).toEqual(["NEW_PROCESS_COPY_FOR_APPROVAL"]);
    expect(existsSync("components/v52/demos/DemoPlayer.tsx")).toBe(false);
    const demo = readFileSync("components/v52/demos/ProductDemo.tsx", "utf8");
    expect(demo).not.toMatch(/geoScreens|DemoBlock|DemoPlayer|ProductPreview/);
  });

  it("gives every v5.2 product page either captured screens or text steps", () => {
    for (const slug of Object.keys(products)) {
      const tree = JSON.stringify((products as Record<string, unknown>)[slug]);
      const hasStill = tree.includes('"cls":"still"') || tree.includes("motion-plate");
      expect(slug in PRODUCT_SCREENS || slug in NEW_PROCESS_COPY_FOR_APPROVAL || hasStill || tree.includes("scan-h1"), slug).toBe(true);
    }
  });

  it("draws no product UI for AI Website, AI Social Listening or AI Ops (no captured official screens)", () => {
    for (const id of ["ai-website", "social-listening", "ai-ops", "content-calendar", "aip"]) {
      expect(id in PRODUCT_SCREENS, id).toBe(false);
    }
    expect(JSON.stringify(products)).not.toMatch(/platform-overview|platform-people-lead|studio-library|calendar-grid-preview|calendar-full-post|sl-generic-panel/);
  });

  it("places the demo slot once on every product page, in every locale", () => {
    for (const [slug, trees] of Object.entries(products as Record<string, Record<string, unknown>>)) {
      for (const [locale, tree] of Object.entries(trees)) {
        expect(JSON.stringify(tree).split('{"slot":"product-demo"}').length - 1, `${slug} ${locale}`).toBe(0);
      }
    }
  });

  it("uses the whole captured frame for each /products thumbnail (resized, never cropped)", () => {
    const ffmpeg = execFileSync("node", ["-e", "process.stdout.write(require('ffmpeg-static'))"]).toString();
    for (const [slug, file] of [["geo", "geo-scan"], ["crm-ops", "crm-overview"]] as const) {
      const still = PRODUCT_SCREENS[slug][0].screens[0];
      expect(still.src).toContain(file);
      let info = "";
      try { execFileSync(ffmpeg, ["-hide_banner", "-i", `public/media/product-screens/thumbs/${file}-920.webp`], { stdio: "pipe" }); } catch (e) { info = String((e as { stderr: Buffer }).stderr); }
      const [w, h] = info.match(/(\d{3,4})x(\d{3,4})/)!.slice(1).map(Number);
      expect(w).toBe(920);
      expect(Math.abs(h - (920 * still.height) / still.width)).toBeLessThanOrEqual(1);
    }
  });
});
