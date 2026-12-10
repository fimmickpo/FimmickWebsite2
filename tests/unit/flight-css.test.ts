import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { decodeFlight, flightCss, flightPushes, inlinedCssRowIds, withoutInlinedCss } from "../../scripts/v52/flight-css.mjs";

/**
 * Phase 12: with experimental.inlineCss, Next writes each page's CSS into <head> as one
 * <style data-precedence="next"> and again into the inline Flight data, as `T` rows the `style` elements point
 * at. The post-build step empties those rows in the HTML's inline self.__next_f scripts.
 */
const CSS_A = '.a>.b{color:red}.a::before{content:"→"}'; // multi-byte: the T length counts UTF-8 bytes
const CSS_B = ".c{margin:0}.d{padding:0}";
const TEXT_P = "Plain paragraph text that is not CSS.";
const hex = (text: string) => Buffer.byteLength(text, "utf8").toString(16);
const styleRow = (id: string, key: string, href: string, ref: string) =>
  `${id}:["$","style","${key}",{"nonce":"$undefined","precedence":"next","href":"${href}","children":"$${ref}"}]\n`;

// The Flight stream, cut into pushes the way Next cuts it: a T row's header ends one push, its text starts the next,
// and row 6's text is itself split across two pushes.
const PUSHES = [
  `0:{"P":null}\n${styleRow("4", "0", "/_next/static/chunks/a.css", "5")}5:T${hex(CSS_A)},`,
  CSS_A,
  `${styleRow("8", "1", "/_next/static/chunks/b.css", "6")}6:T${hex(CSS_B)},`,
  CSS_B.slice(0, 10),
  CSS_B.slice(10),
  `9:["$","p",null,{"children":"$7"}]\n7:T${hex(TEXT_P)},`,
  TEXT_P,
  'a:"end"\n',
];
// Next's encoder: JSON.stringify, then <, >, &, U+2028 and U+2029 as \u escapes.
const encode = (s: string) => JSON.stringify([1, s]).replace(/[&><\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
const push = (s: string) => `<script>self.__next_f.push(${encode(s)})</script>`;
const page = (pushes = PUSHES) =>
  `<!doctype html><html><head><meta charSet="utf-8"/><style data-precedence="next" data-href="/_next/static/chunks/a.css /_next/static/chunks/b.css">${CSS_A}${CSS_B}</style></head><body><p>x</p>` +
  `<script>(self.__next_f=self.__next_f||[]).push([0])</script>${pushes.map(push).join("")}<script>window.after=1</script></body></html>`;

const rowsOf = (html: string) => decodeFlight(flightPushes(html).map((p) => p.text).join(""));

describe("flight-css: the inlined CSS rows", () => {
  it("finds the T rows the next-precedence style elements point at", () => {
    expect(inlinedCssRowIds(PUSHES.join(""))).toEqual(["5", "6"]);
  });

  it("decodes the fixture with UTF-8 byte lengths", () => {
    const rows = rowsOf(page());
    expect(rows.map((r) => `${r.id}:${r.tag}`)).toEqual(["0:{", "4:[", "5:T", "8:[", "6:T", "9:[", "7:T", "a:\""]);
    expect(rows.find((r) => r.id === "5")!.text).toBe(CSS_A);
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
    const stream = flightPushes(after).map((p) => p.text).join("");
    expect(stream).toContain("5:T0,8:[");
    expect(stream).toContain("6:T0,9:[");
    expect(flightPushes(after)).toHaveLength(PUSHES.length);
    // Unchanged pushes keep their exact bytes; the head <style> and the scripts around the pushes stay.
    expect(after).toContain(push(PUSHES[7]));
    expect(after).toContain(`${CSS_A}${CSS_B}</style>`);
    expect(after).toContain("<script>(self.__next_f=self.__next_f||[]).push([0])</script>");
    expect(after).toContain("<script>window.after=1</script>");
    expect(after).not.toContain("\\u003e.b{color");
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
