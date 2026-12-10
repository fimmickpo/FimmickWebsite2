import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { decodeFlight, flightCss, flightCssProblem, flightPushes, inlinedCssRowIds, stylesRepeatedInScripts, withoutInlinedCss } from "../../scripts/v52/flight-css.mjs";

/**
 * Phase 12: with experimental.inlineCss, Next writes each page's CSS into <head> as one
 * <style data-precedence="next"> and again into the inline Flight data, as `T` rows the `style` elements point
 * at. The post-build step empties those rows in the HTML's inline self.__next_f scripts.
 */
// The characters Next's encoder and the byte lengths must survive: U+2028 (written \u2028 in a push), a non-BMP
// character (4 UTF-8 bytes, a surrogate pair in JS), backslashes, quotes, &, < and > (so `</script` is written
// \u003c/script in a push). Built from char codes so this file stays plain ASCII apart from the emoji and arrow.
const LS = String.fromCharCode(0x2028);
const ODD = `"${LS}😀\\201C</script&>`;
const CSS_A = `.a>.b{color:red}.a::before{content:"→${ODD}"}`; // multi-byte: the T length counts UTF-8 bytes
// Over 200 characters, for the sampled direct guard.
const CSS_B = Array.from({ length: 12 }, (_, i) => `.c${i}{margin:${i}px;padding:${i}px 0}`).join("") + `.d::after{content:"${ODD}"}`;
const TEXT_P = `Plain paragraph text that is not CSS, with ${ODD}.`;
const hex = (text: string) => Buffer.byteLength(text, "utf8").toString(16);
const styleRow = (id: string, key: string, href: string, ref: string) =>
  `${id}:["$","style","${key}",{"nonce":"$undefined","precedence":"next","href":"${href}","children":"$${ref}"}]\n`;

