import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * On Vercel, Next 16's deployment adapter (NEXT_ADAPTER_PATH) writes the deployable HTML to
 * .next/output (Build Output API) inside `next build`, and .next/server/app holds none. The post-build
 * HTML steps must edit those files, as stamp-locale-hrefs.mjs does: csp-meta.mjs (R10) and
 * home-font-hints.mjs (R12) wrote nothing there before, so their edits never reached a deployment.
 */
const LOCALES = ["en", "zh-hant", "zh-hans"];
const PATHS = ["", "/products/geo", "/contact", "/services"].flatMap((rest) => LOCALES.map((l) => `/${l}${rest}`));
const BUILD = "fixture-build";
// As the deployed Vercel HTML has it: the adapter serves assets from /_next/static/immutable/.
const SITE_HINT = '<link rel="preload" href="/_next/static/immutable/media/roboto_latin_wght_normal-s.p.156pbqg94im84.woff2" as="font" crossorigin="" type="font/woff2"/>';

const write = (file: string, text: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};
const hrefs = (pathname: string) => {
  const rest = pathname.split("/").filter(Boolean).slice(1).join("/");
  return LOCALES.map((l) => `/${l}${rest ? `/${rest}` : ""}`);
};
const page = (pathname: string) =>
  `<!doctype html><html><head><meta charSet="utf-8"/>${SITE_HINT}<script>document.documentElement.classList.add('js');</script></head><body>` +
  ["lang", "mm-lang"].map((c) => `<nav class="${c}">${hrefs(pathname).map((h) => `<a href="${h}">x</a>`).join("")}</nav>`).join("") +
  `<script>self.__next_f.push([1,"${pathname}"])</script></body></html>`;

function adapterFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "postbuild-adapter-"));
  write(path.join(root, ".next/BUILD_ID"), BUILD);
  // The home pages are also published as static copies, which must get the same edit.
  const overrides = { "en.html": { path: "en", contentType: "text/html; charset=utf-8" }, "zh-hant.html": { path: "zh-hant", contentType: "text/html; charset=utf-8" } };
  write(path.join(root, ".next/output/config.json"), JSON.stringify({ version: 3, routes: [{ handle: "filesystem" }, { src: `/_next/data/${BUILD}/(.*).json` }], overrides }));
  write(path.join(root, ".next/routes-manifest.json"), JSON.stringify({ basePath: "" }));
  write(path.join(root, ".next/prerender-manifest.json"), JSON.stringify({ version: 4, routes: Object.fromEntries(PATHS.map((p) => [p, { routeType: "page" }])), dynamicRoutes: {}, notFoundRoutes: [] }));
  for (const pathname of PATHS) {
    const rel = pathname.slice(1);
    write(path.join(root, ".next/output/functions", `${rel}.prerender-fallback.html`), page(pathname));
    write(path.join(root, ".next/output/functions", `${rel}.prerender-config.json`), JSON.stringify({ fallback: `${path.posix.basename(rel)}.prerender-fallback.html` }));
  }
  for (const rel of Object.keys(overrides)) write(path.join(root, ".next/output/static", rel), page(`/${rel.replace(/\.html$/, "")}`));
  write(path.join(root, ".next/server/app/.keep"), "");
  return root;
}

const run = (root: string, script: string, ...args: string[]) => spawnSync(process.execPath, [path.resolve(script), ...args], { cwd: root, encoding: "utf8" });
const read = (root: string, rel: string) => fs.readFileSync(path.join(root, ".next/output", rel), "utf8");

describe("post-build HTML steps on the adapter (Vercel) layout", () => {
  it("csp-meta writes the script policy into every adapter HTML file, including static copies", () => {
    const root = adapterFixture();
    expect(run(root, "scripts/v52/csp-meta.mjs", "--check").status).toBe(1);
    const result = run(root, "scripts/v52/csp-meta.mjs");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("wrote a script policy into 14 pages (adapter layout)");
    for (const rel of ["functions/en.prerender-fallback.html", "static/en.html", "functions/zh-hans/contact.prerender-fallback.html"]) {
      expect(read(root, rel)).toMatch(/<head><meta http-equiv="Content-Security-Policy" content="script-src 'self' 'sha256-[^"]+"\/>/);
    }
    const check = run(root, "scripts/v52/csp-meta.mjs", "--check");
    expect(check.status).toBe(0);
    expect(check.stdout).toContain("all 14 pages (adapter layout)");
  });

  it("csp-meta fails instead of writing nothing when no built HTML can be found", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "postbuild-empty-"));
    write(path.join(root, ".next/server/app/.keep"), "");
    write(path.join(root, ".next/prerender-manifest.json"), JSON.stringify({ version: 4, routes: {}, dynamicRoutes: {}, notFoundRoutes: [] }));
    expect(run(root, "scripts/v52/csp-meta.mjs").status).not.toBe(0);
  });

  it("home-font-hints edits the adapter files (fallback and static copy) and keeps zh-Hans", () => {
    const root = adapterFixture();
    const result = run(root, "scripts/v52/home-font-hints.mjs");
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    for (const rel of ["functions/en.prerender-fallback.html", "static/en.html", "functions/zh-hant.prerender-fallback.html", "static/zh-hant.html"]) {
      expect(read(root, rel)).not.toContain("roboto_latin");
    }
    expect(read(root, "functions/zh-hans.prerender-fallback.html")).toContain(SITE_HINT);
    expect(read(root, "functions/en/contact.prerender-fallback.html")).toContain(SITE_HINT);
    expect(run(root, "scripts/v52/home-font-hints.mjs", "--check").status).toBe(0);
  });

  it("home-font-hints --check fails while a home page still preloads the site Roboto", () => {
    const root = adapterFixture();
    const check = run(root, "scripts/v52/home-font-hints.mjs", "--check");
    expect(check.status).toBe(1);
    expect(check.stderr).toContain("/en (.next/output/functions/en.prerender-fallback.html) still preloads the site Roboto");
  });
});
