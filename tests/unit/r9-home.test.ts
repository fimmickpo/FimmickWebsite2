import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { homeDetail } from "@/lib/v52/pages/home";
import { homePosterPass } from "@/lib/v52/public-pass.mjs";
import { v52Doc } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import type { Locale } from "@/lib/i18n";

/**
 * R9 (home): the content tree renders the same document as the catalog home page after the public
 * render pass and the home poster pass (what V52Screen rendered), for every locale. Compared as a token stream: tags with sorted attributes
 * and decoded, whitespace-collapsed text. Whitespace between tags and the meaningless data-static
 * attribute are ignored. Tags are compared as a browser parses them: attribute names lowercased (React
 * writes playsInline), bare attributes as "" (the catalog writes `muted playsinline`, React `muted=""`),
 * and a self-closing <path/> as open + close.
 */
const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const VOID = new Set(["br", "input", "img", "hr"]);
function tokens(html: string): string[] {
  const out: string[] = [];
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      const m = part.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>$/);
      if (!m) throw new Error(`bad tag ${part}`);
      // Quoted, unquoted and bare attributes, as a browser parses them (bare = "").
      const attrs = [...m[3].matchAll(/([a-zA-Z-:]+)(?:="([^"]*)"|=([^\s"'>]+))?/g)]
        .filter(([, k]) => k !== "data-static")
        .map(([, k, q, u]) => `${k.toLowerCase()}=${decode(q ?? u ?? "")}`)
        .sort();
      const name = m[2].toLowerCase();
      out.push(`<${m[1]}${name}${attrs.length ? " " + attrs.join(" ") : ""}>`);
      // <path .../> is open + close, like <path ...></path>; void elements have no close either way.
      if (m[4] && !VOID.has(name)) out.push(`</${name}>`);
    } else {
      const text = decode(part).replace(/\s+/g, " ").trim();
      if (text) out.push(text);
    }
  }
  return out;
}

const locales: Locale[] = ["en", "zh-hant", "zh-hans"];

describe("R9: the home page as a component", () => {
  it.each(locales)("home (%s) renders the same document as the catalog", (locale) => {
    const content = homeDetail("home", locale);
    expect(content).not.toBeNull();
    const fromComponent = renderToStaticMarkup(createElement(ContentTree, { content: content!, locale }));
    expect(tokens(fromComponent)).toEqual(tokens(homePosterPass(presentPublicHtml(v52Doc(locale, "home").main, locale))));
  });

  it.each(locales)("keeps the locked C2 hero hooks hero-c2.js needs (%s)", (locale) => {
    const html = renderToStaticMarkup(createElement(ContentTree, { content: homeDetail("home", locale)!, locale }));
    for (const hook of ['id="c2-hero"', 'id="c2-field"', 'id="c2-circle"', 'class="c2-video"', "muted=", 'data-poster-desktop="assets/hero/poster-desktop-en.webp"', 'class="c2-pause"', 'class="c2-skip"', 'id="hero-cta"']) expect(html).toContain(hook);
    expect(html).toMatch(/class="c2-controls"[^>]*hidden=""/);
  });

  it("the extracted content is in step with the catalog", () => {
    expect(() => execFileSync("node", ["scripts/v52/extract-home.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
});
