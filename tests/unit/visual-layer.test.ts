import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductLoop } from "@/components/v52/media/ProductLoop";
import { ScreenFeature } from "@/components/v52/screens/ScreenFeature";
import { firstScreen, screenById } from "@/lib/v52/demos/screens";
import { toHans } from "@/lib/hans";
import type { Locale } from "@/lib/i18n";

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

describe("ProductLoop", () => {
  const html = (locale: Locale) => renderToStaticMarkup(ProductLoop({ id: "geo", locale }) ?? null);

  it("ProductLoop renders poster-first, silent, labelled markup", () => {
    const en = html("en");
    expect(en).toMatch(/<figure class="vl-loop" data-loop="geo"/);
    const video = en.match(/<video[^>]*>/)?.[0] ?? "";
    for (const attr of ["muted", "playsinline", "loop", 'preload="none"', 'aria-hidden="true"']) expect(video.toLowerCase()).toContain(attr); // HTML attribute names are case-insensitive (React emits playsInline)
    expect(video).toContain('poster="/media/product-loops/geo-loop-poster.webp"');
    expect(en.match(/<source /g)).toHaveLength(2);
    expect(en.indexOf("video/webm")).toBeGreaterThan(-1);
    expect(en.indexOf("video/webm")).toBeLessThan(en.indexOf("video/mp4"));
    expect(en).toMatch(/<div[^>]*style="[^"]*aspect-ratio:\s*960\s*\/\s*540/);
    expect(en).toMatch(/<img class="vl-loop__poster"[^>]*alt=""[^>]*width="960"[^>]*height="540"/);
    expect(en).toContain('loading="lazy"');
    expect(renderToStaticMarkup(ProductLoop({ id: "geo", locale: "en", priority: true }) ?? null)).toMatch(/fetchPriority="high"|fetchpriority="high"/i);

    expect(en).toMatch(/<button[^>]*class="vl-loop__btn"[^>]*aria-pressed="false"[^>]*aria-label="Play the GEO \/ AI SEO clip"[^>]*>Play<\/button>/);
    expect(en).toContain("GEO / AI SEO: a short clip from the 1-minute demo. Subtitles in Traditional Chinese.</figcaption>");

    const hant = html("zh-hant");
    expect(hant).toContain(">播放</button>");
    expect(hant).toContain('aria-label="播放 GEO / AI SEO 片段"');
    expect(hant).toContain("GEO / AI SEO：1 分鐘示範的片段。</figcaption>");
    expect(hant).not.toContain("Subtitles");

    const hans = html("zh-hans");
    expect(hans).toContain(`>${toHans("播放")}</button>`);
    expect(hans).toContain(`aria-label="${toHans("播放 GEO / AI SEO 片段")}"`);
    expect(hans).toContain(`GEO / AI SEO${toHans("：1 分鐘示範的片段。")}</figcaption>`);
  });

  it("renders nothing for a product without a loop", () => {
    expect(renderToStaticMarkup(ProductLoop({ id: "ai-ops" as never, locale: "en" }) ?? null)).toBe("");
  });
});

describe("ScreenFeature", () => {
  it("ScreenFeature shows the still whole, as committed", () => {
    const screen = screenById("WA-CRM-03")!;
    const html = renderToStaticMarkup(ScreenFeature({ screen, locale: "en" }));
    expect(html).toMatch(/<figure class="vl-feature" data-screen-card/);
    const img = html.match(/<img[^>]*>/)?.[0] ?? "";
    expect(img).toContain(`src="${screen.src}"`);
    expect(img).toContain('loading="lazy"');
    expect(img).not.toMatch(/srcset|style=/i);
    expect(html).toMatch(/<figcaption[^>]*>[\s\S]*Approving a suggestion does not mean it has been carried out on an external channel\./);
    expect(renderToStaticMarkup(ScreenFeature({ screen, locale: "en", priority: true }))).toMatch(/fetchPriority="high"|fetchpriority="high"/i);
    expect(renderToStaticMarkup(ScreenFeature({ screen, locale: "zh-hans" }))).toContain(toHans(screen.title["zh-hant"]));
  });

  it("firstScreen covers exactly the four products with approved screens", () => {
    expect(["geo", "content-studio", "crm-ops", "ad-copilot"].every((k) => firstScreen(k))).toBe(true);
    expect(firstScreen("ai-ops")).toBeUndefined();
  });
});
