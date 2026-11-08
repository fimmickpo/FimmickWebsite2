import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const extensions = [".ts", ".tsx", ".mjs", ".js", ".cjs", ".json"];
const importPattern = /(?:import|export)\s+(?:type\s+)?(?:[^'"\n]*?\sfrom\s+)?["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g;

function resolveImport(fromFile, spec) {
  if (!spec.startsWith(".") && !spec.startsWith("@/")) return null;
  const base = spec.startsWith("@/") ? join(root, spec.slice(2)) : resolve(dirname(fromFile), spec);
  const candidates = [base, ...extensions.flatMap((ext) => [base + ext, join(base, `index${ext}`)])];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

function sourceTextViolations(file, text) {
  const violations = [];
  if (file === "lib/v52/catalog.ts" || file.endsWith("content/v52/catalog.json")) violations.push(`${file} is the runtime catalog`);
  if (text.includes("content/v52/catalog.json")) violations.push(`${file} mentions content/v52/catalog.json`);
  if (text.includes('from "@/lib/v52/catalog"') || text.includes("from '@/lib/v52/catalog'")) violations.push(`${file} imports the catalog loader`);
  if (text.includes("readFileSync")) violations.push(`${file} contains readFileSync`);
  if (text.includes("node:fs") || text.includes('from "fs"') || text.includes("from 'fs'") || text.includes('require("fs")') || text.includes("require('fs')")) {
    violations.push(`${file} contains a node fs import`);
  }
  return violations;
}

export function sourceClosure(entries) {
  const seen = new Set();
  const missing = [];
  const queue = entries.map((entry) => join(root, entry));
  while (queue.length) {
    const file = queue.pop();
    if (!file || seen.has(file)) continue;
    seen.add(file);
    if (!existsSync(file) || file.endsWith(".json")) {
      if (!existsSync(file)) missing.push(file);
      continue;
    }
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(importPattern)) {
      const spec = match[1] || match[2];
      const next = resolveImport(file, spec);
      if (next) queue.push(next);
      else if (spec.startsWith(".") || spec.startsWith("@/")) missing.push(`${file} -> ${spec}`);
    }
  }
  const files = [...seen].map((file) => file.slice(root.length + 1)).sort();
  const violations = [];
  for (const file of files) {
    violations.push(...sourceTextViolations(file, readFileSync(join(root, file), "utf8")));
  }
  return { files, missing, violations };
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, acc);
    else if (/\.(js|mjs|cjs|json)$/.test(name)) acc.push(path);
  }
  return acc;
}

