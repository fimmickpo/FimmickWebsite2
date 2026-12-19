import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductLoop } from "@/components/v52/media/ProductLoop";
import { PRODUCT_LOOPS } from "@/content/product-loops";
import { ScreenFeature } from "@/components/v52/screens/ScreenFeature";
import { PRODUCT_SCREENS, firstScreen, heroScreen, screenById } from "@/lib/v52/demos/screens";
import { toHans } from "@/lib/hans";
import type { Locale } from "@/lib/i18n";
import { homeDetail } from "@/lib/v52/pages/home";
import { productDetail } from "@/lib/v52/pages/products";
import { solutionRelated } from "@/lib/v52/related-links";
import { isSlot, type TreeElementNode, type TreeNode } from "@/lib/v52/pages/tree";
import { homeSolutionScreens, solutionScreen, withHomeVisuals, withProductHeroVisual, withSolutionVisuals } from "@/lib/v52/visual-layer";
import { solutionDetail } from "@/lib/v52/pages/solutions";
import solutionsData from "@/content/v52/pages/solutions.json";
import { SolutionLanding } from "@/components/v52/pages/SolutionLanding";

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

  it("a screen card inside a .vl-reveal section does not rise on its own (one 12px rise only)", () => {
    const pending = ".js .vl-feature[data-screen-card]:not([data-priority]):not([data-in])";
    const inReveal = ".js .vl-reveal .vl-feature[data-screen-card]:not([data-priority]):not([data-in])";
    const own = blocks.find((b) => b.prelude === pending);
    const rule = blocks.find((b) => b.prelude === inReveal);
    expect(own).toBeDefined();
    expect(rule).toBeDefined();
    expect(guarded(rule!)).toBe(true);
    expect(direct(rule!)).toMatch(/transform\s*:\s*none/);
    expect(direct(rule!)).not.toMatch(/opacity\s*:/);
    // The card keeps its own opacity-0 pending state (and so its 400 ms opacity entry).
    expect(direct(own!)).toMatch(/opacity\s*:\s*0/);
    // Same condition wrappers as the rule it overrides, and later in the sheet.
    expect(rule!.ancestors).toEqual(own!.ancestors);
    expect(blocks.indexOf(rule!)).toBeGreaterThan(blocks.indexOf(own!));
  });

  it("reveal keyframes rise 12px, transform only (text never fades)", () => {
    const reveal = blocks.find((b) => /^@keyframes vl-reveal$/.test(b.prelude));
    expect(reveal).toBeDefined();
    const from = blocks.find((b) => b.prelude === "from" && b.ancestors.includes("@keyframes vl-reveal"));
    const to = blocks.find((b) => b.prelude === "to" && b.ancestors.includes("@keyframes vl-reveal"));
    expect(from?.body.replace(/\s+/g, " ").trim()).toBe("transform: translateY(12px);");
    expect(to?.body.replace(/\s+/g, " ").trim()).toBe("transform: none;");
    expect(reveal?.body).not.toMatch(/opacity/);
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
    // The <img class="vl-loop__poster"> overlay is the poster; a video poster attribute would fetch it twice.
    expect(video).not.toContain("poster=");
    // No <source> in the HTML (WebKit fetches them despite preload="none"); LoopPlayer attaches them on first play.
    expect(en).not.toContain("<source");
    expect(video).toMatch(/data-webm="[^"]*\.webm"/);
    expect(video).toMatch(/data-mp4="[^"]*\.mp4"/);
    // True poster widths (the large poster is 1280 px, not the video's 960), and a narrow-slot sizes override.
    expect(en).toMatch(/srcSet="[^"]*-poster-640\.webp 640w, [^"]*-poster\.webp 1280w"/i);
    expect(renderToStaticMarkup(ProductLoop({ id: "geo", locale: "en", sizes: "(min-width: 1024px) 33vw, 100vw" }) ?? null)).toContain('sizes="(min-width: 1024px) 33vw, 100vw"');
    expect(en).toMatch(/<div[^>]*style="[^"]*aspect-ratio:\s*960\s*\/\s*540/);
    expect(en).toMatch(/<img class="vl-loop__poster"[^>]*alt=""[^>]*width="960"[^>]*height="540"/);
    expect(en).toContain('loading="lazy"');
    expect(renderToStaticMarkup(ProductLoop({ id: "geo", locale: "en", priority: true }) ?? null)).toMatch(/fetchPriority="high"|fetchpriority="high"/i);

    expect(en).toMatch(/<button[^>]*class="vl-loop__btn"[^>]*aria-label="Play the GEO \/ AI SEO clip"[^>]*>Play<\/button>/);
    // The visible text and label carry the state; a toggle that also renames itself must not be aria-pressed.
    expect(en).not.toContain("aria-pressed");
    expect(en).toContain("GEO / AI SEO: a short product clip. On-screen subtitles are in Traditional Chinese.</figcaption>");

    const hant = html("zh-hant");
    expect(hant).toContain(">播放</button>");
    expect(hant).toContain('aria-label="播放 GEO / AI SEO 片段"');
    expect(hant).toContain("GEO / AI SEO：簡短產品片段，畫面附繁體中文字幕。</figcaption>");
    expect(hant).not.toContain("Subtitles");

    const hans = html("zh-hans");
    expect(hans).toContain(`>${toHans("播放")}</button>`);
    expect(hans).toContain(`aria-label="${toHans("播放 GEO / AI SEO 片段")}"`);
    expect(hans).toContain(`GEO / AI SEO${toHans("：簡短產品片段，畫面附繁體中文字幕。")}</figcaption>`);
  });

  it("never claims an unpublished demo film and always discloses the subtitle language", () => {
    for (const id of Object.keys(PRODUCT_LOOPS)) {
      for (const locale of ["en", "zh-hant", "zh-hans"] as Locale[]) {
        const html = renderToStaticMarkup(ProductLoop({ id: id as never, locale }) ?? null);
        const caption = html.match(/<figcaption[^>]*>([^<]*)<\/figcaption>/)?.[1] ?? "";
        expect(caption, `${id} ${locale}`).not.toMatch(/1[\s-]?minute\s+demo|1\s*分鐘示範|1\s*分钟示范/i);
        if (locale === "en") {
          expect(caption, `${id} en`).toContain("On-screen subtitles are in Traditional Chinese.");
        } else if (locale === "zh-hant") {
          expect(caption, `${id} zh-hant`).toContain("畫面附繁體中文字幕");
        } else {
          expect(caption, `${id} zh-hans`).toContain(toHans("畫面附繁體中文字幕"));
        }
      }
    }
    const source = readFileSync(join(process.cwd(), "components/v52/media/ProductLoop.tsx"), "utf8");
    expect(source).not.toMatch(/1[\s-]?minute\s+demo|1\s*分鐘示範/i);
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
    expect(img).not.toMatch(/srcset/i);
    expect(img).toContain(`width="${screen.width}"`);
    expect(img).toContain(`height="${screen.height}"`);
    // The only inline style is the still's own aspect ratio (a CSS variable that sizes the box, never the image).
    expect(img.match(/style="([^"]*)"/)?.[1]).toBe(`--ar:${screen.width / screen.height}`);
    expect(html).toMatch(/<figcaption[^>]*>[\s\S]*Approving a suggestion does not mean it has been carried out on an external channel\./);
    expect(renderToStaticMarkup(ScreenFeature({ screen, locale: "en", priority: true }))).toMatch(/fetchPriority="high"|fetchpriority="high"/i);
    expect(renderToStaticMarkup(ScreenFeature({ screen, locale: "zh-hans" }))).toContain(toHans(screen.title["zh-hant"]));
  });

  it("firstScreen covers exactly the four products with approved screens", () => {
    expect(["geo", "content-studio", "crm-ops", "ad-copilot"].every((k) => firstScreen(k))).toBe(true);
    expect(firstScreen("ai-ops")).toBeUndefined();
  });

  it("Ad Copilot uses a different hero screen than the first still in its screens section", () => {
    expect(firstScreen("ad-copilot")?.id).toBe("WA-ADS-01");
    expect(heroScreen("ad-copilot")?.id).toBe("WA-ADS-02");
    expect(heroScreen("ad-copilot")?.id).not.toBe(firstScreen("ad-copilot")?.id);
    expect(heroScreen("geo")?.id).toBe(firstScreen("geo")?.id);
    expect(heroScreen("ai-ops")).toBeUndefined();
  });
});

