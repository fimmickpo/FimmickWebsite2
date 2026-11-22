import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { legalDetail, migratedLegalIds } from "@/lib/v52/pages/legal";
import { v52Catalog, v52Doc } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import type { Locale } from "@/lib/i18n";

/**
 * R9 (legal): the component renders the same document as the catalog's locked HTML (after the public
 * render pass), for every legal page and locale. Compared as a token stream: tags with sorted attributes
 * and decoded, whitespace-collapsed text. Whitespace between tags and the meaningless data-static
 * attribute are ignored.
 */
const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
function tokens(html: string): string[] {
  const out: string[] = [];
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part.startsWith("<")) {
      const m = part.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*)>$/);
      if (!m) throw new Error(`bad tag ${part}`);
      const attrs = [...m[3].matchAll(/([a-zA-Z-:]+)="([^"]*)"/g)].filter(([, k]) => k !== "data-static").map(([, k, v]) => `${k}=${decode(v)}`).sort();
      out.push(`<${m[1]}${m[2].toLowerCase()}${attrs.length ? " " + attrs.join(" ") : ""}>`);
    } else {
      const text = decode(part).replace(/\s+/g, " ").trim();
      if (text) out.push(text);
    }
  }
  return out;
}

const LEGAL = ["privacy", "terms", "cookies", "data-deletion"];
const cases: [string, Locale][] = [];
for (const id of LEGAL) {
  cases.push([id, "en"], [id, "zh-hant"]);
  if (v52Catalog().hans[id]) cases.push([id, "zh-hans"]);
}

describe("R9: legal pages as components", () => {
  it("covers every legal page in the catalog", () => {
    expect(migratedLegalIds().sort()).toEqual([...LEGAL].sort());
    expect(cases.length).toBe(9);
  });

  it("leaves the zh-Hans privacy, terms and cookies pages to content/legal.ts", () => {
    for (const id of ["privacy", "terms", "cookies"]) expect(legalDetail(id, "zh-hans")).toBeNull();
  });

  it.each(cases)("%s (%s) renders the same document as the catalog", (id, locale) => {
    const content = legalDetail(id, locale);
    expect(content).not.toBeNull();
    const fromComponent = renderToStaticMarkup(createElement(ContentTree, { content: content!, locale }));
    const fromCatalog = presentPublicHtml(v52Doc(locale, id).main, locale);
    expect(tokens(fromComponent)).toEqual(tokens(fromCatalog));
  });

  it("the extracted content is in step with the catalog", () => {
    expect(() => execFileSync("node", ["scripts/v52/extract-legal.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });
});
