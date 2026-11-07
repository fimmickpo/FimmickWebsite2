#!/usr/bin/env node
/**
 * Exact known-baseline gate. Passes only when the observed set matches the
 * fixture, including owner and resolvingCp on every row. New failures fail.
 * Stale rows fail. The full result is written with no line cap.
 *
 *   node scripts/v52/assert-known-baseline.mjs --part=html
 *   node scripts/v52/assert-known-baseline.mjs --part=404
 *   node scripts/v52/assert-known-baseline.mjs --part=all --out=cp1b-inventory/inventory.json
 */
import fs from "node:fs";
import path from "node:path";
import {
  LOCALE_404_CASES,
  assess404,
  characteristicPathsIn,
  checkHansMetadata,
  checkPublicNotes,
  loadMetadataAllowlist,
  mainPresenceFailures,
  loadNotesAllowlist,
  loadPages,
  localeOf,
  parseArgs,
  repoRoot,
} from "./cp1-lib.mjs";
import {
  checkExpectedRoutes,
  checkMarkerInventory,
  checkKhSourceProtection,
  checkPinnedMeta,
  checkRaw404Inventory,
  loadArticleIndex,
  loadBaseline,
  loadExpectedRoutes,
  loadMetaOverrides,
} from "./cp1b-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const part = String(args.part || "all");
const appDir = path.resolve(args.app || path.join(repoRoot, ".next/server/app"));
const baseline = loadBaseline();
const expected = loadExpectedRoutes();
const overrides = loadMetaOverrides();
const failures = [...baseline.failures, ...expected.failures, ...overrides.failures];
let pages = [];
let markers = [];
let pinned = [];
let hans = [];
let missingRoutes = [];
let raw404 = [];

if (part === "html" || part === "all") {
  if (!fs.existsSync(appDir)) failures.push(`missing build: ${appDir}`);
  else {
    pages = loadPages(appDir).filter((page) => localeOf(page.route));
    if (!pages.length) failures.push("locale nav and marker checks covered 0 pages");
    const notes = loadNotesAllowlist();
    failures.push(...notes.failures);
    markers = checkPublicNotes(pages, notes.entries).markers;
    failures.push(...mainPresenceFailures(pages));
    failures.push(...checkMarkerInventory(markers, baseline.entries));
    const index = loadArticleIndex();
    pinned = checkPinnedMeta(pages, baseline.entries, index);
    failures.push(...pinned);
    failures.push(...checkKhSourceProtection(pages, index, { overrides }));
    const skipKeys = new Set(baseline.entries.filter((entry) => entry.kind === "kh-fallback").map((entry) => `${entry.route}\t${entry.field}`));
    const allow = loadMetadataAllowlist();
    hans = checkHansMetadata(pages, allow.entries, { skipKeys });
    failures.push(...hans);
    missingRoutes = checkExpectedRoutes(pages, expected.routes);
    failures.push(...missingRoutes);
  }
}

if (part === "404" || part === "all") {
  const spec = fs.readFileSync(path.join(repoRoot, "tests/e2e/craft.spec.ts"), "utf8");
  const described = characteristicPathsIn(spec);
  const covered = new Set(LOCALE_404_CASES.map((item) => item.path));
  for (const item of described) if (!covered.has(item)) failures.push(`locale 404 characteristic path dropped: ${item}`);
  const base = process.env.BASE_URL || "http://localhost:3100";
  for (const expectedCase of LOCALE_404_CASES) {
    const response = await fetch(`${base}${expectedCase.path}`, { redirect: "manual" });
    const html = await response.text();
    const assessed = assess404({
      status: response.status,
      html,
      xRobots: response.headers.get("x-robots-tag") || "",
      expected: expectedCase,
    });
    raw404.push({ path: expectedCase.path, status: response.status, failures: assessed.failures });
  }
  failures.push(...checkRaw404Inventory(raw404, baseline.entries));
}

const report = {
  part,
  pass: failures.length === 0,
  failureCount: failures.length,
  failures,
  observed: {
    pages: pages.length,
    markers,
    raw404,
    pinnedFailures: pinned,
    hansAllowlistFailures: hans,
    missingRoutes,
  },
  inventory: baseline.entries,
};
if (args.out) {
  const out = path.resolve(String(args.out));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`wrote ${out}`);
}
if (failures.length) {
  console.error(`CP1b known baseline FAILED (${failures.length}):`);
  for (const line of failures) console.error(`- ${line}`);
  process.exit(1);
}
console.log(`CP1b known baseline passed (${part}): ${pages.length || "no"} html pages, ${markers.length} marker rows, ${raw404.length} raw 404 probes, ${baseline.entries.length} inventory rows.`);