// The Flight stream, cut into pushes the way Next cuts it. Row 5 starts mid-push (after other rows) and its text
// runs into the next push; row 6's header ends a push, and its text spans two pushes and ends mid-push, before row 9.
const PUSHES = [
  `0:{"P":null}\n${styleRow("4", "0", "/_next/static/chunks/a.css", "5")}5:T${hex(CSS_A)},${CSS_A.slice(0, 8)}`,
  CSS_A.slice(8),
  `${styleRow("8", "1", "/_next/static/chunks/b.css", "6")}6:T${hex(CSS_B)},`,
  CSS_B.slice(0, 100),
  `${CSS_B.slice(100)}9:["$","p",null,{"children":"$7"}]\n7:T${hex(TEXT_P)},`,
  TEXT_P,
  'a:"end"\n',
];
// Next's encoder: JSON.stringify, then <, >, &, U+2028 and U+2029 as \u escapes.
const ESCAPES = new RegExp(`[&><${String.fromCharCode(0x2028, 0x2029)}]`, "g");
const encode = (s: string) => JSON.stringify([1, s]).replace(ESCAPES, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
const HEAD_STYLE = '<style data-precedence="next" data-href="/_next/static/chunks/a.css /_next/static/chunks/b.css">';
type PageOptions = { script?: string; headStyle?: string };
const push = (s: string, script = "<script>") => `${script}self.__next_f.push(${encode(s)})</script>`;
const page = (pushes = PUSHES, { script = "<script>", headStyle = HEAD_STYLE }: PageOptions = {}) =>
  `<!doctype html><html><head><meta charSet="utf-8"/>${headStyle}${CSS_A}${CSS_B}</style></head><body><p>x</p>` +
  `<script>(self.__next_f=self.__next_f||[]).push([0])</script>${pushes.map((s) => push(s, script)).join("")}<script>window.after=1</script></body></html>`;

const rowsOf = (html: string) => decodeFlight(flightPushes(html).map((p) => p.text).join(""));

describe("flight-css: the inlined CSS rows", () => {
  it("finds the T rows the next-precedence style elements point at", () => {
    expect(inlinedCssRowIds(PUSHES.join(""))).toEqual(["5", "6"]);
  });

  it("decodes the fixture with UTF-8 byte lengths", () => {
    const rows = rowsOf(page());
    expect(rows.map((r) => `${r.id}:${r.tag}`)).toEqual(["0:{", "4:[", "5:T", "8:[", "6:T", "9:[", "7:T", "a:\""]);
    expect(rows.find((r) => r.id === "5")!.text).toBe(CSS_A);
    expect(rows.find((r) => r.id === "6")!.text).toBe(CSS_B);
    // The fixture really carries Next's escapes.
    expect(page()).toContain("\\u2028");
    expect(page()).toContain("\\u003c/script\\u0026\\u003e");
    expect(page()).toContain("\\\\201C");
  });

  it("empties rows 5 and 6, keeps row 7, the push count and the other scripts, and the result still decodes", () => {
    const before = page();
    const after = withoutInlinedCss(before);
    expect(after).not.toBe(before);
    const rows = rowsOf(after);
    expect(rows.find((r) => r.id === "5")).toMatchObject({ tag: "T", text: "" });
    expect(rows.find((r) => r.id === "6")).toMatchObject({ tag: "T", text: "" });
    expect(rows.find((r) => r.id === "7")).toMatchObject({ tag: "T", text: TEXT_P });
    expect(rows.map((r) => r.id)).toEqual(["0", "4", "5", "8", "6", "9", "7", "a"]);
    const texts = flightPushes(after).map((p) => p.text);
    expect(texts.join("")).toContain("5:T0,8:[");
    expect(texts.join("")).toContain("6:T0,9:[");
    // Push by push: row 5's header stays in push 0, its text leaves push 1 empty; row 6's tail is cut from push 4.
    expect(texts).toHaveLength(PUSHES.length);
    expect(texts[0]).toMatch(/5:T0,$/);
    expect(texts[1]).toBe("");
    expect(texts[3]).toBe("");
    expect(texts[4]).toBe(PUSHES[4].slice(CSS_B.length - 100));
    // Unchanged pushes keep their exact bytes; the head <style> and the scripts around the pushes stay.
    expect(after).toContain(push(PUSHES[5]));
    expect(after).toContain(push(PUSHES[6]));
    expect(after).toContain(`${CSS_A}${CSS_B}</style>`);
    expect(after).toContain("<script>(self.__next_f=self.__next_f||[]).push([0])</script>");
    expect(after).toContain("<script>window.after=1</script>");
    expect(after).not.toContain("\\u003e.b{color");
    expect(flightCssProblem(before)).toMatch(/still carries the text of its inlined <style>/);
    expect(flightCssProblem(after)).toBeNull();
  });

  it("is idempotent", () => {
    const once = withoutInlinedCss(page());
    expect(withoutInlinedCss(once)).toBe(once);
  });

  it("throws on a Flight stream that does not decode (a T length past the end)", () => {
    expect(() => decodeFlight("5:Tff,short")).toThrow(/does not decode/);
    expect(() => decodeFlight('0:{"a":1}')).toThrow(/does not decode/);
  });
});

describe("flight-css --check does not pass a page the step could not read", () => {
  it("reads push scripts whatever their attributes (async, nonce), and edits them", () => {
    for (const script of ["<script async>", '<script nonce="abc" id="x">']) {
      const before = page(PUSHES, { script });
      expect(flightPushes(before)).toHaveLength(PUSHES.length);
      expect(flightCssProblem(before)).toMatch(/still carries/);
      const after = withoutInlinedCss(before);
      expect(flightCssProblem(after)).toBeNull();
      expect(after.split(`${script}self.__next_f.push(`).length - 1).toBe(PUSHES.length);
    }
  });

  it("fails on a push call in a form it cannot read", () => {
    const html = withoutInlinedCss(page()).replace("<script>window.after=1</script>", '<script>self.__next_f.push([1,"b:null\\n"]);0</script>');
    expect(flightCssProblem(html)).toMatch(/self\.__next_f\.push\( calls but only \d+ push scripts/);
  });

  it("finds the head style whatever its attribute order, and fails when none is found but the Flight data has styles", () => {
    const reordered = page(PUSHES, { headStyle: '<style data-href="/_next/static/chunks/a.css /_next/static/chunks/b.css" data-precedence="next">' });
    expect(flightCssProblem(reordered)).toMatch(/still carries/);
    expect(flightCssProblem(withoutInlinedCss(reordered))).toBeNull();
    const renamed = page(PUSHES, { headStyle: '<style data-prio="next" data-href="/_next/static/chunks/a.css">' });
    expect(flightCssProblem(withoutInlinedCss(renamed))).toMatch(/no inlined <style data-precedence> found in its head/);
  });

  it("fails when the style element format changes and the step does nothing", () => {
    const moved = PUSHES.map((s) => s.replaceAll('"precedence":"next","href":"/_next/static/chunks/a.css"', '"href":"/_next/static/chunks/a.css","precedence":"next"').replaceAll('"precedence":"next","href":"/_next/static/chunks/b.css"', '"href":"/_next/static/chunks/b.css","precedence":"next"'));
    const html = page(moved);
    expect(withoutInlinedCss(html)).toBe(html);
    expect(flightCssProblem(html)).toMatch(/still carries the text of its inlined <style> in its Flight data: rows 5 .*, 6 /);
  });

  it("the direct guard finds the CSS in an inline script even when it is not a T row", () => {
    const asString = [`0:{"P":null}\n5:${JSON.stringify(CSS_B)}\n`];
    const html = page(asString);
    expect(rowsOf(html).some((r) => r.tag === "T")).toBe(false);
    expect(stylesRepeatedInScripts(html)).toBe(true);
    expect(flightCssProblem(html)).toMatch(/still carries/);
    expect(stylesRepeatedInScripts(withoutInlinedCss(page()))).toBe(false);
    expect(stylesRepeatedInScripts(page())).toBe(true);
  });

  it("fails a page with inlined CSS whose Flight data shows no emptied CSS row (positive evidence of the edit)", () => {
    // The style element format changed (so the step did nothing) and the head text matches no row: only this rule is left.
    const moved = PUSHES.map((s) => s.replaceAll('"precedence":"next","href"', '"href_":"x","precedence":"next","href"'));
    const html = page(moved, { headStyle: '<style data-precedence="next" data-href="/_next/static/chunks/z.css">.z{}</style><style data-precedence="next">' }).replace(`${CSS_A}${CSS_B}</style></head>`, ".y{}</style></head>");
    expect(withoutInlinedCss(html)).toBe(html);
    expect(flightCssProblem(html)).toMatch(/names no emptied CSS row/);
  });
});

const BUILD = "fixture-build";
const PATHS = ["/en", "/zh-hant", "/zh-hans"];
const write = (file: string, text: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

/** Next's own layout: .next/server/app/<page>.html, plus the global not-found page. */
function legacyFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "flight-css-legacy-"));
  write(path.join(root, ".next/prerender-manifest.json"), JSON.stringify({ version: 4, routes: Object.fromEntries(PATHS.map((p) => [p, { routeType: "page" }])), dynamicRoutes: {}, notFoundRoutes: [] }));
  for (const p of PATHS) {
    write(path.join(root, ".next/server/app", `${p.slice(1)}.html`), page());
    write(path.join(root, ".next/server/app", `${p.slice(1)}.rsc`), PUSHES.join(""));
  }
  write(path.join(root, ".next/server/app/_not-found.html"), page());
  return root;
}

