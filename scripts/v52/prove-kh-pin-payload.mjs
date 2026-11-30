#!/usr/bin/env node
/**
 * Negative proofs for the build-time pin payload. Each case uses a temp copy,
 * expects a non-zero check, restores that copy, and expects the check to pass.
 * The repository files are not modified.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KH_PIN_COUNT } from "./kh-manifest-binding.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const script = path.join(repoRoot, "scripts/v52/generate-kh-hans-pins.mjs");
const originals = {
  manifest: path.join(repoRoot, "scripts/v52/fixtures/kh-authorized-manifest.json"),
  pins: path.join(repoRoot, "scripts/v52/fixtures/kh-meta-overrides.json"),
  payload: path.join(repoRoot, "lib/kh-hans-pins.generated.json"),
  index: path.join(repoRoot, "content/legacy/article-index.json"),
};
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kh-pin-payload-"));
const files = {
  manifest: path.join(dir, "manifest.json"),
  pins: path.join(dir, "pins.json"),
  payload: path.join(dir, "payload.json"),
  index: path.join(dir, "article-index.json"),
};

function restore() {
  for (const key of Object.keys(files)) fs.copyFileSync(originals[key], files[key]);
}

function run(extra = []) {
  return spawnSync(process.execPath, [script, "--check", `--manifest=${files.manifest}`, `--pins=${files.pins}`, `--payload=${files.payload}`, `--article-index=${files.index}`, ...extra], {
    encoding: "utf8",
  });
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function expectFail(label, mutate, needle) {
  restore();
  mutate();
  const result = run();
  const output = `${result.stdout}\n${result.stderr}`;
  if (result.status === 0 || !output.includes(needle)) fail(`${label} was not rejected (${result.status}): ${output.trim()}`);
  console.log(`FAIL ${label}`);
  restore();
  const restored = run();
  if (restored.status !== 0) fail(`${label} did not restore: ${restored.stdout}\n${restored.stderr}`);
  console.log(`PASS ${label} restored`);
}

restore();
const baseline = run();
if (baseline.status !== 0) fail(`temp baseline failed: ${baseline.stdout}\n${baseline.stderr}`);
console.log("PASS temp payload baseline");

expectFail("manifest bytes tampered", () => fs.appendFileSync(files.manifest, "\n"), "kh authorized manifest bytes mismatch");
expectFail("missing manifest", () => fs.rmSync(files.manifest), "kh authorized manifest missing");
expectFail("recomputed literal with the stale manifest string", () => {
  const doc = JSON.parse(fs.readFileSync(files.pins, "utf8"));
  const entry = doc.entries.find((item) => item.target_id === "KHT-001");
  entry.literal = `${entry.literal} unauthorized`;
  entry.newValue = entry.literal;
  entry.newHash = createHash("sha256").update(entry.literal).digest("hex");
  fs.writeFileSync(files.pins, JSON.stringify(doc));
}, "unauthorized manifest literal KHT-001");
expectFail("incomplete pin", () => {
  const doc = JSON.parse(fs.readFileSync(files.pins, "utf8"));
  delete doc.entries[0].literal;
  delete doc.entries[0].newHash;
  delete doc.entries[0].newValue;
  fs.writeFileSync(files.pins, JSON.stringify(doc));
}, "is not a unique route/selector");
expectFail("payload tampered", () => {
  const doc = JSON.parse(fs.readFileSync(files.payload, "utf8"));
  doc.entries[0].literal = `${doc.entries[0].literal} unauthorized`;
  fs.writeFileSync(files.payload, JSON.stringify(doc));
}, "kh pin payload mismatch");
expectFail("payload missing", () => fs.rmSync(files.payload), "kh pin payload missing");
expectFail("stale source", () => {
  const index = JSON.parse(fs.readFileSync(files.index, "utf8"));
  const article = index.find((item) => item.slug === "2022-digital-marketing-trends-hong-kong");
  article.locales.en.title = "Changed source title";
  fs.writeFileSync(files.index, JSON.stringify(index));
}, "stale source KHT-001");
expectFail(`false policy with ${KH_PIN_COUNT} complete pins`, () => {
  const doc = JSON.parse(fs.readFileSync(files.pins, "utf8"));
  if (doc.applyAuthorized !== true || doc.entries.length !== KH_PIN_COUNT) fail("temp pins are not the complete authorized set");
  if (doc.entries.some((entry) => typeof entry.literal !== "string" || typeof entry.newHash !== "string" || typeof entry.selector !== "string")) fail("temp pins are incomplete");
  doc.applyAuthorized = false;
  fs.writeFileSync(files.pins, JSON.stringify(doc));
}, "kh metadata override applyAuthorized is not true");

restore();
{
  const doc = JSON.parse(fs.readFileSync(files.pins, "utf8"));
  doc.applyAuthorized = false;
  fs.writeFileSync(files.pins, JSON.stringify(doc));
  const destination = path.join(dir, "false-payload.json");
  const before = fs.readFileSync(files.payload);
  const written = spawnSync(process.execPath, [script, "--write", `--manifest=${files.manifest}`, `--pins=${files.pins}`, `--payload=${destination}`, `--article-index=${files.index}`], { encoding: "utf8" });
  const output = `${written.stdout}\n${written.stderr}`;
  if (written.status === 0 || fs.existsSync(destination) || !output.includes("kh metadata override applyAuthorized is not true")) {
    fail(`false policy write was accepted (${written.status}): ${output.trim()}`);
  }
  if (!fs.readFileSync(files.payload).equals(before)) fail("false policy write changed the existing payload");
  console.log(`FAIL false policy with ${KH_PIN_COUNT} complete pins write EXIT:${written.status}`);
}
restore();
if (run().status !== 0) fail("false policy write did not restore the temp check");
console.log(`PASS false policy with ${KH_PIN_COUNT} complete pins restored`);

const repoPinBytes = fs.readFileSync(originals.pins);
const repoPayloadBytes = fs.readFileSync(originals.payload);
const repoPinHash = createHash("sha256").update(repoPinBytes).digest("hex");
const repoPayloadHash = createHash("sha256").update(repoPayloadBytes).digest("hex");
const disabled = JSON.parse(repoPinBytes.toString("utf8"));
if (disabled.applyAuthorized !== true || disabled.entries.length !== KH_PIN_COUNT) fail(`repository pins are not true+${KH_PIN_COUNT}`);
disabled.applyAuthorized = false;
let build;
try {
  fs.writeFileSync(originals.pins, JSON.stringify(disabled));
  build = spawnSync("npx", ["next", "build"], { cwd: repoRoot, encoding: "utf8" });
  const output = `${build.stdout}\n${build.stderr}`;
  if (build.status === 0 || !output.includes("kh metadata override applyAuthorized is not true")) {
    fail(`false policy next build was accepted (${build.status}): ${output.trim()}`);
  }
  if (!fs.readFileSync(originals.payload).equals(repoPayloadBytes)) fail("false policy next build changed the payload");
  const matched = output.split("\n").find((line) => line.includes("kh metadata override applyAuthorized is not true")) || "";
  console.log(`FAIL false policy next build EXIT:${build.status} ${matched.trim()}`);
} finally {
  fs.writeFileSync(originals.pins, repoPinBytes);
}
if (createHash("sha256").update(fs.readFileSync(originals.pins)).digest("hex") !== repoPinHash) fail("repository pins were not restored");
if (createHash("sha256").update(fs.readFileSync(originals.payload)).digest("hex") !== repoPayloadHash) fail("repository payload was not restored");
console.log(`PASS false policy restored pins ${repoPinHash} payload ${repoPayloadHash}`);

restore();
const writeBypass = spawnSync(process.execPath, [script, "--write", `--manifest=${files.manifest}`, `--pins=${files.pins}`, `--payload=${path.join(dir, "should-not-change.json")}`, `--article-index=${files.index}`], { encoding: "utf8" });
fs.appendFileSync(files.manifest, "\n");
const writeAttempt = spawnSync(process.execPath, [script, "--write", `--manifest=${files.manifest}`, `--pins=${files.pins}`, `--payload=${path.join(dir, "bypass.json")}`, `--article-index=${files.index}`], { encoding: "utf8" });
if (writeBypass.status !== 0) fail(`write of a valid payload failed: ${writeBypass.stderr}`);
if (writeAttempt.status === 0 || fs.existsSync(path.join(dir, "bypass.json"))) fail("write bypassed a tampered manifest");
console.log("FAIL write does not bypass a tampered manifest");

const repo = spawnSync(process.execPath, [script, "--check"], { cwd: repoRoot, encoding: "utf8" });
if (repo.status !== 0) fail(`repository payload check failed: ${repo.stdout}\n${repo.stderr}`);
console.log("PASS repository payload restored");
fs.rmSync(dir, { recursive: true, force: true });
