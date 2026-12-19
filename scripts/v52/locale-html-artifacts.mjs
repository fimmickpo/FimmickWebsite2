/**
 * Maps a finished Next build to the HTML files the locale gates must read.
 * A valid `.next/output/config.json` means the Vercel adapter finished, so
 * the deployable file comes from that output. Otherwise the plain
 * `.next/server/app` tree is used. Adapter mode never reads a leftover
 * legacy file when the final artifact is missing.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CHECKED_PAGES = [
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
/** v5.3 preview homes keep the approved prototype chrome, which has no v5.2 language nav. */
const V53_PREVIEW_HOMES = new Set(["/en", "/zh-hant"]);
const isV53PreviewHome = (pathname, html) => V53_PREVIEW_HOMES.has(pathname) && html.includes('class="v53-home"');

/**
 * Knowledge Hub articles with no genuinely English record. Their /en URL answers 308 back to zh-hant, so the
 * English language link goes to the English Knowledge Hub instead (lib/locale-switch-targets.ts).
 */
let articleIndexCache;
const articleIndex = () =>
  (articleIndexCache ??= JSON.parse(fs.readFileSync(fileURLToPath(new URL("../../content/legacy/article-index.json", import.meta.url)), "utf8")));
let noEnglishArticles;
function noEnglish(slug) {
  noEnglishArticles ??= new Set(articleIndex().filter((a) => a.locales?.en?.contentLanguage !== "en").map((a) => a.slug));
  return noEnglishArticles.has(slug);
}

/**
 * Knowledge Hub list pages per locale: the rule in lib/knowledge-paging.ts (listedIn, pageCountFor, 18 a
 * page), repeated here because this script runs without the TypeScript sources. A list page number a
 * locale does not reach answers 308 to its hub (next.config.ts), so the language link goes to the hub.
 */
const knowledgePages = {};
function knowledgePageCount(code) {
  const listed = (a) => (code === "en" ? a.locales?.en?.contentLanguage === "en" : code === "zh-hans" ? Boolean(a.locales?.["zh-hans"]) : Boolean(a.locales?.["zh-hant"] || a.locales?.en));
  return (knowledgePages[code] ??= Math.max(1, Math.ceil(articleIndex().filter(listed).length / 18)));
}

/** The language link for one locale: the same page, except the exception above. Shared with the CP1 nav gate. */
export function switchHref(code, rest) {
  const article = rest.match(/^\/knowledge-hub\/([^/]+)$/);
  if (code === "en" && article && noEnglish(decodeURIComponent(article[1]))) return "/en/knowledge-hub";
  const listPage = rest.match(/^\/knowledge-hub\/page\/(\d+)$/);
  if (listPage && Number(listPage[1]) > knowledgePageCount(code)) return `/${code}/knowledge-hub`;
  return `/${code}${rest === "/" ? "" : rest}`;
}
const ERROR_PATHS = new Set(["/_not-found", "/_global-error", "/404", "/500", "/_error"]);

export class ArtifactError extends Error {
  constructor(message) {
    super(message);
    this.name = "ArtifactError";
  }
}

function lstatOrNull(file) {
  try {
    return fs.lstatSync(file);
  } catch (error) {
    if (error && error.code === "ENOENT") return null;
    throw new ArtifactError(`bad artifact path: ${file}`);
  }
}

function isFuncComponent(name) {
  return name === ".func" || name.endsWith(".func");
}

function assertInside(root, file) {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(file);
  const inside = resolved === resolvedRoot || resolved.startsWith(`${resolvedRoot}${path.sep}`);
  if (!inside) throw new ArtifactError(`bad artifact path outside ${path.basename(resolvedRoot)}: ${file}`);
  if (resolved.split(path.sep).some(isFuncComponent)) throw new ArtifactError(`bad artifact path inside .func: ${file}`);
}

function assertNoSymlinkAncestors(root, file) {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(file);
  assertInside(resolvedRoot, resolved);
  let current = resolvedRoot;
  const rootStat = lstatOrNull(current);
  if (rootStat && rootStat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${current}`);
  const rest = path.relative(resolvedRoot, resolved);
  for (const part of rest.split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    const stat = lstatOrNull(current);
    if (!stat) return;
    if (stat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${current}`);
  }
}

