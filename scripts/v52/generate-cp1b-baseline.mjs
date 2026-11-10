#!/usr/bin/env node
/**
 * Build scripts/v52/fixtures/known-baseline.json from the HTML in .next.
 * Refuses an unclassified marker instead of waiving it.
 *
 *   node scripts/v52/generate-cp1b-baseline.mjs
 *   node scripts/v52/generate-cp1b-baseline.mjs --merge-404=docs/next-phase-3cd554d/cp1/404-observed.json
 *   node scripts/v52/generate-cp1b-baseline.mjs --keep-kh-pins
 *
 * --keep-kh-pins: the Knowledge Hub title/description pins changed what the build emits, so the
 * 73 KHM and 146 OG rows can no longer be rebuilt from .next. With this flag those rows are carried
 * over from the existing fixture unchanged (assert-known-baseline still validates every one of
 * them), and the marker rows and the M20 rows are rebuilt from the build.
 */
import fs from "node:fs";
import path from "node:path";
import {
  LOCALE_404_CASES,
  checkPublicNotes,
  extractPublicMeta,
  loadMetadataAllowlist,
  loadNotesAllowlist,
  loadPages,
  localeOf,
  parseArgs,
  repoRoot,
  tradChars,
} from "./cp1-lib.mjs";
import {
  CANONICAL_ORIGIN,
  KH_NOTICE,
  baselinePath,
  classifyMarker,
  dataIssueFor,
  expectedEmittedValue,
  hansArticleSource,
  loadArticleIndex,
  sha256,
} from "./cp1b-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const appDir = path.resolve(args.app || path.join(repoRoot, ".next/server/app"));
const pages = loadPages(appDir).filter((page) => localeOf(page.route));
if (!pages.length) {
  console.error(`No locale pages in ${appDir}`);
  process.exit(2);
}
const notes = loadNotesAllowlist();
const observed = checkPublicNotes(pages, notes.entries).markers;
const unknown = [];
const fixed = [];
const open = [];
for (const row of observed) {
  const classified = classifyMarker(row);
  if (!classified) {
    unknown.push(row);
    continue;
  }
  const base = {
    kind: "marker",
    httpClass: "2xx",
    route: row.route,
    location: row.location,
    marker: row.marker,
    value: row.value,
    count: row.count,
    owner: classified.owner,
    resolvingCp: classified.resolvingCp,
  };
  if (classified.assign === "fixed") fixed.push({ ...base, id: classified.id });
  else open.push({ ...base, prefix: classified.prefix });
}
if (unknown.length) {
  console.error(`Unclassified markers (${unknown.length}). Not waived:`);
  for (const row of unknown) console.error(`${row.route}\t${row.location}\t${row.marker}\t${row.value.slice(0, 160)}`);
  process.exit(1);
}

const width = { CHR: 5, FTR: 5, OG: 3, M20: 3, INS: 3, TID: 3, NAP: 3, OCC: 3 };
const counters = {};
open.sort((a, b) => `${a.prefix}\t${a.route}\t${a.location}\t${a.marker}\t${a.value}`.localeCompare(`${b.prefix}\t${b.route}\t${b.location}\t${b.marker}\t${b.value}`));
for (const row of open) {
  counters[row.prefix] = (counters[row.prefix] || 0) + 1;
  row.id = `${row.prefix}-${String(counters[row.prefix]).padStart(width[row.prefix] || 3, "0")}`;
  delete row.prefix;
}

