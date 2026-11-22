#!/usr/bin/env node
/**
 * After a build: refresh the values in scripts/v52/fixtures/zh-hans-metadata-allowlist.json from the
 * emitted <title> / meta description in .next (formerly `t979u-apply.mjs --meta-from-build`).
 * Metadata descriptions are clipped to 155 characters, so a longer product name moves the cut. Keys
 * already in the allowlist are refreshed; keys are never added here.
 *
 *   node scripts/v52/zh-hans-meta-from-build.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const metaPath = join(root, "scripts/v52/fixtures/zh-hans-metadata-allowlist.json");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const decode = (text) => text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'");

const doc = JSON.parse(readFileSync(metaPath, "utf8"));
let changed = 0;
for (const entry of doc.entries) {
  const html = readFileSync(join(root, ".next/server/app", `${entry.path.slice(1)}.html`), "utf8");
  const match = entry.field === "title" ? html.match(/<title>([^<]*)<\/title>/) : html.match(/<meta name="description" content="([^"]*)"/);
  if (!match) throw new Error(`zh-hans-meta-from-build: no ${entry.field} in the build for ${entry.path}`);
  const value = decode(match[1]);
  if (value !== entry.value) {
    entry.value = value;
    changed += 1;
  }
}
doc.provenance.entriesSha256 = sha(`${JSON.stringify(doc.entries, null, 2)}\n`);
writeFileSync(metaPath, `${JSON.stringify(doc, null, 2)}\n`);
console.log(`zh-Hans metadata allowlist: ${changed} value(s) taken from the build, ${doc.entries.length} fields`);