/** Next instrumentation and unrendered-segment diagnostics, not a catalog read. */
export function cwdSites(text) {
  const sites = [];
  for (const match of text.matchAll(/process\.cwd\(\)/g)) {
    const at = match.index ?? 0;
    const around = text.slice(Math.max(0, at - 24), at + 220);
    const framework = around.includes("relativeProjectDir") || /replace\(process\.cwd\(\)\+"[\\/]/.test(around);
    sites.push({ at, framework, around: around.replace(/\s+/g, " ").slice(0, 180) });
  }
  return sites;
}

export function classifyProxyChunk(text) {
  const sites = cwdSites(text);
  return {
    catalog: text.includes("content/v52/catalog.json") || text.includes("lib/v52/catalog.ts") || text.includes("[project]/lib/v52/catalog"),
    readFileSync: text.includes("readFileSync"),
    nodeFs: text.includes("node:fs") || text.includes('require("fs")') || text.includes("require('fs')"),
    nfLang: text.includes("nf-lang"),
    frameworkCwd: sites.filter((site) => site.framework),
    customCwd: sites.filter((site) => !site.framework),
    frameworkFs: (text.match(/this\.fs\b/g) || []).length,
    cssFs: (text.match(/--fs-[a-z0-9-]+/g) || []).length,
  };
}

export function bundleProof() {
  const server = join(root, ".next/server");
  const failures = [];
  if (!existsSync(server)) {
    failures.push("missing required .next/server");
    return { failures, nft: [], proxy: [], nftCarriers: [], jsCarriers: [], otherCarriers: [], middlewareCatalog: null };
  }
  const files = walk(server);
  const nft = files.filter((file) => file.endsWith(".nft.json"));
  if (nft.length === 0) failures.push("missing required nft trace");
  const middleware = join(server, "middleware.js");
  if (!existsSync(middleware)) failures.push("missing required middleware.js");
  const loaded = [];
  if (existsSync(middleware)) {
    const text = readFileSync(middleware, "utf8");
    const entry = classifyProxyChunk(text);
    if (entry.catalog || entry.readFileSync || entry.nodeFs || entry.customCwd.length) {
      failures.push("middleware.js has a 404 catalog or fs dependency");
    }
    for (const match of text.matchAll(/R\.c\("([^"]+)"\)/g)) loaded.push(join(root, ".next", match[1]));
  }
  if (existsSync(middleware) && loaded.length === 0) failures.push("middleware.js did not load any server chunks");
  const proxy = [];
  for (const file of loaded) {
    if (!existsSync(file)) {
      failures.push(`missing required chunk ${file}`);
      proxy.push({ file, exists: false, bytes: 0, info: null });
      continue;
    }
    const text = readFileSync(file, "utf8");
    const info = classifyProxyChunk(text);
    proxy.push({ file, exists: true, bytes: Buffer.byteLength(text), info });
    if (info.catalog) failures.push(`${file} contains the catalog path or catalog module`);
    if (info.readFileSync) failures.push(`${file} contains readFileSync`);
    if (info.nodeFs) failures.push(`${file} contains a node fs import`);
    if (info.customCwd.length) failures.push(`${file} contains custom process.cwd`);
  }
  if (proxy.length && !proxy.some((item) => item.info?.nfLang)) failures.push("no middleware chunk contains the 404 nav");
  const middlewareNft = join(server, "middleware.js.nft.json");
  let middlewareCatalog = null;
  if (!existsSync(middlewareNft)) failures.push("missing required middleware.js.nft.json");
  else {
    const listed = JSON.parse(readFileSync(middlewareNft, "utf8")).files ?? [];
    middlewareCatalog = listed.filter((file) => String(file).includes("catalog.json"));
    if (middlewareCatalog.length) failures.push("middleware.js.nft.json lists catalog.json");
  }
  const nftCarriers = [];
  const jsCarriers = [];
  const otherCarriers = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    if (!text.includes("content/v52/catalog.json") && !text.includes("[project]/lib/v52/catalog.ts") && !text.includes("lib/v52/catalog.ts")) continue;
    if (file.endsWith(".nft.json")) nftCarriers.push(file);
    else if (file.endsWith(".js") || file.endsWith(".mjs") || file.endsWith(".cjs")) jsCarriers.push(file);
    else otherCarriers.push(file);
  }
  if (otherCarriers.length) failures.push(`catalog carrier is neither nft nor js (${otherCarriers.length})`);
  return { failures, nft, proxy, nftCarriers, jsCarriers, otherCarriers, middlewareCatalog };
}

function printBundle(bundle) {
  console.log(`nft traces ${bundle.nft.length}`);
  console.log(`catalog carriers ${bundle.nftCarriers.length} nft + ${bundle.jsCarriers.length} js`);
  for (const file of [...bundle.nftCarriers, ...bundle.jsCarriers, ...bundle.otherCarriers]) console.log(`  ${file}`);
  if (bundle.middlewareCatalog === null) console.error("FAIL missing required middleware.js.nft.json");
  else console.log(`middleware.js.nft.json catalog entries ${bundle.middlewareCatalog.length}`);
  let frameworkCwd = 0;
  let customCwd = 0;
  let frameworkFs = 0;
  let cssFs = 0;
  for (const item of bundle.proxy) {
    const info = item.info;
    frameworkCwd += info?.frameworkCwd.length ?? 0;
    customCwd += info?.customCwd.length ?? 0;
    frameworkFs += info?.frameworkFs ?? 0;
    cssFs += info?.cssFs ?? 0;
    const marker = info && !info.catalog && !info.readFileSync && !info.nodeFs && info.customCwd.length === 0 && item.exists ? "PASS" : "FAIL";
    console.log(`${marker} ${item.file} bytes=${item.bytes} catalog=${Boolean(info?.catalog)} readFileSync=${Boolean(info?.readFileSync)} nodeFs=${Boolean(info?.nodeFs)} customCwd=${info?.customCwd.length ?? 0} frameworkCwd=${info?.frameworkCwd.length ?? 0} nf-lang=${Boolean(info?.nfLang)}`);
  }
  console.log(`framework process.cwd ${frameworkCwd} (Next instrumentation or unrendered-segment diagnostics)`);
  console.log(`custom process.cwd ${customCwd}`);
  console.log(`framework FileSystemCache this.fs ${frameworkFs}; css --fs- tokens ${cssFs}`);
  console.log("framework process.cwd and framework fs calls are outside the 404 catalog dependency; this is not a claim that those calls are absent");
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isDirectRun) {
  const closure = sourceClosure(["proxy.ts", "lib/v52/not-found-document.ts"]);
  console.log(`source files ${closure.files.length}`);
  for (const file of closure.files) console.log(`  ${file}`);
  const failures = [];
  if (closure.missing.length) {
    failures.push("unresolved imports");
    for (const item of closure.missing) console.error(`FAIL unresolved ${item}`);
  }
  for (const item of closure.violations) {
    failures.push(item);
    console.error(`FAIL ${item}`);
  }
  if (!failures.length) console.log("PASS source closure does not import lib/v52/catalog.ts or read the catalog file");
  if (process.env.CLOSURE_SOURCE_ONLY === "1") {
    if (failures.length) process.exit(1);
    process.exit(0);
  }
  const bundle = bundleProof();
  printBundle(bundle);
  for (const item of bundle.failures) console.error(`FAIL ${item}`);
  if (failures.length || bundle.failures.length) process.exit(1);
}
