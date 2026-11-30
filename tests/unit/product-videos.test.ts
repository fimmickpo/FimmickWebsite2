import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRODUCT_VIDEOS } from "@/content/product-videos";

const videos = Object.values(PRODUCT_VIDEOS);

describe("product videos (delivered 60s v3)", () => {
  it.each(videos.map((v) => [v.product, v] as const))("%s is the delivered file, byte for byte, with posters", (_, v) => {
    const bytes = readFileSync(join(process.cwd(), "public", v.src));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(v.sha256);
    expect(existsSync(join(process.cwd(), "public", v.poster))).toBe(true);
    expect(existsSync(join(process.cwd(), "public", v.posterSmall))).toBe(true);
  });

  it.each(videos.map((v) => [v.product, v] as const))("%s transcript runs in order within the film", (_, v) => {
    const starts = v.scenes.map((s) => s.start);
    expect(starts[0]).toBe(0);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(starts.at(-1)!).toBeLessThan(v.durationSeconds);
    for (const s of v.scenes) expect(s.text).not.toMatch(/[（(](無旁白|開首|卡上原文)/);
  });

  it("keeps form L149 beside the GEO film", () => {
    expect(PRODUCT_VIDEOS.geo.note.zh).toContain("掃描量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。");
  });

  it("keeps form L859 in the AI CRM transcript", () => {
    expect(PRODUCT_VIDEOS["crm-ops"].scenes.map((s) => s.text).join("")).toContain("批准一項建議，並不代表該建議已在外部渠道執行。");
  });
});
