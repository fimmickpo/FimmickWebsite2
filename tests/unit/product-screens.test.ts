import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NEW_SCREENS_FOR_APPROVAL } from "@/lib/v52/demos/screens";

const screens = Object.values(NEW_SCREENS_FOR_APPROVAL).flat().flatMap((g) => g.screens);

// Stills that must not appear: on HOLD for re-capture, outside the allow-list, or carrying #1F2937 chrome.
const FORBIDDEN_SHA = new Set([
  "a49cd53cd75181a5137822c7745a0e98adb871f1ffdee73632251e337c24d651", // GEO 02 buyer (HOLD)
  "bab8235b0bff45125697ce81f62f1b0bd3247197c455e5d3cc7934bf1698f83f", // Calendar 01 (HOLD)
  "e514ad49df4539e7fa47a936bb25bcf554443e789274c2843ce7b3a31c6d768d", // Calendar 02 (same asset as 01)
  "ab03b246315aabed197c8c202d2834079d939b296264a11b09d30adcab224161", // Calendar 03 (HOLD)
  "428be9b3c9792e0830f191dad7af26994662adf5f542b0cb87ac9ead673dbfdb", // CRM 02 (HOLD)
  "780106156bfe5384c2b008a9eb8f3a168d8b3995abeef7a1d1694a4f18c31f76", // Ad Copilot 03 (HOLD)
  "ada45bb22b5be47acea6c827531b90603438647aa66b20dbeb6d13402d12f8b3", // Platform 04 (trial)
  "c125e9cc47fd2bc74c793b00245dd85ec03e112421188b6d52396d77d3fa0e7d", // Platform 05 (unverified markets)
  "7b15fa23a0fd867ca9e9123657de9cb5dedc676bfc77900d5badc529bbb46f93", // delivery GEO 01 (#1F2937)
  "571f069fdfe80661f5262308a28ca352ee905e42a2cc8df06582c5fc74b51d60", // delivery GEO 02
  "78f4ba5c0043f4499390a9da85b834af8415c8ce349ca82ee1896bec35c986dd", // delivery GEO 04
  "73e1006e9b3dc7cb362ad0e7cdbc9300bca245f85334fecba142ce563441ba1b", // delivery GEO 05
]);

describe("captured product screens (draft)", () => {
  it.each(screens.map((s) => [s.id, s] as const))("%s is the of-record still, byte for byte", (_, s) => {
    const bytes = readFileSync(join(process.cwd(), "public", s.src));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(s.sha256);
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([s.width, s.height]);
  });

  it("uses no held, excluded or delivery-GEO still", () => {
    for (const s of screens) expect(FORBIDDEN_SHA.has(s.sha256)).toBe(false);
  });

  it("keeps form L148–L149 in every GEO caption", () => {
    for (const s of NEW_SCREENS_FOR_APPROVAL.geo.flatMap((g) => g.screens)) {
      expect(s.caption["zh-hant"]).toContain("掃描量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。");
    }
  });

  it("quotes form L859 and the on-screen proposed action wherever an approval is shown", () => {
    const review = screens.find((s) => s.id === "WA-CRM-03")!;
    expect(review.caption["zh-hant"]).toContain("批准一項建議，並不代表該建議已在外部渠道執行。");
    expect(review.caption.en).toContain("ClientOps does not send or confirm delivery.");
  });

  it("uses locked product names only", () => {
    const names = Object.values(NEW_SCREENS_FOR_APPROVAL).flat().map((g) => g.product);
    for (const n of names) expect(["GEO / AI SEO", "AI Content Studio", "AI Content Calendar", "AI Ad Copilot", "AI CRM", "FIMMICK AI Platform"]).toContain(n);
    const text = JSON.stringify(NEW_SCREENS_FOR_APPROVAL);
    expect(text).not.toMatch(/AISO|AIMax|AI Ops/);
  });
});
