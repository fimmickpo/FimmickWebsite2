import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { stripCssComments } from "../../scripts/v52/emit-not-found-styles.mjs";

/**
 * R12: the v5.2 rules are split into v52-chrome.css (every page) and v52-pages.css (only the routes that
 * render V52Screen), and pruned to the rules a page uses. These guards keep it that way:
 * - a class or id in either sheet must exist in the v5.2 sources, so a rule cannot outlive its markup;
 * - the layout loads only the chrome sheet, and each V52Screen route loads the page sheet before its own
 *   sheets, which keeps the cascade order the pruning was proven against (docs/v52/R9-MIGRATION.md, R12).
 */
const SHEETS = ["app/styles/v52-chrome.css", "app/styles/v52-pages.css"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** Every class/id the v5.2 markup can carry: content-tree fields, plus every string literal in the v5.2 code. */
function sourceTokens(): Set<string> {
  const tokens = new Set<string>();
  const add = (value: string) => value.split(/\s+/).forEach((t) => t && tokens.add(t));
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (["cls", "id", "class", "className"].includes(key) && typeof value === "string") add(value);
      else if (key === "attrs" && value && typeof value === "object") Object.values(value).forEach((v) => typeof v === "string" && add(v));
      else walk(value);
    }
  };
  for (const path of [...files("content/v52"), ...files("components/v52"), ...files("lib/v52")]) {
    if (path.endsWith(".css") || path.endsWith("not-found-styles.ts")) continue;
    const text = readFileSync(path, "utf8");
    if (path.endsWith(".json")) walk(JSON.parse(text));
    else for (const m of text.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`([^`]*)`/g)) add((m[1] ?? m[2] ?? m[3]).replace(/\$\{|\}/g, " ").replace(/\\"|"/g, " ").replace(/class=/g, " "));
  }
  return tokens;
}

function selectors(css: string): string[] {
  const body = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...body.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((rule) => rule[1].split(",")).map((s) => s.trim()).filter(Boolean);
}

describe("R12 v5.2 sheets", () => {
  it("only style classes and ids the v5.2 markup has", () => {
    const tokens = sourceTokens();
    const stale: string[] = [];
    for (const sheet of SHEETS) {
      for (const selector of selectors(readFileSync(sheet, "utf8"))) {
        const missing = (selector.replace(/\[[^\]]*\]/g, "").match(/[.#][A-Za-z_][\w-]*/g) ?? []).map((t) => t.slice(1)).filter((t) => !tokens.has(t));
        if (missing.length) stale.push(`${sheet}: ${selector} (${missing.join(", ")})`);
      }
    }
    expect(stale).toEqual([]);
  });

  it("keeps the page-body rules out of the global chrome sheet and the chrome rules out of the page sheet", () => {
    const pageOnly = /\.(hero|prod-sec|pcard|ccard|faq-item|sec-head)\b/;
    expect(selectors(readFileSync(SHEETS[0], "utf8")).filter((s) => pageOnly.test(s) && !/v52-chrome|site-|mm-|dd-/.test(s))).toEqual([]);
    expect(selectors(readFileSync(SHEETS[1], "utf8")).filter((s) => /\.(site-header|site-footer|mobile-menu|sticky-bar|nav-desktop)\b/.test(s))).toEqual([]);
  });

  it("loads the chrome sheet from the layout and the page sheet first in every V52Screen route", () => {
    const layout = readFileSync("app/[locale]/layout.tsx", "utf8");
    expect(layout).toContain('import "../styles/v52-chrome.css";');
    expect(layout).not.toMatch(/^import .*v52-pages\.css/m);
    const routes = files("app").filter((p) => p.endsWith(".tsx") && /from "@\/components\/v52\/V52Screen"/.test(readFileSync(p, "utf8")));
    expect(routes.length).toBeGreaterThan(10);
    for (const route of routes) {
      const firstImport = readFileSync(route, "utf8").split("\n").find((line) => line.startsWith("import "));
      expect(firstImport, route).toBe('import "@/app/styles/v52-pages.css";');
    }
  });

  it("gives the 404 only the chrome sheet", () => {
    const doc = readFileSync("lib/v52/not-found-document.ts", "utf8");
    expect(doc).toContain("v52ChromeCss");
    expect(readFileSync("lib/v52/not-found-styles.ts", "utf8")).toContain(JSON.stringify(stripCssComments(readFileSync(SHEETS[0], "utf8"))));
  });
});
