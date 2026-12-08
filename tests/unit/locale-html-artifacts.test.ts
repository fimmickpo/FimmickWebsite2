import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const PAGES: [string, string][] = [
  ["en.html", "/en"],
  ["zh-hant.html", "/zh-hant"],
  ["zh-hans.html", "/zh-hans"],
  ["en/products/geo.html", "/en/products/geo"],
  ["zh-hant/products/geo.html", "/zh-hant/products/geo"],
  ["zh-hans/products/geo.html", "/zh-hans/products/geo"],
  ["en/contact.html", "/en/contact"],
  ["zh-hant/contact.html", "/zh-hant/contact"],
  ["zh-hans/contact.html", "/zh-hans/contact"],
  ["en/services.html", "/en/services"],
  ["zh-hant/services.html", "/zh-hant/services"],
  ["zh-hans/services.html", "/zh-hans/services"],
];

const LOCALES = ["en", "zh-hant", "zh-hans"];

/** Windows creates symlinks only with Developer Mode or admin rights; elsewhere (CI) the symlink cases always run. */
const canSymlink = (() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "symlink-probe-"));
  try {
    fs.writeFileSync(path.join(dir, "a"), "");
    fs.symlinkSync(path.join(dir, "a"), path.join(dir, "b"));
    return true;
  } catch {
    return false;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
})();
const itSymlink = it.skipIf(!canSymlink);

function expectedHrefs(pathname: string): string[] {
  const rest = pathname.split("/").filter(Boolean).slice(1).join("/");
  return LOCALES.map((code) => `/${code}${rest ? `/${rest}` : ""}`);
}

function navBlock(className: string, hrefs: string[]): string {
  return `<nav class="${className}">${hrefs.map((href) => `<a href="${href}">x</a>`).join("")}</nav>`;
}

function pageHtml(pathname: string, desktop: string[] | null = expectedHrefs(pathname), mobile: string[] | null = expectedHrefs(pathname)): string {
  return `<!doctype html><html><body>${desktop ? navBlock("lang", desktop) : ""}${mobile ? navBlock("mm-lang", mobile) : ""}</body></html>`;
}

function writeFile(file: string, contents: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
}

function manifest(routes: Record<string, { routeType?: string }>): string {
  const full: Record<string, { routeType: string }> = {};
  for (const [pathname, route] of Object.entries(routes)) {
    full[pathname] = { routeType: route.routeType ?? "page" };
  }
  return JSON.stringify({ version: 4, routes: full, dynamicRoutes: {}, notFoundRoutes: [] });
}

function fallbackRel(pathname: string): string {
  const normalized = pathname === "/" ? "/index" : pathname;
  return `${normalized.replace(/^\//, "")}.prerender-fallback.html`;
}

function writePrerender(root: string, pathname: string, html: string): string {
  const rel = fallbackRel(pathname);
  const file = path.join(root, ".next/output/functions", rel);
  writeFile(file, html);
  const configName = rel.replace(/\.prerender-fallback\.html$/, ".prerender-config.json");
  writeFile(path.join(root, ".next/output/functions", configName), JSON.stringify({
    fallback: path.posix.basename(rel),
  }));
  return file;
}

const FIXTURE_BUILD = "fixture-build";

function writeAdapterFixture(root: string, pages: Map<string, string>, extra: { overrides?: Record<string, unknown>; staticFiles?: Record<string, string> } = {}): void {
  writeFile(path.join(root, ".next/BUILD_ID"), FIXTURE_BUILD);
  writeFile(path.join(root, ".next/output/config.json"), JSON.stringify({
    version: 3,
    routes: [{ handle: "filesystem" }, { src: `/_next/data/${FIXTURE_BUILD}/(.*).json` }],
    overrides: extra.overrides ?? {},
  }));
  writeFile(path.join(root, ".next/routes-manifest.json"), JSON.stringify({ basePath: "" }));
  const routes: Record<string, { routeType?: string }> = {};
  for (const pathname of pages.keys()) routes[pathname] = { routeType: "page" };
  writeFile(path.join(root, ".next/prerender-manifest.json"), manifest(routes));
  for (const [pathname, html] of pages) writePrerender(root, pathname, html);
  for (const [rel, html] of Object.entries(extra.staticFiles ?? {})) {
    writeFile(path.join(root, ".next/output/static", rel), html);
  }
}

function twelve(htmlFor: (pathname: string) => string = pageHtml): Map<string, string> {
  return new Map(PAGES.map(([, pathname]) => [pathname, htmlFor(pathname)]));
}

function tempRoot(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "locale-html-"));
}

