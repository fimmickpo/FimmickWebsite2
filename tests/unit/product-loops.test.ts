import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRODUCT_VIDEOS } from "@/content/product-videos";
import { PRODUCT_LOOPS, hasLoop } from "@/content/product-loops";

const loops = Object.values(PRODUCT_LOOPS);
const pub = (p: string) => join(process.cwd(), "public", p);

describe("product loops (silent cuts of the delivered films)", () => {
  it("hasLoop ignores inherited keys", () => {
    expect(hasLoop("constructor")).toBe(false);
    expect(hasLoop("geo")).toBe(true);
  });

  it("registers a loop for each of the four films", () => {
    expect(Object.keys(PRODUCT_LOOPS).sort()).toEqual(["content-calendar", "content-studio", "crm-ops", "geo"]);
  });

  it.each(loops.map((l) => [l.id, l] as const))("%s is a 6–10 s cut, at most 1280 px wide", (_, l) => {
    expect(l.duration).toBeGreaterThanOrEqual(6);
    expect(l.duration).toBeLessThanOrEqual(10);
    expect(l.start + l.duration).toBeLessThanOrEqual(PRODUCT_VIDEOS[l.id].durationSeconds);
    expect(l.width).toBeLessThanOrEqual(1280);
    expect(l.film).toBe(PRODUCT_VIDEOS[l.id].src);
  });

  it.each(loops.map((l) => [l.id, l] as const))("%s files exist, match their sha256 and stay near budget", (_, l) => {
    for (const p of [l.webm, l.mp4, l.poster, l.posterSmall]) expect(existsSync(pub(p)), p).toBe(true);
    for (const kind of ["webm", "mp4"] as const) {
      const bytes = readFileSync(pub(l[kind]));
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(l.sha256[kind]);
      expect(statSync(pub(l[kind])).size).toBe(l.bytes[kind]);
      expect(bytes.length).toBeLessThanOrEqual(450_000);
    }
  });

  it("the films themselves are not touched", () => {
    const filmPaths = Object.values(PRODUCT_VIDEOS).map((v) => v.src);
    for (const src of filmPaths) expect(src.startsWith("/media/product-loops/")).toBe(false);
    for (const l of loops) for (const p of [l.webm, l.mp4]) expect(filmPaths).not.toContain(p);
  });
});
