#!/usr/bin/env node
/**
 * Guard the homepage initial JavaScript budget and keep lead-form enhancement out of the shared bundle.
 * Run after `next build`:
 *
 *   node scripts/perf/assert-home-bundle.mjs
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { resolveHtmlArtifacts } from "../v52/locale-html-artifacts.mjs";

const BUDGET = { raw: 650_000, gzip: 210_000 };
const LEAD_FORM_MARKERS = ["form_started", "lead_submitted", "weekday-morning", "company_size"];
const DETAIL_PLAYER_MARKERS = ["ExplainerPlayer", "ProductVideoPlayer"];
const root = process.cwd();
const artifacts = resolveHtmlArtifacts(root);
const byPath = new Map(artifacts.records.map((record) => [record.pathname, record]));
const failures = [];

for (const pathname of ["/en", "/zh-hant", "/zh-hans"]) {
  const record = byPath.get(pathname);
  if (!record) {
    failures.push(`${pathname}: missing HTML artifact`);
    continue;
  }
  const html = fs.readFileSync(record.files[0], "utf8");
  const sources = [
    ...new Set(
      [...html.matchAll(/<script[^>]+src="([^"]+)"/g)]
        .map((match) => match[1].split(/[?#]/)[0])
        .filter((src) => src.startsWith("/_next/static/chunks/") && src.endsWith(".js")),
    ),
  ];
  if (!sources.length) failures.push(`${pathname}: no initial JavaScript chunks found`);
  let raw = 0;
  let gzip = 0;
  const code = [];
  for (const src of sources) {
    const file = path.join(root, ".next", src.replace(/^\/_next\//, ""));
    if (!fs.existsSync(file)) {
      failures.push(`${pathname}: missing chunk ${src}`);
      continue;
    }
    const bytes = fs.readFileSync(file);
    raw += bytes.length;
    gzip += zlib.gzipSync(bytes, { level: 9 }).length;
    code.push(bytes.toString("utf8"));
  }
  const joined = code.join("\n");
  for (const marker of LEAD_FORM_MARKERS) {
    if (joined.includes(marker)) failures.push(`${pathname}: initial JS contains lead-form marker ${marker}`);
  }
  for (const marker of DETAIL_PLAYER_MARKERS) {
    if (joined.includes(marker)) failures.push(`${pathname}: initial JS contains detail-player marker ${marker}`);
  }
  if (raw > BUDGET.raw || gzip > BUDGET.gzip) {
    failures.push(`${pathname}: initial JS ${raw} B raw / ${gzip} B gzip exceeds budget ${BUDGET.raw} / ${BUDGET.gzip}`);
  }
  console.log(`${pathname}: ${sources.length} initial chunks, ${raw} B raw, ${gzip} B gzip`);
}

if (failures.length) {
  console.error(failures.map((failure) => `assert-home-bundle: ${failure}`).join("\n"));
  process.exit(1);
}
console.log("assert-home-bundle: initial JS within budget; lead-form and detail-player code is route-local");
