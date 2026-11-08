#!/usr/bin/env node
/**
 * After a production build, show that the knowledge-hub metadata payload is
 * inside the server bundle and that this module does not read the filesystem.
 * Catalog traces that remain come from the ordinary v52 loader, which this
 * repair does not change. Framework chunks are counted separately.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sourceClosure } from "./prove-404-closure.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pageJs = path.join(repoRoot, ".next/server/app/[locale]/knowledge-hub/[slug]/page.js");
const nftPath = path.join(repoRoot, ".next/server/app/[locale]/knowledge-hub/[slug]/page.js.nft.json");
const failures = [];

function read(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

const source = sourceClosure(["lib/kh-hans-meta.ts"]);
for (const violation of source.violations) {
  if (violation.includes("catalog")) continue;
  failures.push(`runtime source ${violation}`);
}
if (source.files.some((file) => file.endsWith("kh-authorized-manifest.json") || file.endsWith("kh-meta-overrides.json"))) {
  failures.push("runtime source imports the manifest or pin JSON");
}
const runtimeText = read(path.join(repoRoot, "lib/kh-hans-meta.ts"));
if (runtimeText.includes("readFileSync") || runtimeText.includes("process.cwd") || runtimeText.includes("node:fs") || runtimeText.includes("existsSync")) {
  failures.push("lib/kh-hans-meta.ts still reads the filesystem");
}

if (!fs.existsSync(pageJs) || !fs.existsSync(nftPath)) failures.push("missing knowledge-hub server page or nft trace");
const pageText = read(pageJs);
const chunks = [...pageText.matchAll(/R\.c\("([^"]+)"\)/g)].map((match) => match[1]);
const appChunks = [];
const frameworkChunks = [];
for (const rel of chunks) {
  const file = path.join(repoRoot, ".next", rel);
  const text = read(file);
  const row = {
    file: rel,
    bytes: text.length,
    readFileSync: text.includes("readFileSync"),
    existsSync: text.includes("existsSync"),
    cwd: text.includes("process.cwd("),
    nodeFs: text.includes("node:fs") || text.includes('require("fs")') || text.includes("require('fs')"),
    manifest: text.includes("kh-authorized-manifest"),
    pins: text.includes("kh-meta-overrides"),
    catalog: text.includes("content/v52/catalog.json") || text.includes("lib/v52/catalog"),
    payload: text.includes("市场洞察：2022 年4大数字营销趋势预测"),
  };
  if (rel.includes("node_modules") || rel.includes("[turbopack]_runtime")) frameworkChunks.push(row);
  else appChunks.push(row);
}
const payloadChunks = appChunks.filter((row) => row.payload);
if (payloadChunks.length !== 1) failures.push(`pin payload chunk count ${payloadChunks.length}`);
for (const row of payloadChunks) {
  if (row.readFileSync || row.existsSync || row.cwd || row.nodeFs || row.manifest || row.pins || row.catalog) {
    failures.push(`pin payload chunk still has filesystem or catalog text: ${row.file}`);
  }
}
for (const row of appChunks) {
  if (row.manifest || row.pins) failures.push(`app chunk names the pin files: ${row.file}`);
}
const nft = fs.existsSync(nftPath) ? JSON.parse(read(nftPath)) : { files: [] };
const nftFiles = Array.isArray(nft.files) ? nft.files : [];
const nftManifest = nftFiles.filter((file) => file.includes("kh-authorized-manifest") || file.includes("kh-meta-overrides"));
const nftCatalog = nftFiles.filter((file) => file.includes("content/v52/catalog.json") || file.includes("lib/v52/catalog"));
if (nftManifest.length) failures.push(`nft traces the pin or manifest file: ${nftManifest.join(", ")}`);

const report = {
  runtimeSourceFiles: source.files,
  appChunks: appChunks.map((row) => ({ file: row.file, payload: row.payload, catalog: row.catalog, readFileSync: row.readFileSync, cwd: row.cwd })),
  frameworkChunks: frameworkChunks.length,
  frameworkReadFileSync: frameworkChunks.filter((row) => row.readFileSync).length,
  frameworkCwd: frameworkChunks.filter((row) => row.cwd).length,
  payloadChunks: payloadChunks.map((row) => row.file),
  nftManifestOrPins: nftManifest,
  nftCatalog: nftCatalog,
  ordinaryCatalogLoader: "lib/v52/catalog.ts still reads content/v52/catalog.json. The 404 path uses lib/v52/not-found-chrome.json. This repair does not change that loader.",
  failures,
};
const out = process.argv.find((arg) => arg.startsWith("--out="));
if (out) fs.writeFileSync(out.slice("--out=".length), `${JSON.stringify(report, null, 2)}\n`);
console.log(`payload chunks ${payloadChunks.length} framework fs ${report.frameworkReadFileSync} framework cwd ${report.frameworkCwd} nft catalog ${nftCatalog.length} nft pins ${nftManifest.length} failures ${failures.length}`);
if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
