import { describe, expect, it } from "vitest";
import { notFoundCss } from "@/components/shell/not-found-css";
import { notFoundDocument } from "@/lib/v52/not-found-document";
import { localeSheetsCss, prefixlessSheetsCss, v52ChromeCss } from "@/lib/v52/not-found-styles";
import { stripCssComments } from "../../scripts/v52/emit-not-found-styles.mjs";

/**
 * The proxy serves the 404 document with its CSS inlined as written, so a CSS comment would be public in the
 * page source; the sheets' comments carry working notes ("DRAFT v1 mockup", phase names). The generator strips
 * them (scripts/v52/emit-not-found-styles.mjs); this fails if a comment comes back.
 */
describe("the 404 document's inlined CSS", () => {
  it("has no CSS comments in any inlined string", () => {
    for (const [name, css] of Object.entries({ localeSheetsCss, prefixlessSheetsCss, v52ChromeCss, notFoundCss })) {
      expect(css.includes("/*"), name).toBe(false);
      expect(css.includes("*/"), name).toBe(false);
    }
  });

  it("has no CSS comments or internal markers in the served <style>", () => {
    for (const path of ["/en/nope", "/zh-hant/nope", "/zh-hans/nope", "/x"]) {
      const style = notFoundDocument(path).match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
      expect(style.length, path).toBeGreaterThan(1000);
      expect(style, path).not.toMatch(/\/\*|DRAFT|mockup|Phase \d|TODO/i);
    }
  });

  it("strips comments but keeps quoted strings and every rule", () => {
    expect(stripCssComments('/* a */\n.a { content: "/* kept */"; }\n/* b\n c */\n.b { color: red; } /* c */\n')).toBe('.a { content: "/* kept */"; }\n.b { color: red; }\n');
    expect(stripCssComments(".c { background: url('x/*y.png'); }")).toBe(".c { background: url('x/*y.png'); }");
  });
});
