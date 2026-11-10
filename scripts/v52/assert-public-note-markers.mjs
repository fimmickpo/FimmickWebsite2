#!/usr/bin/env node
/**
 * Full-DOM markers outside the 169 main-text allowlist.
 * Known rows pass only when they exactly match the baseline inventory.
 * A new row fails. A missing known row fails. Nothing is blanket-exempted.
 */
import path from "node:path";
import { checkPublicNotes, loadNotesAllowlist, loadPages, localeOf, parseArgs, repoRoot } from "./cp1-lib.mjs";
import { checkMarkerInventory, loadBaseline } from "./cp1b-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const notes = loadNotesAllowlist();
const baseline = loadBaseline();
if (notes.failures.length || baseline.failures.length) {
  console.error([...notes.failures, ...baseline.failures].join("\n"));
  process.exit(1);
}
const appDir = path.resolve(args.app || path.join(repoRoot, ".next/server/app"));
const pages = loadPages(appDir).filter((page) => localeOf(page.route));
if (!pages.length) {
  console.error(`No locale pages in ${appDir}.`);
  process.exit(2);
}
const { markers } = checkPublicNotes(pages, notes.entries);
const failures = checkMarkerInventory(markers, baseline.entries);
if (failures.length) {
  console.error(`Public-note marker gate FAILED (${failures.length}):`);
  for (const line of failures) console.error(`- ${line}`);
  process.exit(1);
}
console.log(`Public-note markers match the exact baseline (${markers.length} rows, including header, footer, and nav).`);
