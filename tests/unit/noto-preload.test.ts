import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { notoCore, notoFaces } from "@/lib/noto";

// Phase 5 audit (8 Dec 2026): Chinese pages preload the two core Noto subsets. The paths are read from the
// generated face rules, so this fails if a re-subset renames or drops them instead of preloading nothing.
describe("Noto core preload", () => {
  it("finds both core subsets in the inlined face rules, and the files exist", () => {
    expect(notoCore).toHaveLength(2);
    for (const href of notoCore) {
      expect(notoFaces).toContain(href);
      expect(existsSync(join(process.cwd(), "public", href)), href).toBe(true);
    }
  });
});
