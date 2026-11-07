#!/usr/bin/env node
/**
 * Public internal-note markers that sit outside the 179 allowlisted strings.
 *
 * The 179-file is not extended here. A hit fails the gate. Current baseline
 * hits, if any, stay failures until application code changes in a later phase.
 */
import path from "node:path";
import { checkPublicNotes, loadNotesAllowlist, loadPages, localeOf, parseArgs, repoRoot } from "./cp1-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const notes = loadNotesAllowlist();
if (notes.failures.length) {
  console.error(notes.failures.join("\n"));
  process.exit(1);
}
const appDir = path.resolve(args.app || path.join(repoRoot, ".next/server/app"));
const pages = loadPages(appDir).filter((page) => localeOf(page.route));
if (!pages.length) {
  console.error(`No locale pages in ${appDir}.`);
  process.exit(2);
}
const { markers } = checkPublicNotes(pages, notes.entries);
if (!markers.length) {
  console.log("No public-note markers outside the 179 allowlisted occurrences.");
  process.exit(0);
}
const lines = markers.map((hit) => `${hit.route}\t${hit.marker}`);
const unique = [...new Set(lines)];
console.error(`Public-note marker gate FAILED (${markers.length} hits, ${unique.length} unique). These are not in the 179 allowlist and are not exempted:`);
for (const line of unique.slice(0, 40)) console.error(`- ${line}`);
if (unique.length > 40) console.error(`- … ${unique.length - 40} more`);
process.exit(1);
