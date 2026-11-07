#!/usr/bin/env node
/**
 * Raw 404 gate. Fetches the locale 404 characteristic paths and checks HTTP
 * status, html lang, server header, and noindex on the response body.
 * Browser tests in tests/e2e/craft.spec.ts stay as they are; this does not
 * replace them. BASE_URL defaults to http://localhost:3100.
 */
import fs from "node:fs";
import path from "node:path";
import { LOCALE_404_CASES, assess404, characteristicPathsIn, repoRoot } from "./cp1-lib.mjs";

const base = process.env.BASE_URL || "http://localhost:3100";
const spec = fs.readFileSync(path.join(repoRoot, "tests/e2e/craft.spec.ts"), "utf8");
const described = characteristicPathsIn(spec);
const covered = new Set(LOCALE_404_CASES.map((item) => item.path));
const missing = described.filter((item) => !covered.has(item));
if (missing.length) {
  console.error(`locale 404 characteristic paths are missing from the raw gate: ${missing.join(", ")}`);
  process.exit(1);
}

const results = [];
for (const expected of LOCALE_404_CASES) {
  const response = await fetch(`${base}${expected.path}`, { redirect: "manual" });
  const html = await response.text();
  const assessed = assess404({
    status: response.status,
    html,
    xRobots: response.headers.get("x-robots-tag") || "",
    expected,
  });
  results.push({
    path: expected.path,
    status: response.status,
    failures: assessed.failures,
    headingPresent: assessed.headingPresent,
  });
}

const failed = results.filter((item) => item.failures.length);
for (const item of results) {
  const mark = item.failures.length ? "FAIL" : "PASS";
  console.log(`${mark} ${item.status} ${item.path}${item.failures.length ? `: ${item.failures.join("; ")}` : ""}`);
}
if (failed.length) {
  console.error(`Locale 404 raw gate FAILED on ${failed.length} of ${results.length} URLs.`);
  process.exit(1);
}
console.log(`Locale 404 raw gate passed for ${results.length} URLs.`);
