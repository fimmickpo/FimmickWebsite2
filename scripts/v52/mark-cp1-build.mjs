#!/usr/bin/env node
/**
 * Record that this job's build step finished, so the layer1 writer can tell
 * a measured .next from a missing or leftover one.
 *   node scripts/v52/mark-cp1-build.mjs --kind=production
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs, repoRoot } from "./cp1-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const kind = String(args.kind || "");
if (kind !== "production" && kind !== "review") {
  console.error("mark-cp1-build requires --kind=production or --kind=review");
  process.exit(1);
}
const buildIdPath = path.join(repoRoot, ".next/BUILD_ID");
if (!fs.existsSync(buildIdPath)) {
  console.error("mark-cp1-build found no .next/BUILD_ID");
  process.exit(1);
}
const buildId = fs.readFileSync(buildIdPath, "utf8").trim();
if (!buildId) {
  console.error("mark-cp1-build found an empty BUILD_ID");
  process.exit(1);
}
const out = path.join(repoRoot, "cp1b-inventory", `build-${kind}.json`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify({ kind, buildId }, null, 2)}\n`);
console.log(`marked ${kind} build ${buildId}`);