function requireRegular(file, pathname, nextDir) {
  assertNoSymlinkAncestors(path.join(nextDir, "output"), file);
  const stat = lstatOrNull(file);
  if (!stat) {
    const legacy = legacyHtml(nextDir, pathname);
    const legacyStat = lstatOrNull(legacy);
    if (legacyStat && legacyStat.isFile()) {
      throw new ArtifactError(`stale legacy artifact ignored for ${pathname}; missing final ${file}`);
    }
    throw new ArtifactError(`missing final artifact for ${pathname}: ${file}`);
  }
  if (stat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${pathname}: ${file}`);
  if (!stat.isFile()) throw new ArtifactError(`bad artifact path for ${pathname}: ${file}`);
  return file;
}

function readJson(file, label) {
  const stat = lstatOrNull(file);
  if (!stat) throw new ArtifactError(`malformed adapter metadata: ${label} is missing`);
  if (stat.isSymbolicLink() || !stat.isFile()) throw new ArtifactError(`bad artifact path: ${label}`);
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    throw new ArtifactError(`malformed adapter config: ${label} is not valid JSON`);
  }
}

function roleFor(pathname) {
  if (ERROR_PATHS.has(pathname)) return "error";
  const first = pathname.split("/").filter(Boolean)[0];
  if (LOCALES.includes(first)) return "locale";
  return "other";
}

function isHtmlPage(_pathname, route) {
  return Boolean(route && route.routeType === "page");
}

function normalizeIndex(pathname, basePath) {
  if (pathname === basePath && basePath && basePath !== "/") return path.posix.join(basePath, "/index");
  if (pathname === "/") return "/index";
  return pathname;
}

function legacyHtml(nextDir, pathname) {
  if (pathname === "/") return path.join(nextDir, "server/app/index.html");
  return path.join(nextDir, "server/app", `${pathname.replace(/^\//, "")}.html`);
}

function pagePath(appDir, file) {
  const rel = path.relative(appDir, file).replace(/\\/g, "/");
  const without = rel.replace(/\.html$/, "");
  if (without.endsWith("/index")) {
    const trimmed = without.slice(0, -"/index".length);
    return trimmed ? `/${trimmed}` : "/";
  }
  return `/${without}`;
}

function walkLegacy(dir, appDir, records) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = lstatOrNull(full);
    if (!stat) continue;
    if (isFuncComponent(name)) throw new ArtifactError(`bad artifact path inside .func: ${full}`);
    if (stat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${name.endsWith(".html") ? pagePath(appDir, full) : full}: ${full}`);
    if (stat.isDirectory()) {
      walkLegacy(full, appDir, records);
    } else if (stat.isFile() && name.endsWith(".html")) {
      const pathname = pagePath(appDir, full);
      records.push({ pathname, role: roleFor(pathname), file: full, files: [full] });
    }
  }
}

function localePathnames(manifest) {
  const pathnames = [];
  for (const [pathname, route] of Object.entries(manifest.routes)) {
    if (isHtmlPage(pathname, route) && roleFor(pathname) === "locale") pathnames.push(pathname);
  }
  return pathnames;
}

function assertLocaleCoverage(records, expectedPathnames) {
  const got = new Set(records.filter((record) => record.role === "locale").map((record) => record.pathname));
  const expected = new Set(expectedPathnames);
  for (const pathname of expected) {
    if (!got.has(pathname)) throw new ArtifactError(`missing locale artifact for ${pathname}`);
  }
  for (const pathname of got) {
    if (!expected.has(pathname)) throw new ArtifactError(`truncated prerender metadata missing ${pathname}`);
  }
  if (got.size === 0) throw new ArtifactError("zero locale html artifacts");
  return got.size;
}

function resolveLegacy(nextDir) {
  const appDir = path.join(nextDir, "server/app");
  assertNoSymlinkAncestors(nextDir, appDir);
  const stat = lstatOrNull(appDir);
  if (!stat || !stat.isDirectory()) throw new ArtifactError("no build output at .next/server/app");
  const manifest = readJson(path.join(nextDir, "prerender-manifest.json"), "prerender-manifest.json");
  if (!manifest.routes || typeof manifest.routes !== "object" || Array.isArray(manifest.routes)) {
    throw new ArtifactError("malformed adapter metadata: prerender routes are missing");
  }
  const records = [];
  walkLegacy(appDir, appDir, records);
  const localeCount = assertLocaleCoverage(records, localePathnames(manifest));
  return { mode: "legacy", records, localeCount };
}

function htmlOverride(key, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (typeof value.contentType !== "string" || !value.contentType.startsWith("text/html")) return null;
  if (typeof value.path !== "string" || typeof key !== "string") {
    throw new ArtifactError("malformed adapter config: html override is incomplete");
  }
  let pathname = value.path.replace(/^\.\//, "");
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  const rel = key.replace(/^\.\//, "");
  if (!rel || rel.split("/").some((part) => part === ".." || isFuncComponent(part))) {
    throw new ArtifactError(`bad artifact path in override ${key}`);
  }
  return { pathname, rel };
}

function embeddedBuildIds(routes) {
  const ids = new Set();
  for (const route of routes) {
    if (!route || typeof route.src !== "string") continue;
    const match = route.src.match(/\/_next\/data\/([^/]+)\//);
    if (!match) continue;
    const segment = match[1].replace(/\\(.)/g, "$1");
    if (segment.includes("(") || segment.includes(")") || segment.includes("*")) continue;
    ids.add(segment);
  }
  return [...ids];
}

function assertCurrentBuild(nextDir, routes) {
  const ids = embeddedBuildIds(routes);
  const buildFile = path.join(nextDir, "BUILD_ID");
  const stat = lstatOrNull(buildFile);
  if (stat && stat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${buildFile}`);
  const current = stat && stat.isFile() ? fs.readFileSync(buildFile, "utf8").trim() : "";
  if (!ids.length) throw new ArtifactError(`missing concrete generation proof for build ${current || "missing"}`);
  if (!current || ids.some((id) => id !== current)) {
    throw new ArtifactError(`stale adapter output for build ${ids.join(", ")}; current build is ${current || "missing"}`);
  }
}

function fallbackRelative(pathname, basePath) {
  return `${normalizeIndex(pathname, basePath).replace(/^\//, "")}.prerender-fallback.html`;
}

function walkFallbackHtml(functionsDir) {
  const found = [];
  const rootStat = lstatOrNull(functionsDir);
  if (!rootStat) return found;
  if (rootStat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${functionsDir}`);
  const pending = [functionsDir];
  while (pending.length) {
    const dir = pending.pop();
    for (const name of fs.readdirSync(dir)) {
      if (isFuncComponent(name)) continue;
      const full = path.join(dir, name);
      const stat = lstatOrNull(full);
      if (!stat) continue;
      if (stat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${full}`);
      if (stat.isDirectory()) pending.push(full);
      else if (stat.isFile() && name.endsWith(".prerender-fallback.html")) found.push(full);
    }
  }
  return found;
}

