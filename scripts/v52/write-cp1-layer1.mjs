#!/usr/bin/env node
/**
 * Write a compact layer-1 evidence file for the build currently in .next.
 * A build step that did not finish writes status unavailable and does not
 * copy page counts from a leftover .next.
 *   node scripts/v52/write-cp1-layer1.mjs --kind=production --out=cp1b-inventory/layer1-production.json
 */
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { checkExpectedRoutes, loadExpectedRoutes } from "./cp1b-lib.mjs";
import {
  checkHansMetadata,
  checkPublicNotes,
  checkReviewIndexability,
  checkRouteLocaleNav,
  loadMetadataAllowlist,
  loadNotesAllowlist,
  loadPages,
  localeOf,
  navSnippet,
  parseArgs,
  repoRoot,
} from "./cp1-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const kind = String(args.kind || "build");
const out = path.resolve(String(args.out || path.join(repoRoot, "cp1b-inventory", `layer1-${kind}.json`)));
const appDir = path.join(repoRoot, ".next/server/app");
const buildIdPath = path.join(repoRoot, ".next/BUILD_ID");
const markerPath = path.resolve(String(args.marker || path.join(repoRoot, "cp1b-inventory", `build-${kind}.json`)));
const outputBuildId = fs.existsSync(buildIdPath) ? fs.readFileSync(buildIdPath, "utf8").trim() : "";
const head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim();
const provenance = {
  gitHead: head,
  githubSha: process.env.GITHUB_SHA || "",
  pullRequestHeadSha: process.env.CP1B_HEAD_SHA || "",
  runId: process.env.GITHUB_RUN_ID || "",
  runAttempt: process.env.GITHUB_RUN_ATTEMPT || "",
  generatedBy: "scripts/v52/write-cp1-layer1.mjs",
};

function readMarker() {
  if (!fs.existsSync(markerPath)) return { missing: true };
  try {
    const doc = JSON.parse(fs.readFileSync(markerPath, "utf8"));
    if (doc.kind !== kind || typeof doc.buildId !== "string" || !doc.buildId) return { invalid: true, buildId: doc.buildId || null };
    return doc;
  } catch {
    return { invalid: true, buildId: null };
  }
}

function writeUnavailable(reason, markerBuildId) {
  const doc = {
    kind,
    historical: false,
    available: false,
    status: "unavailable",
    reason,
    head,
    provenance,
    buildId: null,
    manifestSha256: null,
    emittedHtml: null,
    localePages: null,
    expectedRoutes: null,
    missingExpectedRoutes: null,
    extraEmittedRoutes: null,
    localeNavFailures: null,
    noteInventoryFailures: null,
    noteOccurrences: null,
    uncoveredNoteMarkers: null,
    uncoveredNoteMarkerSample: null,
    hansMetadataFailures: null,
    hansMetadataFailureLines: null,
    hansMetadataAllowlistPages: null,
    productionIndexability: null,
    reviewIndexability: null,
    robotsTxt: null,
    navSampleCount: null,
    navSamples: null,
    diagnostic: {
      markerBuildId: markerBuildId || null,
      outputBuildId: outputBuildId || null,
    },
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(doc, null, 2)}\n`);
  console.log(`wrote ${out} status=unavailable reason=${reason}`);
}

const marker = readMarker();
let unavailable = "";
if (marker.missing) unavailable = "build step did not complete";
else if (marker.invalid) unavailable = "build marker is incomplete";
else if (!fs.existsSync(appDir) || !outputBuildId) unavailable = "build output is missing";
else if (marker.buildId !== outputBuildId) unavailable = "build output does not match the completed build step";
if (unavailable) {
  writeUnavailable(unavailable, marker.buildId || null);
  process.exit(0);
}

const buildId = outputBuildId;
const manifestPath = path.join(repoRoot, ".next/routes-manifest.json");
const manifest = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath) : Buffer.from("");
const manifestSha256 = createHash("sha256").update(manifest).digest("hex");

const pages = loadPages(appDir);
const localePages = pages.filter((page) => localeOf(page.route));
const navFailures = [];
for (const page of localePages) navFailures.push(...checkRouteLocaleNav(page.html, page.route));
const notes = loadNotesAllowlist();
const noteResult = checkPublicNotes(localePages, notes.entries);
const metadata = loadMetadataAllowlist();
const metaFailures = checkHansMetadata(pages, metadata.entries);
const expected = loadExpectedRoutes();
const missingRoutes = checkExpectedRoutes(pages, expected.routes);
const production = spawnSync(process.execPath, [path.join(repoRoot, "scripts/award-2/assert-production-build.mjs")], { cwd: repoRoot, encoding: "utf8" });
const review = checkReviewIndexability(repoRoot);

const samples = [
  "/en", "/zh-hant", "/zh-hans",
  "/en/products/geo", "/zh-hant/services", "/zh-hans/contact",
  "/en/knowledge-hub", "/zh-hant/cases", "/zh-hans/scan",
  "/en/solutions", "/zh-hant/about", "/zh-hans/products",
].flatMap((route) => {
  const page = localePages.find((item) => item.route === route);
  if (!page) return [];
  return [{
    route,
    lang: page.html.match(/<html\b[^>]*\blang="([^"]*)"/)?.[1] || "",
    desktop: navSnippet(page.html, "lang"),
    mobile: navSnippet(page.html, "mm-lang"),
  }];
});

const robots = fs.existsSync(path.join(appDir, "robots.txt.body")) ? fs.readFileSync(path.join(appDir, "robots.txt.body"), "utf8") : "";
const doc = {
  kind,
  historical: false,
  available: true,
  status: "measured",
  reason: "",
  head,
  provenance,
  manifestSha256,
  emittedHtml: pages.length,
  localePages: localePages.length,
  buildId,
  expectedRoutes: expected.routes.length,
  missingExpectedRoutes: missingRoutes.filter((line) => line.startsWith("missing ")),
  extraEmittedRoutes: missingRoutes.filter((line) => line.startsWith("extra ")),
  localeNavFailures: navFailures.length,
  noteInventoryFailures: noteResult.inventory.length,
  noteOccurrences: notes.entries.reduce((sum, entry) => sum + entry.count, 0),
  uncoveredNoteMarkers: noteResult.markers.length,
  uncoveredNoteMarkerSample: [...new Set(noteResult.markers.map((hit) => `${hit.route}\t${hit.marker}`))].slice(0, 20),
  hansMetadataFailures: metaFailures.length,
  hansMetadataFailureLines: metaFailures,
  hansMetadataAllowlistPages: new Set(metadata.entries.map((entry) => entry.path)).size,
  productionIndexability: { exitCode: production.status, tail: (production.stdout || production.stderr || "").trim().split("\n").slice(-2) },
  reviewIndexability: { failures: Array.isArray(review) ? review : review.failures, pages: review.pages || 0 },
  robotsTxt: robots,
  navSampleCount: samples.length,
  navSamples: samples,
};
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify(doc, null, 2)}\n`);
console.log(`wrote ${out}`);