describe("visual layer tree transforms", () => {
  const LOCALES: Locale[] = ["en", "zh-hant", "zh-hans"];
  const home = (l: Locale) => homeDetail("home", l)!;
  const product = (slug: string, l: Locale) => productDetail(`products/${slug}`, l)!;

  const walk = (nodes: TreeNode[], fn: (n: TreeNode) => void) => {
    for (const n of nodes) {
      fn(n);
      if (typeof n === "object" && "c" in n && n.c) walk(n.c, fn);
    }
  };
  const find = (nodes: TreeNode[], pred: (n: TreeElementNode) => boolean) => {
    const out: TreeElementNode[] = [];
    walk(nodes, (n) => {
      if (typeof n === "object" && "el" in n && pred(n)) out.push(n);
    });
    return out;
  };
  const cls = (n: TreeNode) => (typeof n === "object" && "cls" in n ? (n.cls ?? "").split(/\s+/) : []);
  const slots = (nodes: TreeNode[]) => {
    const out: string[] = [];
    walk(nodes, (n) => {
      if (isSlot(n)) out.push(n.slot);
    });
    return out;
  };
  const text = (nodes: TreeNode[]) => {
    let s = "";
    walk(nodes, (n) => {
      if (typeof n === "string") s += n;
      else if ("faq" in n) s += JSON.stringify(n.faq);
    });
    return s;
  };

  it("withHomeVisuals adds one visual slot to each of the three jobs", () => {
    for (const l of LOCALES) {
      const out = withHomeVisuals(home(l));
      const jobs = find(find(out, (n) => n.el === "section" && cls(n).includes("jobs")), (n) => n.el === "li" && cls(n).includes("job"));
      expect(jobs).toHaveLength(3);
      jobs.forEach((j, i) => expect(j.c![j.c!.length - 1]).toEqual({ slot: `job-visual-${i + 1}` }));
      expect(slots(out).filter((s) => s.startsWith("job-visual-"))).toHaveLength(3);
    }
  });

  it("withHomeVisuals marks loop steps and the review steps as diagrams", () => {
    for (const l of LOCALES) {
      const out = withHomeVisuals(home(l));
      const loops = find(out, (n) => n.el === "ol" && cls(n).includes("loop-steps"));
      expect(loops).toHaveLength(3);
      loops.forEach((o) => expect(cls(o)).toContain("vl-diagram"));
      const hitl = find(out, (n) => n.el === "ol" && cls(n).includes("hitl-flow"));
      expect(hitl).toHaveLength(1);
      expect(cls(hitl[0])).toContain("vl-diagram");
      const top = out as TreeElementNode[];
      const at = top.findIndex((s) => cls(s).includes("solutions"));
      expect(find([top[at + 1]], (n) => n === hitl[0])).toHaveLength(1);
      expect(cls(top[at + 1])).not.toContain("final");
      for (const s of top) {
        const skip = cls(s).includes("hero") || cls(s).includes("final");
        expect(cls(s).includes("vl-reveal")).toBe(!skip);
      }
      expect(top.every((s) => cls(s).filter((c) => c === "vl-reveal").length <= 1)).toBe(true);
    }
  });

  it("withHomeVisuals adds a loop slot only to the four catalogue cards with one", () => {
    for (const l of LOCALES) {
      const input = home(l);
      const out = withHomeVisuals(input);
      const loopSlots = slots(out).filter((s) => s.startsWith("catalog-loop-"));
      expect(loopSlots.sort()).toEqual(["catalog-loop-content-calendar", "catalog-loop-content-studio", "catalog-loop-crm-ops", "catalog-loop-geo"]);
      const infographics = (t: TreeNode[]) => find(t, (n) => n.el === "img" && cls(n).includes("infographic")).length;
      expect(infographics(out)).toBe(infographics(input));
      const geo = find(out, (n) => n.el === "article" && cls(n).includes("pcard") && JSON.stringify(n).includes(`/${l}/products/geo"`))[0];
      const paragraph = geo.c!.findIndex((c) => typeof c === "object" && "el" in c && c.el === "p");
      expect(geo.c![paragraph + 1]).toEqual({ slot: "catalog-loop-geo" });
    }
  });

  const SOLUTION_SLUGS = ["property", "management", "content-production", "customer-engagement", "market-intelligence", "website-operations"];
  const homeSlugs = (nodes: TreeNode[]) => find(find(nodes, (n) => n.el === "section" && cls(n).includes("solutions")), (n) => n.el === "a" && cls(n).includes("card-title")).map((a) => (a as { href?: string }).href!.match(/\/solutions\/([^/?#]+)$/)![1]);

  it("homeSolutionScreens gives each solution the first screen of its first unpictured product", () => {
    for (const l of LOCALES) {
      const picks = homeSolutionScreens(SOLUTION_SLUGS, l);
      expect([...picks.keys()]).toEqual(["property", "content-production", "customer-engagement"]);
      expect([...picks.values()].map((s) => s.id)).toEqual(["WA-GEO-01", "WA-STU-01", "WA-CRM-01"]);
    }
  });

  it("homeSolutionScreens keeps its invariants in any order", () => {
    for (const l of LOCALES) {
      const picks = homeSolutionScreens([...SOLUTION_SLUGS].reverse(), l);
      const ids = [...picks.values()].map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const [slug, screen] of picks) {
        const products = (solutionRelated(slug, l).find((g) => g.key === "products")?.links ?? []).map((k) => k.href.split("/").pop()!);
        expect(products.some((p) => PRODUCT_SCREENS[p]?.[0]?.screens[0]?.id === screen.id), `${slug} ${screen.id}`).toBe(true);
      }
    }
  });

  it("withHomeVisuals adds a solution-screen slot as the last child of exactly the chosen solution cards", () => {
    for (const l of LOCALES) {
      const picks = homeSolutionScreens(homeSlugs(home(l)), l);
      const out = withHomeVisuals(home(l), new Set(picks.keys()));
      expect(slots(out).filter((s) => s.startsWith("solution-screen-")).sort()).toEqual([...picks.keys()].map((k) => `solution-screen-${k}`).sort());
      const section = find(out, (n) => n.el === "section" && cls(n).includes("solutions"));
      const cards = find(section, (n) => n.el === "article" && cls(n).includes("pcard"));
      const withSlot = cards.filter((c) => isSlot(c.c![c.c!.length - 1]) && (c.c![c.c!.length - 1] as { slot: string }).slot.startsWith("solution-screen-"));
      expect(withSlot).toHaveLength(3);
      // Each slot names the card it sits in: its own h3 > a.card-title slug.
      for (const card of withSlot) {
        const own = homeSlugs([{ el: "section", cls: "solutions", c: [card] } as TreeNode])[0];
        expect((card.c![card.c!.length - 1] as { slot: string }).slot, own).toBe(`solution-screen-${own}`);
      }
      expect(slots(section).filter((s) => s.startsWith("solution-screen-"))).toHaveLength(3);
    }
  });

  it("withHomeVisuals adds no solution-screen slot without the set", () => {
    for (const l of LOCALES) expect(slots(withHomeVisuals(home(l))).some((s) => s.startsWith("solution-screen-"))).toBe(false);
  });

  it("withHomeVisuals leaves every text node unchanged", () => {
    for (const l of LOCALES) expect(text(withHomeVisuals(home(l)))).toBe(text(home(l)));
  });

  it("withHomeVisuals and withProductHeroVisual never mutate their input", () => {
    for (const l of LOCALES) {
      const h = home(l);
      const hSnap = structuredClone(h);
      withHomeVisuals(h);
      expect(h).toEqual(hSnap);
      const p = product("geo", l);
      const pSnap = structuredClone(p);
      withProductHeroVisual(p, "geo");
      expect(p).toEqual(pSnap);
    }
  });

  it("withProductHeroVisual adds a hero slot for geo and ai-ops", () => {
    for (const l of LOCALES) {
      const geo = product("geo", l);
      const out = withProductHeroVisual(geo, "geo");
      expect(slots(out)).toEqual(["product-hero-visual"]);
      const heroImgs = (t: TreeNode[]) => find([t[0]], (n) => n.el === "img" && cls(n).includes("infographic")).length;
      expect(heroImgs(out)).toBe(0);
      expect(heroImgs(geo)).toBe(1);
      const top = out as TreeElementNode[];
      expect(cls(top[0])).not.toContain("vl-reveal");
      expect(cls(top[top.length - 1])).not.toContain("vl-reveal");
      top.slice(1, -1).forEach((s) => expect(cls(s)).toContain("vl-reveal"));
      expect(text(out)).toBe(text(geo));

      const ops = product("ai-ops", l);
      const opsOut = withProductHeroVisual(ops, "ai-ops");
      expect(slots(opsOut)).toEqual(["product-hero-visual"]);
      expect(find([opsOut[0]], (n) => n.el === "img" && cls(n).includes("infographic"))).toHaveLength(0);
    }
  });

  it("solutionScreen picks only a product the solution lists", () => {
    expect(solutionScreen(["/products/ai-ops", "/products/crm-ops"])?.id).toBe("WA-CRM-01");
    expect(solutionScreen(["/products/ai-ops"])).toBeUndefined();
  });
});

describe("solution pages", () => {
  const SOLUTIONS = Object.keys(solutionsData);
  const LOCALES: Locale[] = ["en", "zh-hant", "zh-hans"];
  const tree = (slug: string, l: Locale) => solutionDetail(`solutions/${slug}`, l)!;
  const walk = (nodes: TreeNode[], fn: (n: TreeNode) => void) => {
    for (const n of nodes) {
      fn(n);
      if (typeof n === "object" && "c" in n && n.c) walk(n.c, fn);
    }
  };
  const els = (nodes: TreeNode[], el: string) => {
    const out: TreeElementNode[] = [];
    walk(nodes, (n) => {
      if (typeof n === "object" && "el" in n && n.el === el) out.push(n);
    });
    return out;
  };
  const cls = (n: TreeNode) => (typeof n === "object" && "cls" in n ? (n.cls ?? "").split(/\s+/) : []);
  const text = (nodes: TreeNode[]) => {
    let s = "";
    walk(nodes, (n) => {
      if (typeof n === "string") s += n;
      else if ("faq" in n) s += JSON.stringify(n.faq);
      else if ("slot" in n) s += `{slot:${n.slot}}`;
    });
    return s;
  };
  /** A real tree whose process list carries three steps (the published copy has one line at most). */
  const withSteps = (t: TreeNode[], tag: "ol" | "ul"): TreeNode[] =>
    JSON.parse(
      JSON.stringify(t).replace(/("el":"ul","cls":"bul","c":\[\{"el":"li","c":\["[^"]*"\]\}\])(?![\s\S]*"el":"ul","cls":"bul")/, () =>
        JSON.stringify({ el: tag, cls: "bul", c: ["Step one", "Step two", "Step three"].map((s) => ({ el: "li", c: [s] })) }).slice(1, -1),
      ),
    );

  it("withSolutionVisuals keeps text and marks the steps", () => {
    for (const slug of SOLUTIONS) {
      const input = tree(slug, "zh-hant");
      const snap = structuredClone(input);
      const out = withSolutionVisuals(input);
      expect(input).toEqual(snap);
      expect(text(out)).toBe(text(input));
      const top = out as TreeElementNode[];
      const sections = top.filter((n) => n.el === "section");
      sections.forEach((s, i) => expect(cls(s).includes("vl-reveal"), `${slug} section ${i}`).toBe(i > 0 && !cls(s).includes("final")));
      els(out, "ol").forEach((o) => expect(cls(o)).toContain("vl-diagram"));
      els(out, "ul").forEach((u) => expect(cls(u)).not.toContain("vl-diagram"));

      const stepped = withSolutionVisuals(withSteps(input, "ol"));
      const ols = els(stepped, "ol");
      expect(ols, slug).toHaveLength(1);
      expect(cls(ols[0])).toEqual(["bul", "vl-diagram"]);
      expect(text(stepped)).toBe(text(withSteps(input, "ol")));
    }
  });

  const render = (slug: string, l: Locale, t = tree(slug, l)) => renderToStaticMarkup(SolutionLanding({ id: `solutions/${slug}`, tree: t, locale: l }));

  it("SolutionLanding draws its steps as a diagram and reveals every section but the hero and the closing call to action", () => {
    for (const l of LOCALES) {
      const html = render("content-production", l, withSteps(tree("content-production", l), "ul"));
      expect(html).toMatch(/<ol class="journey solution-landing-steps vl-diagram">(<li><p>Step (one|two|three)<\/p><\/li>){3}<\/ol>/);
      const sections = [...html.matchAll(/<section class="([^"]*)"/g)].map((m) => m[1].split(" "));
      expect(sections.length).toBeGreaterThan(3);
      expect(sections[0]).toContain("page-hero");
      sections.forEach((c, i) => expect(c.includes("vl-reveal"), `${l} section ${i}`).toBe(i > 0 && i < sections.length - 1));
    }
  });

  it("SolutionLanding shows a product card's screen only for the product that card links to", () => {
    for (const slug of SOLUTIONS) {
      for (const l of LOCALES) {
        const html = render(slug, l);
        // Each card is an <article> whose h3 holds the one link, stretched over the card: the link's
        // accessible name is the product name, never the screen's alt or caption.
        const cards = [...html.matchAll(/<article class="card card--link card--stretch">([\s\S]*?)<\/article>/g)].map(([, body]) => {
          const link = body.match(/<a class="card-stretch-link" href="\/[^/]+\/products\/([^"/?#]+)">([\s\S]*?)<\/a>/);
          expect(link, `${slug} ${l}`).toBeTruthy();
          expect(body.match(/<a[\s>]/g)?.length, `${slug} ${l}: one link per card`).toBe(1);
          return { key: link![1], body, linkText: link![2] };
        });
        expect(cards.length, `${slug} ${l}`).toBeGreaterThan(0);
        for (const { key, body, linkText } of cards) {
          const screen = firstScreen(key);
          const figure = body.match(/<figure class="vl-feature vl-feature--card"[\s\S]*?<\/figure>/)?.[0];
          expect(linkText, `${slug} ${l} ${key}: the link text is the product name only`).not.toMatch(/<(figure|img|figcaption)/);
          if (!screen) {
            expect(figure, `${slug} ${l} ${key}`).toBeUndefined();
            continue;
          }
          expect(figure, `${slug} ${l} ${key}`).toBeDefined();
          expect(body.indexOf(figure!)).toBeLessThan(body.indexOf("<h3>"));
          const caption = figure!.match(/<figcaption>([\s\S]*?)<\/figcaption>/)![1].replace(/<[^>]+>/g, "").trim();
          expect(caption.length).toBeGreaterThan(0);
          const alt = figure!.match(/<img[^>]*alt="([^"]+)"/)![1];
          expect(linkText, `${slug} ${l} ${key}: no caption in the link`).not.toContain(caption);
          expect(linkText, `${slug} ${l} ${key}: no alt in the link`).not.toContain(alt);
          expect(figure!.match(/<img[^>]*src="([^"]+)"/)?.[1]).toBe(screen.src);
          expect(figure).toContain('loading="lazy"');
          expect(figure).toContain(l === "en" ? screen.title.en : l === "zh-hans" ? toHans(screen.title["zh-hant"]) : screen.title["zh-hant"]);
        }
        expect(html.match(/<figure class="vl-feature/g)?.length ?? 0).toBe(cards.filter(({ key }) => firstScreen(key)).length);
        expect(html).not.toMatch(/related[- ]case|相關個案|相关个案/i);
      }
    }
  });
});
