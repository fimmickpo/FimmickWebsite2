#!/usr/bin/env node
/**
 * Phase 2A scan scope gate: /scan runs the real free GEO readiness scan and keeps
 * the separate consultation request form posting to /api/scan. Read-only; it fails
 * if the scan page content, metadata or route contract drifts back to the Option A
 * consultation-only page.
 *
 *   node scripts/v52/geo-scan-check.mjs
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const readText = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const readJson = (rel) => JSON.parse(readText(rel));
const failures = [];
const fail = (message) => failures.push(message);

const LOCALES = ["en", "zh-hant", "zh-hans"];
const SCAN_CTA = {
  en: "Run the free GEO scan",
  "zh-hant": "免費執行 GEO 掃描",
  "zh-hans": "免费执行 GEO 扫描",
};
const CONSULT_CTA = {
  en: "Request a GEO consultation",
  "zh-hant": "預約 GEO 就緒度諮詢",
  "zh-hans": "预约 GEO 就绪度咨询",
};
const FORBIDDEN = [
  [/not an instant scan|並非即時掃描|并非即时扫描/i, "the Option A consultation-only disclaimer"],
  [/Start a GEO readiness scan|開始 GEO 就緒度體檢|开始 GEO 就绪度体检/, "the retired consultation-only CTA label"],
];

function walk(nodes, visit) {
  for (const node of nodes ?? []) {
    if (!node || typeof node !== "object") continue;
    visit(node);
    if (Array.isArray(node.c)) walk(node.c, visit);
  }
}

function textOf(node) {
  if (typeof node === "string") return node;
  if (!node || typeof node !== "object") return "";
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  return textOf(node.c);
}

function hasSlot(nodes, slot) {
  let found = false;
  walk(nodes, (node) => {
    if (node.slot === slot) found = true;
  });
  return found;
}

const sync = spawnSync(process.execPath, [path.join(root, "scripts/v52/geo-scan-content.mjs"), "--check"], {
  cwd: root,
  encoding: "utf8",
});
if (sync.status !== 0) {
  fail(`geo-scan-content --check failed:\n${`${sync.stdout}${sync.stderr}`.trim()}`);
}

const forms = readJson("content/v52/pages/forms.json");
for (const locale of LOCALES) {
  const tree = forms.scan?.[locale];
  if (!Array.isArray(tree) || tree.length === 0) {
    fail(`forms.scan.${locale} is missing`);
    continue;
  }
  const nodes = [];
  walk(tree, (node) => nodes.push(node));

  const heroLinks = nodes.filter((node) => node.el === "a" && /\bbtn-(primary|secondary)\b/.test(String(node.cls ?? "")));
  const primary = heroLinks.find((node) => /\bbtn-primary\b/.test(String(node.cls ?? "")));
  const secondary = heroLinks.find((node) => /\bbtn-secondary\b/.test(String(node.cls ?? "")));
  if (primary?.href !== "#geo-scan") fail(`${locale} /scan hero primary CTA does not target #geo-scan`);
  if (textOf(primary).replace(/\s+/g, " ").trim() !== SCAN_CTA[locale]) fail(`${locale} /scan hero primary CTA label drifted`);
  if (secondary?.href !== "#results-call") fail(`${locale} /scan hero secondary CTA does not target #results-call`);
  if (textOf(secondary).replace(/\s+/g, " ").trim() !== CONSULT_CTA[locale]) fail(`${locale} /scan hero secondary CTA label drifted`);

  if (!nodes.some((node) => node.id === "geo-scan") || !hasSlot(tree, "geo-scan")) {
    fail(`${locale} /scan has no #geo-scan scanner slot`);
  }
  if (!nodes.some((node) => node.id === "results-call") || !hasSlot(tree, "scan-form")) {
    fail(`${locale} /scan has no #results-call consultation form slot`);
  }

  const copy = textOf(tree).replace(/\s+/g, " ");
  for (const [pattern, label] of FORBIDDEN) {
    if (pattern.test(copy)) fail(`${locale} /scan still contains ${label}`);
  }
}

const catalog = readJson("content/v52/catalog.json");
for (const locale of LOCALES) {
  const doc = locale === "zh-hans" ? catalog.hans?.scan : catalog.pages?.scan?.[locale];
  if (!doc?.title || !doc?.description) {
    fail(`catalog scan metadata missing for ${locale}`);
    continue;
  }
  const meta = `${doc.title} ${doc.description}`;
  if (!/scan|掃描|扫描/i.test(meta) || !/consult|諮詢|咨询|free|免費|免费/i.test(meta)) {
    fail(`catalog scan metadata for ${locale} does not mention the scan and consultation`);
  }
  for (const [pattern, label] of FORBIDDEN) {
    if (pattern.test(meta)) fail(`catalog scan metadata for ${locale} contains ${label}`);
  }
}

const home = readJson("content/v52/pages/home.json");
for (const locale of LOCALES) {
  const copy = textOf(home.home?.[locale]).replace(/\s+/g, " ");
  for (const [pattern, label] of FORBIDDEN) {
    if (pattern.test(copy)) fail(`home copy (${locale}) still contains ${label}`);
  }
}

const route = readText("app/api/geo-scan/route.ts");
if (!/export const maxDuration = 60;/.test(route)) fail("app/api/geo-scan/route.ts must keep maxDuration = 60");
if (!/const MAX_PER_WINDOW = 5;/.test(route) || !/const WINDOW_MS = 10 \* 60 \* 1000;/.test(route)) {
  fail("app/api/geo-scan/route.ts must keep the 5-per-10-minute scan limit");
}
if (!/scope: "geo-scan"/.test(route)) fail('app/api/geo-scan/route.ts must keep scope: "geo-scan"');

const leadRoute = readText("app/api/scan/route.ts");
if (!/createLeadHandler\(\{ type: "scan_call_request"/.test(leadRoute)) {
  fail("app/api/scan/route.ts must keep the scan_call_request consultation lead handler");
}

if (failures.length) {
  console.error(`geo-scan-check: FAILED (${failures.length})\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("geo-scan-check: free scan + consultation contract is intact in all locales");
