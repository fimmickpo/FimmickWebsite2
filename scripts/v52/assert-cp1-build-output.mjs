#!/usr/bin/env node
/**
 * Build-output gates for CP1: locale nav on every emitted page, the 179 public
 * notes, and the 20-page zh-hans metadata baseline.
 *
 *   node scripts/v52/assert-cp1-build-output.mjs --expect=production
 *   node scripts/v52/assert-cp1-build-output.mjs --expect=review
 *
 * --expect=production also runs scripts/award-2/assert-production-build.mjs.
 * --expect=review also runs the review noindex assertion. Those two assertions
 * are not interchangeable.
 *
 * Uncovered internal-note markers are reported by assert-public-note-markers.mjs
 * so a known baseline miss is not folded into this allowlist.
 */
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  checkHansMetadata,
  checkPublicNotes,
  checkReviewIndexability,
  mainPresenceFailures,
  checkRouteLocaleNav,
  loadMetadataAllowlist,
  loadNotesAllowlist,
  loadPages,
  localeOf,
  parseArgs,
  repoRoot,
} from "./cp1-lib.mjs";
import { checkExpectedRoutes, loadExpectedRoutes } from "./cp1b-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const root = path.resolve(args.root || repoRoot);
const appDir = path.resolve(args.app || path.join(root, ".next/server/app"));
const expectMode = args.expect ? String(args.expect) : "";
const checks = new Set(String(args.checks || "nav,notes,metadata").split(",").map((item) => item.trim()).filter(Boolean));

const notes = loadNotesAllowlist();
const metadata = loadMetadataAllowlist();
const failures = [...notes.failures, ...metadata.failures];
if ((expectMode === "review" || expectMode === "production") && !fs.existsSync(appDir)) failures.push(`missing ${expectMode} build: ${appDir}`);

if (expectMode === "production") {
  const ran = spawnSync(process.execPath, [path.join(repoRoot, "scripts/award-2/assert-production-build.mjs")], { cwd: root, stdio: "inherit" });
  if (ran.status !== 0) failures.push("production indexability assertion failed");
} else if (expectMode === "review") {
  const review = checkReviewIndexability(root);
  if (review.failures?.length) failures.push(...review.failures);
  else console.log(`Review build is not indexable: robots disallow, X-Robots-Tag ${review.pages} pages with noindex.`);
  if (!review.pages) failures.push("review build covered 0 pages");
} else if (expectMode) failures.push(`unknown --expect=${expectMode}`);

const pages = loadPages(appDir);
const localePages = pages.filter((page) => localeOf(page.route));
let navChecked = 0;
if (checks.has("nav")) {
  if (!localePages.length) failures.push(`${expectMode || "build"} locale nav check covered 0 pages`);
  for (const page of localePages) {
    const found = checkRouteLocaleNav(page.html, page.route);
    if (found.length) failures.push(...found);
    else navChecked += 1;
  }
}
if (checks.has("routes")) {
  const expected = loadExpectedRoutes();
  failures.push(...expected.failures);
  failures.push(...checkExpectedRoutes(pages, expected.routes));
}
let noteResult = { inventory: [], markers: [] };
if (checks.has("notes")) {
  noteResult = checkPublicNotes(localePages, notes.entries);
  failures.push(...noteResult.inventory);
  failures.push(...mainPresenceFailures(localePages));
}
let metaFailures = [];
if (checks.has("metadata")) {
  metaFailures = checkHansMetadata(pages, metadata.entries);
  failures.push(...metaFailures);
}

if (failures.length) {
  console.error(`CP1 build-output gates FAILED (${failures.length}):`);
  for (const line of failures) console.error(`- ${line}`);
  process.exit(1);
}
const parts = [];
if (checks.has("nav")) parts.push(`${navChecked} locale pages have desktop and mobile same-route EN/繁/简 nav`);
if (checks.has("notes")) parts.push(`${notes.entries.reduce((sum, entry) => sum + entry.count, 0)} public-note occurrences match the allowlist`);
if (checks.has("metadata")) parts.push(`zh-hans metadata Traditional text is limited to the ${new Set(metadata.entries.map((entry) => entry.path)).size} allowlisted pages`);
console.log(`CP1 build-output gates passed: ${parts.join("; ")}.`);
if (noteResult.markers.length) console.log(`Public-note markers on this build: ${noteResult.markers.length}. The exact baseline gate accepts only the inventoried rows.`);