const index = loadArticleIndex();
const allowPaths = new Set(loadMetadataAllowlist().entries.map((entry) => entry.path));
const khm = [];
const social = [];
const m20 = [];
const unclassifiedMeta = [];
for (const page of pages) {
  if (!page.route.startsWith("/zh-hans/")) continue;
  const meta = extractPublicMeta(page.html);
  const slug = page.route.startsWith("/zh-hans/knowledge-hub/") ? page.route.split("/").pop() : "";
  const found = slug ? hansArticleSource(index, slug) : null;
  const fields = ["title", "meta_desc", "og:title", "og:description", "twitter:title", "twitter:description"];
  for (const field of fields) {
    const value = meta[field] || "";
    if (!value || !tradChars(value).length) continue;
    if (found && !found.hasZhHans && (field === "title" || field === "meta_desc" || field.startsWith("og:") || field.startsWith("twitter:"))) {
      const expected = expectedEmittedValue(found.meta, field);
      const canonical = `${CANONICAL_ORIGIN}/${found.source}/knowledge-hub/${slug}`;
      if (!page.html.includes(KH_NOTICE)) {
        console.error(`missing notice on ${page.route}`);
        process.exit(1);
      }
      if (value !== expected) {
        console.error(`meta != source on ${page.route} ${field}\n emitted ${value}\n source  ${expected}`);
        process.exit(1);
      }
      if (meta.canonical !== canonical) {
        console.error(`canonical != source URL on ${page.route}: ${meta.canonical} != ${canonical}`);
        process.exit(1);
      }
      const issue = dataIssueFor(slug, found.source);
      const recordField = field === "title" || field.endsWith("title") ? "title" : "summary";
      const row = {
        kind: field === "title" || field === "meta_desc" ? "kh-fallback" : "kh-social",
        httpClass: "2xx",
        route: page.route,
        field,
        value,
        valueSha256: sha256(value),
        sourceRecord: `content/legacy/article-index.json#${slug}/${found.source}/${recordField}`,
        canonical,
        owner: "Fiona",
        resolvingCp: "CP2",
        dataIssue: issue,
        verifiedEnglish: false,
      };
      if (row.kind === "kh-fallback") khm.push(row);
      else social.push(row);
      continue;
    }
    if (allowPaths.has(page.route) && (field === "title" || field === "meta_desc")) continue;
    if (allowPaths.has(page.route)) {
      m20.push({
        kind: "m20-social",
        httpClass: "2xx",
        route: page.route,
        field,
        value,
        valueSha256: sha256(value),
        owner: "Fiona",
        resolvingCp: "baseline only; distinct from the 20-page 39-field allowlist; no content fix in CP1b",
        verifiedEnglish: false,
      });
      continue;
    }
    unclassifiedMeta.push(`${page.route} ${field}`);
  }
}
if (unclassifiedMeta.length) {
  console.error(`Unclassified zh-hans Traditional metadata (${unclassifiedMeta.length}). Not waived:`);
  for (const line of unclassifiedMeta) console.error(line);
  process.exit(1);
}
const keepKhPins = Boolean(args["keep-kh-pins"]);
if (keepKhPins) {
  const previous = JSON.parse(fs.readFileSync(baselinePath, "utf8")).entries || [];
  const kept = (kind) => previous.filter((entry) => entry.kind === kind);
  khm.splice(0, khm.length, ...kept("kh-fallback"));
  social.splice(0, social.length, ...kept("kh-social"));
  if (social.length !== 146) {
    console.error(`kept OG rows ${social.length} != 146`);
    process.exit(1);
  }
}
khm.sort((a, b) => `${a.route}\t${a.field}`.localeCompare(`${b.route}\t${b.field}`));
if (khm.length !== 73) {
  console.error(`KHM fields ${khm.length} != 73`);
  process.exit(1);
}
if (!keepKhPins) {
  khm.forEach((row, index) => {
    row.id = `KHM-${String(index + 1).padStart(3, "0")}`;
  });
  social.sort((a, b) => `${a.route}\t${a.field}`.localeCompare(`${b.route}\t${b.field}`));
  social.forEach((row, index) => {
    row.id = `OG-${String(index + 1).padStart(3, "0")}`;
  });
}
m20.sort((a, b) => `${a.route}\t${a.field}`.localeCompare(`${b.route}\t${b.field}`));
m20.forEach((row, index) => {
  row.id = `M20-${String(index + 1).padStart(3, "0")}`;
});

let raw404 = [];
if (args["merge-404"]) {
  raw404 = JSON.parse(fs.readFileSync(path.resolve(String(args["merge-404"])), "utf8"));
} else if (fs.existsSync(baselinePath)) {
  const previous = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
  raw404 = (previous.entries || []).filter((entry) => entry.kind === "raw-404");
}
// With --keep-kh-pins the 404 rows are whatever the fixture already holds, including none.
if (!raw404.length && !keepKhPins) {
  raw404 = LOCALE_404_CASES.map((item, index) => ({
    id: `404-${String(index + 1).padStart(2, "0")}`,
    kind: "raw-404",
    httpClass: "404",
    path: item.path,
    owner: "CP2 C3",
    resolvingCp: "CP2 C3",
    failures: [],
  }));
}

const entries = [...fixed, ...open, ...khm, ...social, ...m20, ...raw404];
const doc = {
  provenance: {
    note: "Exact CP1b baseline. 2xx rows are separate from raw 404 rows. The 73 KHM title/meta_desc fields are not the 20-page allowlist and do not include og/twitter.",
    occurrencesAreExact: true,
    wildcards: false,
  },
  entries,
};
fs.writeFileSync(baselinePath, `${JSON.stringify(doc, null, 2)}\n`);
const counts = {};
for (const entry of entries) counts[entry.id.replace(/-\d+$/, "")] = (counts[entry.id.replace(/-\d+$/, "")] || 0) + 1;
console.log(`wrote ${baselinePath}`);
console.log(JSON.stringify(counts));