/** The Vercel adapter's layout (as in postbuild-adapter-layout.test.ts): .next/output, with a static copy of /en. */
function adapterFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "flight-css-adapter-"));
  write(path.join(root, ".next/BUILD_ID"), BUILD);
  const overrides = { "en.html": { path: "en", contentType: "text/html; charset=utf-8" } };
  write(path.join(root, ".next/output/config.json"), JSON.stringify({ version: 3, routes: [{ handle: "filesystem" }, { src: `/_next/data/${BUILD}/(.*).json` }], overrides }));
  write(path.join(root, ".next/routes-manifest.json"), JSON.stringify({ basePath: "" }));
  write(path.join(root, ".next/prerender-manifest.json"), JSON.stringify({ version: 4, routes: Object.fromEntries(PATHS.map((p) => [p, { routeType: "page" }])), dynamicRoutes: {}, notFoundRoutes: [] }));
  for (const p of PATHS) {
    const rel = p.slice(1);
    write(path.join(root, ".next/output/functions", `${rel}.prerender-fallback.html`), page());
    write(path.join(root, ".next/output/functions", `${rel}.prerender-config.json`), JSON.stringify({ fallback: `${rel}.prerender-fallback.html` }));
  }
  write(path.join(root, ".next/output/static/en.html"), page());
  write(path.join(root, ".next/server/app/.keep"), "");
  return root;
}

describe("flightCss over the built files", () => {
  it("on .next/server/app: --check fails before, passes after, every page and the global 404 edited, .rsc untouched", () => {
    const root = legacyFixture();
    const before = flightCss(root, { check: true });
    expect(before.problems.length).toBe(PATHS.length + 1);
    expect(before.problems[0]).toMatch(/still carries the text of its inlined <style>/);
    const run = flightCss(root);
    expect(run.problems).toEqual([]);
    expect(run.done).toHaveLength(PATHS.length + 1);
    expect(flightCss(root, { check: true })).toEqual({ problems: [], done: expect.any(Array) });
    expect(fs.readFileSync(path.join(root, ".next/server/app/_not-found.html"), "utf8")).toBe(withoutInlinedCss(page()));
    expect(fs.readFileSync(path.join(root, ".next/server/app/en.rsc"), "utf8")).toBe(PUSHES.join(""));
    // A second run changes nothing.
    const again = flightCss(root);
    expect(again.problems).toEqual([]);
    expect(fs.readFileSync(path.join(root, ".next/server/app/en.html"), "utf8")).toBe(withoutInlinedCss(page()));
  });

  it("on .next/output: edits the fallback and the static copy alike", () => {
    const root = adapterFixture();
    expect(flightCss(root, { check: true }).problems).toHaveLength(PATHS.length + 1);
    expect(flightCss(root).problems).toEqual([]);
    expect(flightCss(root, { check: true }).problems).toEqual([]);
    const fallback = fs.readFileSync(path.join(root, ".next/output/functions/en.prerender-fallback.html"), "utf8");
    expect(fallback).toBe(withoutInlinedCss(page()));
    expect(fs.readFileSync(path.join(root, ".next/output/static/en.html"), "utf8")).toBe(fallback);
  });

  it("--check fails when a page's Flight data no longer decodes", () => {
    const root = legacyFixture();
    flightCss(root);
    const file = path.join(root, ".next/server/app/zh-hans.html");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("7:T", "7:Tff"));
    const { problems } = flightCss(root, { check: true });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^\/zh-hans .*Flight data does not decode/);
  });

  it("the CLI exits 1 on --check before the edit and 0 after", () => {
    const root = legacyFixture();
    const cli = (...args: string[]) => spawnSync(process.execPath, [path.resolve("scripts/v52/flight-css.mjs"), ...args], { cwd: root, encoding: "utf8" });
    expect(cli("--check").status).toBe(1);
    const result = cli();
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(cli("--check").status).toBe(0);
  });
});
