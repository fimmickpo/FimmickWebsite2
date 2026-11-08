#!/usr/bin/env node
/**
 * Build-time binding for the knowledge-hub metadata payload.
 *
 *   node scripts/v52/generate-kh-hans-pins.mjs --check
 *   node scripts/v52/generate-kh-hans-pins.mjs --write
 *
 * Hashes the authorized manifest file bytes, checks the 225 pin tuples, and
 * checks that those tuples still match the article index. --check fails when
 * the generated payload is missing, stale, or tampered. applyAuthorized must
 * be true before a nonempty payload can be checked or written. The runtime
 * module imports that payload and does not read either JSON file.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KH_MANIFEST_SHA256, manifestBindingFailures } from "./kh-manifest-binding.mjs";
import { expectedEmittedValue, hansArticleSource, metaOverrideDocumentFailures } from "./cp1b-lib.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const defaultManifest = path.join(repoRoot, "scripts/v52/fixtures/kh-authorized-manifest.json");
const defaultPins = path.join(repoRoot, "scripts/v52/fixtures/kh-meta-overrides.json");
const defaultPayload = path.join(repoRoot, "lib/kh-hans-pins.generated.json");
const defaultIndex = path.join(repoRoot, "content/legacy/article-index.json");

function readBytes(file) {
  return fs.existsSync(file) ? fs.readFileSync(file) : null;
}

export function payloadDocument(manifest) {
  return {
    manifestSha256: KH_MANIFEST_SHA256,
    applyAuthorized: true,
    entries: manifest.entries.map((entry) => ({
      target_id: entry.target_id,
      route: entry.route,
      field: entry.field,
      selector: entry.selector,
      expectedCount: entry.expectedCount,
      before: entry.before,
      oldHash: entry.oldHash,
      literal: entry.literal,
      newHash: entry.newHash,
      runtime_baseline_id: entry.runtime_baseline_id,
      historical_selection_baseline_id_not_authority: entry.historical_selection_baseline_id_not_authority,
      source_record: entry.source_identity?.record,
    })),
  };
}

export function payloadText(manifest) {
  return `${JSON.stringify(payloadDocument(manifest), null, 2)}\n`;
}

export function khPinPayloadFailures(options = {}) {
  const manifestPath = options.manifestPath || defaultManifest;
  const pinsPath = options.pinsPath || defaultPins;
  const payloadPath = options.payloadPath || defaultPayload;
  const indexPath = options.articleIndexPath || defaultIndex;
  const manifestBytes = readBytes(manifestPath);
  const pinBytes = readBytes(pinsPath);
  const indexBytes = readBytes(indexPath);
  if (pinBytes == null) return ["kh pin file missing"];
  if (indexBytes == null) return ["kh article index missing"];
  let pinDoc;
  let index;
  try {
    pinDoc = JSON.parse(pinBytes.toString("utf8"));
    index = JSON.parse(indexBytes.toString("utf8"));
  } catch {
    return ["kh pin inputs are not JSON"];
  }
  if (pinDoc.applyAuthorized !== true) return ["kh metadata override applyAuthorized is not true"];
  const failures = metaOverrideDocumentFailures(pinDoc, { manifestBytes, manifestPath }).failures;
  if (manifestBytes != null && !failures.some((line) => line.startsWith("kh authorized manifest"))) {
    failures.push(...manifestBindingFailures(pinDoc, manifestBytes).filter((line) => !failures.includes(line)));
  }
  if (!failures.length) {
    const manifest = JSON.parse(manifestBytes.toString("utf8"));
    for (const entry of manifest.entries) {
      const slug = String(entry.route || "").split("/").filter(Boolean).pop();
      const found = hansArticleSource(index, slug);
      const value = found?.meta ? expectedEmittedValue(found.meta, entry.field) : "";
      if (!found?.meta || value !== entry.before) failures.push(`stale source ${entry.target_id}`);
    }
    if (!failures.length && options.write !== true) {
      if (!fs.existsSync(payloadPath)) failures.push("kh pin payload missing");
      else if (fs.readFileSync(payloadPath, "utf8") !== payloadText(manifest)) failures.push("kh pin payload mismatch");
    }
  }
  return failures;
}

export function assertKhPinPayload(options = {}) {
  const failures = khPinPayloadFailures(options);
  if (failures.length) throw new Error(failures[0]);
}

export function writeKhPinPayload(options = {}) {
  const failures = khPinPayloadFailures({ ...options, write: true });
  if (failures.length) throw new Error(failures[0]);
  const manifest = JSON.parse(fs.readFileSync(options.manifestPath || defaultManifest));
  const payloadPath = options.payloadPath || defaultPayload;
  fs.writeFileSync(payloadPath, payloadText(manifest));
}

function flag(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const options = {
    manifestPath: flag("manifest"),
    pinsPath: flag("pins"),
    payloadPath: flag("payload"),
    articleIndexPath: flag("article-index"),
  };
  try {
    if (process.argv.includes("--write")) writeKhPinPayload(options);
    else assertKhPinPayload(options);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
