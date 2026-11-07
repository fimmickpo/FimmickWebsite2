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
    if (file === "lib/v52/catalog.ts" || file.endsWith("content/v52/catalog.json")) violations.push(file);
    const text = readFileSync(join(root, file), "utf8");
    if (text.includes("content/v52/catalog.json") || text.includes('from "@/lib/v52/catalog"') || text.includes("from '@/lib/v52/catalog'")) violations.push(`${file} mentions the catalog loader`);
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

function bundleProof() {
  const server = ".next/server";
  if (!existsSync(server)) return { skipped: true, reason: "no .next/server" };
  const files = walk(server);
  const nft = files.filter((file) => file.endsWith(".nft.json"));
  const middleware = join(server, "middleware.js");
  const loaded = [];
  if (existsSync(middleware)) {
    const text = readFileSync(middleware, "utf8");
    for (const match of text.matchAll(/R\.c\("([^"]+)"\)/g)) loaded.push(join(".next", match[1]));
  }
  const proxy = [];
  for (const file of loaded) {
    const text = existsSync(file) ? readFileSync(file, "utf8") : "";
    proxy.push({
      file,
      exists: existsSync(file),
      bytes: text.length,
      catalog: text.includes("content/v52/catalog.json") || text.includes("[project]/lib/v52/catalog.ts"),
      readFileSync: text.includes("readFileSync"),
      nfLang: text.includes("nf-lang"),
    });
  }
  const catalogCarriers = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    if (text.includes("[project]/lib/v52/catalog.ts") || text.includes("content/v52/catalog.json")) catalogCarriers.push(file);
  }
  const middlewareNft = join(server, "middleware.js.nft.json");
  let middlewareCatalog = null;
  if (existsSync(middlewareNft)) {
    const listed = JSON.parse(readFileSync(middlewareNft, "utf8")).files ?? [];
    middlewareCatalog = listed.filter((file) => file.includes("catalog.json"));
  }
  return { skipped: false, nft, proxy, catalogCarriers, middlewareCatalog };
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isDirectRun) {
const closure = sourceClosure(["proxy.ts", "lib/v52/not-found-document.ts"]);
console.log(`source files ${closure.files.length}`);
for (const file of closure.files) console.log(`  ${file}`);
if (closure.missing.length) {
  console.error("FAIL unresolved imports");
  for (const item of closure.missing) console.error(`  ${item}`);
  process.exit(1);
}
if (closure.violations.length) {
  console.error("FAIL 404 source closure reaches the catalog loader");
  for (const item of closure.violations) console.error(`  ${item}`);
  process.exit(1);
}
console.log("PASS source closure does not import lib/v52/catalog.ts");

if (process.env.CLOSURE_SOURCE_ONLY === "1") process.exit(0);
const bundle = bundleProof();
if (bundle.skipped) {
  console.log(`bundle check skipped: ${bundle.reason}`);
} else {
  console.log(`nft traces ${bundle.nft.length}`);
  if (bundle.nft.length === 0) console.log("NOTE this Next build emitted no .nft.json trace");
  if (bundle.middlewareCatalog === null) console.log("NOTE middleware.js.nft.json was not emitted");
  else console.log(`middleware.js.nft.json catalog entries ${bundle.middlewareCatalog.length}`);
  if (bundle.proxy.length === 0) {
    console.error("FAIL middleware.js did not load any server chunks");
    process.exit(1);
  }
  for (const item of bundle.proxy) console.log(`${item.catalog || !item.exists ? "FAIL" : "PASS"} ${item.file} bytes=${item.bytes} catalog=${item.catalog} readFileSync=${item.readFileSync} nf-lang=${item.nfLang}`);
  if (bundle.proxy.some((item) => item.catalog || !item.exists)) process.exit(1);
  if (!bundle.proxy.some((item) => item.nfLang)) {
    console.error("FAIL no middleware chunk contains the 404 nav");
    process.exit(1);
  }
  if (bundle.middlewareCatalog?.length) process.exit(1);
  console.log(`ordinary catalog carriers ${bundle.catalogCarriers.length}`);
  for (const file of bundle.catalogCarriers) console.log(`  ${file}`);
}
}
