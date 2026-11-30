#!/usr/bin/env node
/**
 * After a production build, show that the knowledge-hub metadata payload is
 * inside the server bundle and that this module does not read the filesystem.
 * Catalog traces that remain come from the ordinary v52 loader, which this
 * repair does not change. Framework chunks are counted separately.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KH_PIN_COUNT } from "./kh-manifest-binding.mjs";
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
function fileSha(file) {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

const pageText = read(pageJs);
const chunks = [...pageText.matchAll(/R\.c\("([^"]+)"\)/g)].map((match) => match[1]);
const appChunks = [];
const frameworkChunks = [];
for (const rel of chunks) {
  const file = path.join(repoRoot, ".next", rel);
  const bytes = fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(0);
  const text = bytes.toString("utf8");
  const row = {
    file: rel,
    bytes: bytes.length,
    sha256: bytes.length ? createHash("sha256").update(bytes).digest("hex") : "",
    readFileSync: text.includes("readFileSync"),
    existsSync: text.includes("existsSync"),
    cwd: text.includes("process.cwd("),
    nodeFs: text.includes("node:fs") || text.includes('require("fs")') || text.includes("require('fs')"),
    manifest: text.includes("kh-authorized-manifest"),
    pins: text.includes("kh-meta-overrides"),
    generatedPayloadPath: text.includes("kh-hans-pins.generated"),
    catalog: text.includes("content/v52/catalog.json") || text.includes("lib/v52/catalog"),
    ogPng: text.includes('process.cwd(),"public","og.png"') || text.includes("public/og.png") || text.includes('public","og.png"'),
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
const nftBytes = fs.existsSync(nftPath) ? fs.readFileSync(nftPath) : Buffer.alloc(0);
const nft = nftBytes.length ? JSON.parse(nftBytes.toString("utf8")) : { files: [] };
const nftFiles = Array.isArray(nft.files) ? nft.files : [];
const nftManifest = nftFiles.filter((file) => file.includes("kh-authorized-manifest") || file.includes("kh-meta-overrides") || file.includes("kh-hans-pins.generated"));
const nftCatalog = nftFiles.filter((file) => file.includes("content/v52/catalog.json") || file.includes("lib/v52/catalog"));
if (nftManifest.length) failures.push(`nft traces the pin or manifest file: ${nftManifest.join(", ")}`);
const payloadDoc = JSON.parse(fs.readFileSync(path.join(repoRoot, "lib/kh-hans-pins.generated.json"), "utf8"));
const payloadChunk = payloadChunks[0] ? appChunks.find((row) => row.file === payloadChunks[0].file) : null;
const payloadText = payloadChunk ? read(path.join(repoRoot, ".next", payloadChunk.file)) : "";
const inline = Array.isArray(payloadDoc.entries) ? payloadDoc.entries.map((entry) => {
  const occurrences = entry.literal ? payloadText.split(entry.literal).length - 1 : 0;
  return {
    target_id: entry.target_id,
    selector: entry.selector,
    expectedCount: entry.expectedCount,
    newHash: entry.newHash,
    literalSha256: createHash("sha256").update(entry.literal).digest("hex"),
    occurrences,
  };
}) : [];
if (payloadDoc.applyAuthorized !== true) failures.push("generated payload applyAuthorized is not true");
if (inline.length !== KH_PIN_COUNT) failures.push(`inline payload entries ${inline.length}`);
const missingInline = inline.filter((row) => row.occurrences < 1 || row.literalSha256 !== row.newHash || row.expectedCount !== 1);
if (missingInline.length) failures.push(`payload literals missing from the emitted chunk: ${missingInline.map((row) => row.target_id).join(", ")}`);

const report = {
  buildId: read(path.join(repoRoot, ".next/BUILD_ID")).trim(),
  pageJs: { file: "server/app/[locale]/knowledge-hub/[slug]/page.js", bytes: fs.statSync(pageJs).size, sha256: fileSha(pageJs) },
  nft: { file: "server/app/[locale]/knowledge-hub/[slug]/page.js.nft.json", bytes: nftBytes.length, sha256: createHash("sha256").update(nftBytes).digest("hex"), files: nftFiles },
  runtimeSourceFiles: source.files,
  khModule: "lib/kh-hans-meta.ts imports lib/kh-hans-pins.generated.json and does not read JSON or the filesystem at runtime.",
  appChunks: appChunks.map((row) => ({ file: row.file, bytes: row.bytes, sha256: row.sha256, payload: row.payload, catalog: row.catalog, ogPng: row.ogPng, readFileSync: row.readFileSync, cwd: row.cwd, nodeFs: row.nodeFs, generatedPayloadPath: row.generatedPayloadPath })),
  frameworkChunks: frameworkChunks.map((row) => ({ file: row.file, bytes: row.bytes, sha256: row.sha256, readFileSync: row.readFileSync, cwd: row.cwd, nodeFs: row.nodeFs })),
  frameworkReadFileSync: frameworkChunks.filter((row) => row.readFileSync).length,
  frameworkCwd: frameworkChunks.filter((row) => row.cwd).length,
  payloadChunks: payloadChunks.map((row) => row.file),
  inlineEntries: inline.length,
  inlineMatched: inline.length - missingInline.length,
  inline,
  nftManifestOrPins: nftManifest,
  nftCatalog: nftCatalog,
  ordinaryCatalogLoader: "lib/v52/catalog.ts still reads content/v52/catalog.json. The 404 path uses lib/v52/not-found-chrome.json. This repair does not change that loader.",
  openGraphLoader: "The open-graph image chunk reads public/og.png through process.cwd. That read is outside the knowledge-hub metadata module.",
  failures,
};
const out = process.argv.find((arg) => arg.startsWith("--out="));
if (out) fs.writeFileSync(out.slice("--out=".length), `${JSON.stringify(report, null, 2)}\n`);
console.log(`payload chunks ${payloadChunks.length} inline ${report.inlineMatched}/${report.inlineEntries} framework fs ${report.frameworkReadFileSync} framework cwd ${report.frameworkCwd} nft catalog ${nftCatalog.length} nft pins ${nftManifest.length} failures ${failures.length}`);
if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