function staticOverrides(config, nextDir) {
  const staticDir = path.join(nextDir, "output/static");
  const ordered = [];
  for (const [key, value] of Object.entries(config.overrides)) {
    const override = htmlOverride(key, value);
    if (!override) continue;
    ordered.push({ pathname: override.pathname, file: path.join(staticDir, override.rel) });
  }
  for (const item of ordered) requireRegular(item.file, item.pathname, nextDir);
  const grouped = new Map();
  for (const item of ordered) {
    const files = grouped.get(item.pathname) ?? [];
    files.push(item.file);
    grouped.set(item.pathname, files);
  }
  for (const [pathname, files] of grouped) {
    const first = fs.readFileSync(files[0]);
    for (const file of files.slice(1)) {
      if (!first.equals(fs.readFileSync(file))) throw new ArtifactError(`ambiguous html artifacts for ${pathname}`);
    }
  }
  return grouped;
}

function resolveAdapter(nextDir, configFile) {
  const config = readJson(configFile, ".next/output/config.json");
  if (!config || typeof config !== "object" || Array.isArray(config) || config.version !== 3 || !Array.isArray(config.routes) || !config.overrides || typeof config.overrides !== "object" || Array.isArray(config.overrides)) {
    throw new ArtifactError("malformed adapter config: expected version 3, routes, and overrides");
  }
  assertCurrentBuild(nextDir, config.routes);
  const manifest = readJson(path.join(nextDir, "prerender-manifest.json"), "prerender-manifest.json");
  if (!manifest.routes || typeof manifest.routes !== "object" || Array.isArray(manifest.routes)) {
    throw new ArtifactError("malformed adapter metadata: prerender routes are missing");
  }
  let basePath = "";
  const routesManifestFile = path.join(nextDir, "routes-manifest.json");
  if (lstatOrNull(routesManifestFile)) {
    assertNoSymlinkAncestors(nextDir, routesManifestFile);
    const routesManifest = readJson(routesManifestFile, "routes-manifest.json");
    if (typeof routesManifest.basePath === "string") basePath = routesManifest.basePath;
  }
  const functionsDir = path.join(nextDir, "output/functions");
  const overrides = staticOverrides(config, nextDir);
  const expectedRels = new Set();
  const byPath = new Map();
  for (const [pathname, route] of Object.entries(manifest.routes)) {
    if (!isHtmlPage(pathname, route)) continue;
    const rel = fallbackRelative(pathname, basePath);
    expectedRels.add(rel);
    const file = path.join(functionsDir, rel);
    const configPath = path.join(functionsDir, `${rel.slice(0, -".prerender-fallback.html".length)}.prerender-config.json`);
    const configStat = lstatOrNull(configPath);
    const fileStat = lstatOrNull(file);
    const staticFiles = overrides.get(pathname) ?? [];
    if (!configStat && !fileStat && staticFiles.length) {
      byPath.set(pathname, { pathname, role: roleFor(pathname), file: staticFiles[0], files: [...staticFiles] });
      overrides.delete(pathname);
      continue;
    }
    if (!configStat && !fileStat && roleFor(pathname) !== "locale") continue;
    if (!configStat) {
      requireRegular(file, pathname, nextDir);
      throw new ArtifactError(`missing final artifact for ${pathname}: ${configPath}`);
    }
    if (configStat.isSymbolicLink() || !configStat.isFile()) throw new ArtifactError(`symlink artifact for ${pathname}: ${configPath}`);
    assertNoSymlinkAncestors(functionsDir, configPath);
    const prerenderConfig = readJson(configPath, `${pathname} prerender-config.json`);
    if (typeof prerenderConfig.fallback !== "string" || prerenderConfig.fallback.split("/").some(isFuncComponent)) {
      throw new ArtifactError(`malformed adapter metadata for ${pathname}`);
    }
    const pointed = path.resolve(path.dirname(configPath), prerenderConfig.fallback);
    if (pointed !== path.resolve(file)) throw new ArtifactError(`ambiguous html artifacts for ${pathname}`);
    requireRegular(file, pathname, nextDir);
    const files = [file];
    for (const staticFile of staticFiles) {
      if (!fs.readFileSync(file).equals(fs.readFileSync(staticFile))) {
        throw new ArtifactError(`ambiguous html artifacts for ${pathname}`);
      }
      files.push(staticFile);
    }
    if (staticFiles.length) overrides.delete(pathname);
    byPath.set(pathname, { pathname, role: roleFor(pathname), file, files });
  }
  for (const [pathname, files] of overrides) {
    if (byPath.has(pathname)) throw new ArtifactError(`ambiguous html artifacts for ${pathname}`);
    byPath.set(pathname, { pathname, role: roleFor(pathname), file: files[0], files: [...files] });
  }
  for (const file of walkFallbackHtml(functionsDir)) {
    const rel = path.relative(functionsDir, file).split(path.sep).join("/");
    if (!expectedRels.has(rel)) throw new ArtifactError(`truncated adapter metadata does not list final ${rel}`);
  }
  const records = [...byPath.values()];
  const localeCount = assertLocaleCoverage(records, localePathnames(manifest));
  return { mode: "adapter", records, localeCount };
}

