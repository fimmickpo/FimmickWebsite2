import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CSS_PATH = join(process.cwd(), "app/styles/visual-layer.css");

type Block = { prelude: string; body: string; ancestors: string[] };

/** Walks the stylesheet tracking brace depth; returns every `{}` block with its at-rule ancestors. */
function parseBlocks(css: string): Block[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const blocks: Block[] = [];
  const stack: { prelude: string; start: number }[] = [];
  let last = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") {
      stack.push({ prelude: src.slice(last, i).trim(), start: i + 1 });
      last = i + 1;
    } else if (ch === "}") {
      const open = stack.pop();
      if (open) {
        blocks.push({
          prelude: open.prelude,
          body: src.slice(open.start, i),
          ancestors: stack.map((s) => s.prelude).filter((p) => p.startsWith("@")),
        });
      }
      last = i + 1;
    } else if (ch === ";") {
      last = i + 1;
    }
  }
  return blocks;
}

const SUPPORTS = "@supports (animation-timeline: view())";
const MOTION = "@media (prefers-reduced-motion: no-preference)";
const guarded = (b: Block) => b.ancestors.includes(SUPPORTS) && b.ancestors.includes(MOTION);
/** The block's own declarations, with every nested block stripped (innermost first). */
const direct = (b: Block) => {
  let out = b.body;
  for (let prev = ""; prev !== out; ) {
    prev = out;
    out = out.replace(/[^{}]*\{[^{}]*\}/g, "");
  }
  return out;
};

describe("visual-layer.css", () => {
  const css = readFileSync(CSS_PATH, "utf8");
  const blocks = parseBlocks(css);

  it("keeps motion optional", () => {
    const withTimeline = blocks.filter((b) => /animation-timeline\s*:/.test(direct(b)));
    expect(withTimeline.length).toBeGreaterThan(0);
    for (const b of withTimeline) expect(guarded(b), b.prelude).toBe(true);
  });

  it("reveal keyframes rise 12px and fade in", () => {
    const reveal = blocks.find((b) => /^@keyframes vl-reveal$/.test(b.prelude));
    expect(reveal).toBeDefined();
    const from = blocks.find((b) => b.prelude === "from" && b.ancestors.includes("@keyframes vl-reveal"));
    const to = blocks.find((b) => b.prelude === "to" && b.ancestors.includes("@keyframes vl-reveal"));
    expect(from?.body.replace(/\s+/g, " ")).toMatch(/opacity: 0; transform: translateY\(12px\)/);
    expect(to?.body.replace(/\s+/g, " ")).toMatch(/opacity: 1; transform: none/);
  });

  it("hides nothing outside the guarded blocks", () => {
    for (const b of blocks) {
      if (guarded(b)) continue;
      expect(direct(b), b.prelude).not.toMatch(/opacity\s*:\s*0\s*(;|$|!)/);
      expect(direct(b), b.prelude).not.toMatch(/visibility\s*:\s*hidden/);
    }
  });

  it("uses no animation library", () => {
    expect(css).not.toMatch(/gsap|\baos\b|lottie/i);
  });

  it("loops show the whole frame and keep a 44px button", () => {
    expect(css).toMatch(/\.vl-loop__video[^{]*\{[^}]*object-fit:\s*contain/);
    expect(css).toMatch(/\.vl-loop__poster[^{]*\{[^}]*object-fit:\s*contain/);
    expect(css).toMatch(/\.vl-loop__btn\s*\{[^}]*min-width:\s*44px[^}]*min-height:\s*44px|\.vl-loop__btn\s*\{[^}]*min-height:\s*44px[^}]*min-width:\s*44px/);
    expect(css).toMatch(/\.vl-loop__btn:focus-visible/);
  });
});
