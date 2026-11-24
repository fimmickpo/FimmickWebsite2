import { describe, expect, it } from "vitest";
import { brokenLinks, cjkShare, structure } from "../../scripts/content/site-content-qa.mjs";

describe("site content check", () => {
  const known = new Set(["/en", "/en/knowledge-hub/category/Career Tips", "/zh-hant/scan"]);

  it("decodes links before comparing them with the built pages", () => {
    const html = '<main><a href="/en/knowledge-hub/category/Career%20Tips">a</a><a href="/zh-hant/scan?x=1#form">b</a><a href="/en/">c</a><a href="/en/missing">d</a><a href="https://example.com/en/x">e</a></main>';
    expect(brokenLinks(html, known)).toEqual(["/en/missing"]);
  });

  it("flags heading and alt-text problems in <main> only", () => {
    expect(structure("<header><h1>x</h1></header><main><h2></h2><img src=a.png></main>").map((s) => s.rule)).toEqual(["no-h1", "empty-heading", "img-no-alt"]);
    expect(structure('<main><h1>One</h1><img src="a.png" alt=""></main>')).toEqual([]);
  });

  it("measures how much of a text is Chinese", () => {
    expect(cjkShare("中文內容")).toBe(1);
    expect(cjkShare("English only")).toBe(0);
  });
});