function writePrerenderManifest(root: string, pathnames: string[]): void {
  const routes: Record<string, { routeType: string }> = {};
  for (const pathname of pathnames) routes[pathname] = { routeType: "page" };
  writeFile(path.join(root, ".next/prerender-manifest.json"), manifest(routes));
}

function writeLegacyFixture(root: string, pages: [string, string][] = PAGES): void {
  for (const [rel, pathname] of pages) writeFile(path.join(root, ".next/server/app", rel), pageHtml(pathname));
  writePrerenderManifest(root, pages.map(([, pathname]) => pathname));
}

function runScript(root: string, script: string) {
  return spawnSync(process.execPath, [path.resolve(script)], { cwd: root, encoding: "utf8" });
}

describe("locale html artifact scripts", () => {
  it("checks the 12 adapter fallback files instead of the empty legacy directory", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    writeFile(path.join(root, ".next/server/app/.keep"), "");
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("unstamped locale nav passed for 12 pages");
  });

  it("reads the 16.3.6 adapter fallback when a legacy server/app copy is also present", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    for (const [rel] of PAGES) writeFile(path.join(root, ".next/server/app", rel), pageHtml("/en", ["/wrong"]));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).toBe(0);
  });

  it("keeps the plain Next server/app layout when no adapter config exists", () => {
    const root = tempRoot();
    writeLegacyFixture(root);
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("passed for 12 pages");
  });

  it("fails when one of the 12 final files is missing and does not read a stale legacy copy", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    fs.unlinkSync(path.join(root, ".next/output/functions/en/products/geo.prerender-fallback.html"));
    writeFile(path.join(root, ".next/server/app/en/products/geo.html"), pageHtml("/en/products/geo"));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/products\/geo/);
    expect(`${result.stderr}${result.stdout}`).toMatch(/stale legacy/i);
  });

  it("fails when a locale route has neither a final file nor prerender metadata", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    fs.unlinkSync(path.join(root, ".next/output/functions/en/products/geo.prerender-fallback.html"));
    fs.unlinkSync(path.join(root, ".next/output/functions/en/products/geo.prerender-config.json"));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/products\/geo/);
  });

  it("fails when a desktop or mobile nav is wrong or missing", () => {
    const root = tempRoot();
    const pages = twelve((pathname) => pathname === "/zh-hans/contact"
      ? pageHtml(pathname, ["/zh-hans/contact"], null)
      : pageHtml(pathname));
    writeAdapterFixture(root, pages);
    const missing = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(missing.status).not.toBe(0);
    expect(missing.stderr).toContain("zh-hans/contact.html mm-lang");

    const wrongRoot = tempRoot();
    const wrongPages = twelve((pathname) => pathname === "/en"
      ? pageHtml(pathname, ["/zh-hant", "/en", "/zh-hans"])
      : pageHtml(pathname));
    writeAdapterFixture(wrongRoot, wrongPages);
    const wrong = runScript(wrongRoot, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(wrong.status).not.toBe(0);
    expect(wrong.stderr).toContain("en.html lang:");
  });

  itSymlink("fails closed on zero locale html, malformed config, ambiguity, and symlink artifacts", async () => {
    const zero = tempRoot();
    writeAdapterFixture(zero, new Map([["/_not-found", pageHtml("/en")]]));
    const zeroResult = runScript(zero, "scripts/v52/stamp-locale-hrefs.mjs");
    expect(zeroResult.status).not.toBe(0);
    expect(zeroResult.stderr).toMatch(/zero locale/i);

    const malformed = tempRoot();
    for (const [rel, pathname] of PAGES) writeFile(path.join(malformed, ".next/server/app", rel), pageHtml(pathname));
    writeFile(path.join(malformed, ".next/output/config.json"), "{");
    const malformedResult = runScript(malformed, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(malformedResult.status).not.toBe(0);
    expect(malformedResult.stderr).toMatch(/malformed/i);

    const ambiguous = tempRoot();
    const pages = twelve();
    writeAdapterFixture(ambiguous, pages, {
      overrides: { "en.html": { path: "en", contentType: "text/html; charset=utf-8" } },
      staticFiles: { "en.html": pageHtml("/en", ["/nope"]) },
    });
    const ambiguousResult = runScript(ambiguous, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(ambiguousResult.status).not.toBe(0);
    expect(ambiguousResult.stderr).toMatch(/ambiguous/i);

    const linked = tempRoot();
    writeAdapterFixture(linked, twelve());
    const target = path.join(linked, ".next/output/functions/en.prerender-fallback.html");
    const moved = path.join(linked, "elsewhere.html");
    fs.renameSync(target, moved);
    fs.symlinkSync(moved, target);
    const linkedResult = runScript(linked, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(linkedResult.status).not.toBe(0);
    expect(linkedResult.stderr).toMatch(/symlink/i);
  });

  it("resolves encoded and nested pathnames from metadata and ignores .func trees", async () => {
    const { resolveHtmlArtifacts } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const root = tempRoot();
    const pages = twelve();
    pages.set("/en/caf%C3%A9", pageHtml("/en/caf%C3%A9"));
    writeAdapterFixture(root, pages);
    writeFile(path.join(root, ".next/output/functions/en.func/index.html"), pageHtml("/en", ["/wrong"]));
    const resolved = resolveHtmlArtifacts(root);
    const encoded = resolved.records.find((record) => record.pathname === "/en/caf%C3%A9");
    expect(encoded?.file).toBe(path.join(root, ".next/output/functions/en/caf%C3%A9.prerender-fallback.html"));
    expect(encoded?.role).toBe("locale");
    const stamp = runScript(root, "scripts/v52/stamp-locale-hrefs.mjs");
    expect(stamp.status).toBe(0);
    expect(fs.readFileSync(path.join(root, ".next/output/functions/en.func/index.html"), "utf8")).toContain('href="/wrong"');
  });

  it("classifies error html and does not count it as a locale page", async () => {
    const { resolveHtmlArtifacts } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const root = tempRoot();
    const pages = twelve();
    pages.set("/_not-found", "<!doctype html><html><body>missing</body></html>");
    pages.set("/_global-error", "<!doctype html><html><body>error</body></html>");
    writeAdapterFixture(root, pages);
    const resolved = resolveHtmlArtifacts(root);
    expect(resolved.records.filter((record) => record.role === "locale")).toHaveLength(12);
    expect(resolved.records.filter((record) => record.role === "error").map((record) => record.pathname).sort()).toEqual(["/_global-error", "/_not-found"]);
  });

  it("repairs the final artifact only after a failing assert, then revalidates the changed bytes", () => {
    const root = tempRoot();
    const pages = twelve((pathname) => pathname === "/en/services"
      ? pageHtml(pathname, ["/en", "/zh-hant", "/zh-hans"])
      : pageHtml(pathname));
    writeAdapterFixture(root, pages);
    const before = fs.readFileSync(path.join(root, ".next/output/functions/en/services.prerender-fallback.html"));
    const assertBefore = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(assertBefore.status).not.toBe(0);
    const stamp = runScript(root, "scripts/v52/stamp-locale-hrefs.mjs");
    expect(stamp.status).toBe(0);
    expect(stamp.stdout).toContain("stamped language links in 1 of 12 locale html files");
    const after = fs.readFileSync(path.join(root, ".next/output/functions/en/services.prerender-fallback.html"));
    expect(Buffer.compare(before, after)).not.toBe(0);
    expect(after.toString("utf8")).toContain('href="/en/services"');
    expect(after.toString("utf8")).toContain('href="/zh-hant/services"');
    expect(after.toString("utf8")).toContain('href="/zh-hans/services"');
    const assertAfter = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(assertAfter.status).toBe(0);
  });

  it("accepts a not-found route that the adapter published only as static 404", async () => {
    const { resolveHtmlArtifacts } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const root = tempRoot();
    writeAdapterFixture(root, twelve(), {
      overrides: { "404.html": { path: "404", contentType: "text/html; charset=utf-8" } },
      staticFiles: { "404.html": "<!doctype html><html><body>missing</body></html>" },
    });
    const manifestPath = path.join(root, ".next/prerender-manifest.json");
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    parsed.routes["/_not-found"] = { routeType: "page" };
    writeFile(manifestPath, JSON.stringify(parsed));
    const resolved = resolveHtmlArtifacts(root);
    expect(resolved.localeCount).toBe(12);
    expect(resolved.records.some((record) => record.pathname === "/_not-found")).toBe(false);
    expect(resolved.records.find((record) => record.pathname === "/404")?.role).toBe("error");
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).toBe(0);
  });

  it("uses a static override pathname and matches identical duplicate error copies", async () => {
    const { resolveHtmlArtifacts } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const root = tempRoot();
    const html = "<!doctype html><html><body>missing</body></html>";
    writeAdapterFixture(root, twelve(), {
      overrides: { "_not-found.html": { path: "_not-found", contentType: "text/html; charset=utf-8" } },
      staticFiles: { "_not-found.html": html },
    });
    writePrerender(root, "/_not-found", html);
    const manifestPath = path.join(root, ".next/prerender-manifest.json");
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    parsed.routes["/_not-found"] = { routeType: "page" };
    writeFile(manifestPath, JSON.stringify(parsed));
    const resolved = resolveHtmlArtifacts(root);
    const error = resolved.records.find((record) => record.pathname === "/_not-found");
    expect(error?.role).toBe("error");
    expect(error?.files).toHaveLength(2);
  });

  it("fails when adapter metadata omits a non-sample final locale file", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    writePrerender(root, "/en/about", pageHtml("/en/about"));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/truncated/i);
    expect(`${result.stderr}${result.stdout}`).toMatch(/about/);
  });

  it("fails when plain metadata omits a non-sample locale file", () => {
    const root = tempRoot();
    writeLegacyFixture(root);
    writeFile(path.join(root, ".next/server/app/en/about.html"), pageHtml("/en/about"));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/truncated/i);
    expect(`${result.stderr}${result.stdout}`).toMatch(/about/);
  });

  it("fails when a non-sample locale page listed in metadata has no file", () => {
    const adapter = tempRoot();
    const pages = twelve();
    pages.set("/en/about", pageHtml("/en/about"));
    writeAdapterFixture(adapter, pages);
    fs.unlinkSync(path.join(adapter, ".next/output/functions/en/about.prerender-fallback.html"));
    fs.unlinkSync(path.join(adapter, ".next/output/functions/en/about.prerender-config.json"));
    const adapterResult = runScript(adapter, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(adapterResult.status).not.toBe(0);
    expect(`${adapterResult.stderr}${adapterResult.stdout}`).toMatch(/about/);

    const legacy = tempRoot();
    writeLegacyFixture(legacy);
    const parsed = JSON.parse(fs.readFileSync(path.join(legacy, ".next/prerender-manifest.json"), "utf8"));
    parsed.routes["/en/about"] = { routeType: "page" };
    writeFile(path.join(legacy, ".next/prerender-manifest.json"), JSON.stringify(parsed));
    const legacyResult = runScript(legacy, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(legacyResult.status).not.toBe(0);
    expect(`${legacyResult.stderr}${legacyResult.stdout}`).toMatch(/about/);
  });

  itSymlink("rejects an ancestor symlink even when the leaf file is regular", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    const output = path.join(root, ".next/output");
    const moved = path.join(root, "outside-output");
    fs.renameSync(output, moved);
    fs.symlinkSync(moved, output);
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/symlink/i);
  });

  it("rejects a mapped locale path that enters a name.func directory", () => {
    const root = tempRoot();
    const pages = twelve();
    pages.set("/en/widget.func/item", pageHtml("/en/widget.func/item"));
    writeAdapterFixture(root, pages);
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/\.func/);
  });

  it("rejects adapter output whose embedded build id is not the current BUILD_ID", () => {
    const stale = tempRoot();
    writeAdapterFixture(stale, twelve());
    writeFile(path.join(stale, ".next/BUILD_ID"), "currentbuildid");
    const configPath = path.join(stale, ".next/output/config.json");
    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    config.routes.push({ src: "/_next/data/oldbuildid/(.*).json" });
    writeFile(configPath, JSON.stringify(config));
    const staleResult = runScript(stale, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(staleResult.status).not.toBe(0);
    expect(`${staleResult.stderr}${staleResult.stdout}`).toMatch(/stale/i);

    const fresh = tempRoot();
    writeAdapterFixture(fresh, twelve());
    writeFile(path.join(fresh, ".next/BUILD_ID"), "currentbuildid");
    const freshConfigPath = path.join(fresh, ".next/output/config.json");
    const freshConfig = JSON.parse(fs.readFileSync(freshConfigPath, "utf8"));
    freshConfig.routes = [{ handle: "filesystem" }, { src: "/_next/data/currentbuildid/(.*).json" }];
    writeFile(freshConfigPath, JSON.stringify(freshConfig));
    const freshResult = runScript(fresh, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(freshResult.status).toBe(0);
  });

  it("resolves a locale page that metadata publishes only as a static override", async () => {
    const { resolveHtmlArtifacts } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const root = tempRoot();
    writeAdapterFixture(root, twelve(), {
      overrides: { "en/from-static.html": { path: "en/from-static", contentType: "text/html; charset=utf-8" } },
      staticFiles: { "en/from-static.html": pageHtml("/en/from-static") },
    });
    const manifestPath = path.join(root, ".next/prerender-manifest.json");
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    parsed.routes["/en/from-static"] = { routeType: "page" };
    writeFile(manifestPath, JSON.stringify(parsed));
    const resolved = resolveHtmlArtifacts(root);
    const record = resolved.records.find((item) => item.pathname === "/en/from-static");
    expect(record?.role).toBe("locale");
    expect(record?.file).toBe(path.join(root, ".next/output/static/en/from-static.html"));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).toBe(0);
  });

  it("fails stamp when a non-sample locale page is missing a required nav", () => {
    const root = tempRoot();
    const pages = twelve();
    pages.set("/en/about", pageHtml("/en/about", expectedHrefs("/en/about"), null));
    writeAdapterFixture(root, pages);
    const asserted = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(asserted.status).toBe(0);
    const stamp = runScript(root, "scripts/v52/stamp-locale-hrefs.mjs");
    expect(stamp.status).not.toBe(0);
    expect(`${stamp.stderr}${stamp.stdout}`).toMatch(/missing nav/i);
    expect(`${stamp.stderr}${stamp.stdout}`).toMatch(/about/);
  });

  it("keeps a dotted locale slug when prerender metadata says it is a page", async () => {
    const { resolveHtmlArtifacts } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const root = tempRoot();
    const pages = twelve();
    pages.set("/en/my.slug", pageHtml("/en/my.slug"));
    writeAdapterFixture(root, pages);
    const resolved = resolveHtmlArtifacts(root);
    const record = resolved.records.find((item) => item.pathname === "/en/my.slug");
    expect(record?.role).toBe("locale");
    expect(resolved.localeCount).toBe(13);
  });

  it("fails closed when adapter output has no concrete generation proof", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    writeFile(path.join(root, ".next/BUILD_ID"), "NEW");
    const configPath = path.join(root, ".next/output/config.json");
    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    config.routes = [{ handle: "filesystem" }];
    writeFile(configPath, JSON.stringify(config));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/generation proof/i);
  });

  it("does not use legacy HTML when adapter output is missing its config", () => {
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    for (const [rel, pathname] of PAGES) writeFile(path.join(root, ".next/server/app", rel), pageHtml(pathname));
    fs.unlinkSync(path.join(root, ".next/output/config.json"));
    const result = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/incomplete adapter output/i);
  });

  itSymlink("rejects a duplicate static override symlink before reading it", async () => {
    const { assertUnstampedLocaleNav } = await import("../../scripts/v52/locale-html-artifacts.mjs");
    const root = tempRoot();
    writeAdapterFixture(root, twelve());
    const outside = path.join(root, "benign-outside.html");
    const first = path.join(root, ".next/output/static/first.html");
    writeFile(outside, pageHtml("/en"));
    fs.mkdirSync(path.dirname(first), { recursive: true });
    fs.symlinkSync(outside, first);
    writeFile(path.join(root, ".next/output/static/second.html"), pageHtml("/en"));
    const configPath = path.join(root, ".next/output/config.json");
    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    config.overrides = {
      "first.html": { path: "en", contentType: "text/html" },
      "second.html": { path: "en", contentType: "text/html" },
    };
    writeFile(configPath, JSON.stringify(config));
    const orig = fs.readFileSync;
    let followed = 0;
    fs.readFileSync = ((file: fs.PathOrFileDescriptor, ...args: unknown[]) => {
      if (String(file) === first) followed += 1;
      return orig.call(fs, file, ...(args as [BufferEncoding?]));
    }) as typeof fs.readFileSync;
    try {
      expect(() => assertUnstampedLocaleNav(root)).toThrow(/symlink/i);
      expect(followed).toBe(0);
    } finally {
      fs.readFileSync = orig;
    }
  });

  it("repairs the fallback and every identical static copy of a non-sample page", () => {
    const root = tempRoot();
    const wrong = pageHtml("/en/about", ["/en", "/zh-hant", "/zh-hans"]);
    const pages = twelve();
    pages.set("/en/about", wrong);
    writeAdapterFixture(root, pages, {
      overrides: {
        "first.html": { path: "en/about", contentType: "text/html" },
        "second.html": { path: "en/about", contentType: "text/html" },
      },
      staticFiles: { "first.html": wrong, "second.html": wrong },
    });
    const asserted = runScript(root, "scripts/v52/assert-unstamped-locale-nav.mjs");
    expect(asserted.status).toBe(0);
    const stamp = runScript(root, "scripts/v52/stamp-locale-hrefs.mjs");
    expect(stamp.status).toBe(0);
    const copies = [
      ".next/output/functions/en/about.prerender-fallback.html",
      ".next/output/static/first.html",
      ".next/output/static/second.html",
    ];
    for (const rel of copies) {
      const html = fs.readFileSync(path.join(root, rel), "utf8");
      expect(html).toContain('href="/en/about"');
      expect(html).toContain('href="/zh-hant/about"');
      expect(html).toContain('href="/zh-hans/about"');
      expect(html).not.toBe(wrong);
    }
  });
});