export function resolveHtmlArtifacts(cwd) {
  const nextDir = path.join(cwd, ".next");
  const nextStat = lstatOrNull(nextDir);
  if (nextStat && nextStat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${nextDir}`);
  const outputDir = path.join(nextDir, "output");
  const outputStat = lstatOrNull(outputDir);
  if (outputStat && outputStat.isSymbolicLink()) throw new ArtifactError(`symlink artifact for ${outputDir}`);
  const configFile = path.join(outputDir, "config.json");
  const configStat = lstatOrNull(configFile);
  if (!configStat) {
    if (outputStat) throw new ArtifactError("incomplete adapter output: .next/output/config.json is missing");
    return resolveLegacy(nextDir);
  }
  if (configStat.isSymbolicLink() || !configStat.isFile()) throw new ArtifactError("bad artifact path: .next/output/config.json");
  assertNoSymlinkAncestors(nextDir, configFile);
  return resolveAdapter(nextDir, configFile);
}

export function expectedHrefs(pathname) {
  const rest = pathname.split("/").filter(Boolean).slice(1).join("/");
  return LOCALES.map((code) => switchHref(code, `/${rest}`));
}

export function navBlock(html, className) {
  const start = html.indexOf(`<nav class="${className}"`);
  if (start < 0) return null;
  const end = html.indexOf("</nav>", start);
  return end < 0 ? null : html.slice(start, end + "</nav>".length);
}

export function rawHrefs(block) {
  return [...block.matchAll(/<a [^>]*href="([^"]+)"/g)].map((match) => match[1]);
}

function decodedHrefs(block) {
  return rawHrefs(block).map((href) => {
    try {
      return decodeURIComponent(href);
    } catch {
      return href;
    }
  });
}

export function generatedNav(className, pathname) {
  const short = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };
  const lang = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
  const parts = pathname.split("/").filter(Boolean);
  const locale = LOCALES.includes(parts[0]) ? parts[0] : "en";
  const rest = `/${parts.slice(1).join("/")}`;
  const links = LOCALES.map((code) => {
    const href = switchHref(code, rest);
    const current = code === locale ? ' aria-current="true"' : "";
    return `<a href="${href}" lang="${lang[code]}" hreflang="${lang[code]}"${current}>${short[code]}</a>`;
  }).join("");
  return `<nav class="${className}" aria-label="Language">${links}</nav>`;
}

function stampHtml(html, pathname) {
  let next = html;
  for (const className of ["lang", "mm-lang"]) {
    const pattern = new RegExp(`<nav class="${className}"[\\s\\S]*?<\\/nav>`);
    const existing = next.match(pattern);
    const generated = generatedNav(className, pathname);
    if (!existing || decodedHrefs(existing[0]).join(" ") === decodedHrefs(generated).join(" ")) continue;
    next = next.replace(pattern, generated);
  }
  return next;
}

export function assertUnstampedLocaleNav(cwd) {
  const resolved = resolveHtmlArtifacts(cwd);
  const byPath = new Map(resolved.records.map((record) => [record.pathname, record]));
  const failures = [];
  for (const [rel, route] of CHECKED_PAGES) {
    const record = byPath.get(route);
    if (!record) {
      failures.push(`${rel} missing`);
      continue;
    }
    const html = fs.readFileSync(record.files[0], "utf8");
    if (isV53PreviewHome(route, html)) continue;
    const expected = expectedHrefs(route);
    for (const className of ["lang", "mm-lang"]) {
      const block = navBlock(html, className);
      const got = block ? rawHrefs(block) : [];
      if (got.join(" ") !== expected.join(" ")) failures.push(`${rel} ${className}: ${got.join(" ") || "missing"} != ${expected.join(" ")}`);
    }
  }
  return failures;
}

export function stampLocaleHrefs(cwd) {
  const resolved = resolveHtmlArtifacts(cwd);
  let changed = 0;
  for (const record of resolved.records) {
    if (record.role !== "locale") continue;
    const html = fs.readFileSync(record.files[0], "utf8");
    if (isV53PreviewHome(record.pathname, html)) continue;
    for (const className of ["lang", "mm-lang"]) {
      if (!navBlock(html, className)) throw new ArtifactError(`missing nav for ${record.pathname} ${className}`);
    }
    const stamped = stampHtml(html, record.pathname);
    if (stamped === html) continue;
    for (const file of record.files) {
      fs.writeFileSync(file, stamped);
      const again = fs.readFileSync(file, "utf8");
      if (again !== stamped) throw new ArtifactError(`revalidation failed for ${record.pathname}`);
      for (const className of ["lang", "mm-lang"]) {
        const block = navBlock(again, className);
        const expected = rawHrefs(generatedNav(className, record.pathname)).join(" ");
        if (!block || rawHrefs(block).join(" ") !== expected) {
          throw new ArtifactError(`revalidation failed for ${record.pathname} ${className}`);
        }
      }
    }
    changed += 1;
  }
  return {
    changed,
    localeCount: resolved.localeCount,
    classified: resolved.records.filter((record) => record.role !== "locale").length,
  };
}
