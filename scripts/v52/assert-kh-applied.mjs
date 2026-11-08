#!/usr/bin/env node
/**
 * Read a production build and check the 225 knowledge-hub pins against the HTML.
 *
 *   node scripts/v52/assert-kh-applied.mjs --out=/path/results.json
 */
import fs from "node:fs";
import path from "node:path";
import {
  extractPublicMeta,
  loadPages,
  parseArgs,
  repoRoot,
} from "./cp1-lib.mjs";
import {
  CANONICAL_ORIGIN,
  KH_MANIFEST_SHA256,
  KH_NOTICE,
  KH_PIN_COUNT,
  KH_SHARED_FIELDS,
  KH_TITLE_HOLDS,
  expectedEmittedValue,
  extractProseHtml,
  hansArticleSource,
  khBodySha256,
  loadArticleIndex,
  loadMetaOverrides,
  renderArticleBodyHtml,
  selectorTexts,
  sha256,
} from "./cp1b-lib.mjs";

const args = parseArgs(process.argv.slice(2));
const appDir = path.join(repoRoot, ".next/server/app");
const policy = loadMetaOverrides();
const index = loadArticleIndex();
const provenance = JSON.parse(fs.readFileSync(path.join(repoRoot, "scripts/v52/fixtures/kh-fallback-provenance.json"), "utf8"));
const bodies = {
  en: JSON.parse(fs.readFileSync(path.join(repoRoot, "content/legacy/articles-en.json"), "utf8")),
  "zh-hant": JSON.parse(fs.readFileSync(path.join(repoRoot, "content/legacy/articles-zh-hant.json"), "utf8")),
};
const pages = new Map(loadPages(appDir).map((page) => [page.route, page]));
const results = [];
const holds = [];
const bodyResults = [];
const shared = [];
let failed = 0;

function add(list, row) {
  list.push(row);
  if (!row.ok) failed += 1;
}

const doc = JSON.parse(fs.readFileSync(path.join(repoRoot, "scripts/v52/fixtures/kh-meta-overrides.json"), "utf8"));
if (policy.failures.length || policy.entries.length !== KH_PIN_COUNT || policy.applyAuthorized !== true || doc.manifestSha256 !== KH_MANIFEST_SHA256) {
  add(results, { target_id: "manifest", route: "", field: "", selector: "", expectedCount: 0, count: 0, actualSha256: "", newHash: "", ok: false });
}
if (doc.manifestSha256 !== KH_MANIFEST_SHA256 || doc.entries.length !== KH_PIN_COUNT) {
  add(results, { target_id: "manifest", ok: false, reason: "manifest binding" });
}

for (const entry of doc.entries) {
  const page = pages.get(entry.route);
  const html = page?.html || "";
  const matches = page ? selectorTexts(html, entry.selector) : null;
  const actual = page ? (extractPublicMeta(html)[entry.field] ?? "") : "";
  const actualSha256 = sha256(actual);
  const row = {
    target_id: entry.target_id,
    route: entry.route,
    field: entry.field,
    selector: entry.selector,
    expectedCount: entry.expectedCount,
    count: matches ? matches.length : 0,
    actualSha256,
    newHash: entry.newHash,
    ok: Boolean(page) && matches?.length === entry.expectedCount && matches.every((text) => text === entry.literal) && actual === entry.literal && actualSha256 === entry.newHash,
  };
  add(results, row);
}

for (const slug of KH_TITLE_HOLDS) {
  const route = `/zh-hans/knowledge-hub/${slug}`;
  const page = pages.get(route);
  const found = hansArticleSource(index, slug);
  for (const field of ["title", "og:title", "twitter:title"]) {
    const expected = found?.meta ? expectedEmittedValue(found.meta, field) : "";
    const actual = page ? (extractPublicMeta(page.html)[field] ?? "") : "";
    add(holds, {
      slug,
      route,
      field,
      actualSha256: sha256(actual),
      sourceSha256: sha256(expected),
      ok: actual === expected && expected.length > 0,
    });
  }
}

const articles = index.filter((item) => {
  const found = hansArticleSource(index, item.slug);
  return found && !found.hasZhHans && found.meta;
});
for (const article of articles) {
  const found = hansArticleSource(index, article.slug);
  const route = `/zh-hans/knowledge-hub/${article.slug}`;
  const page = pages.get(route);
  const pin = provenance.bodies[article.slug];
  const blocks = bodies[found.source]?.[article.slug];
  const sourceHash = Array.isArray(blocks) ? khBodySha256(blocks) : "";
  const rendered = Array.isArray(blocks) ? sha256(renderArticleBodyHtml(blocks, { slug: article.slug, source: found.source, locale: "zh-hans", index })) : "";
  const prose = page ? extractProseHtml(page.html) : null;
  const proseHash = prose == null ? "" : sha256(prose);
  const canonical = `${CANONICAL_ORIGIN}/${found.source}/knowledge-hub/${article.slug}`;
  const meta = page ? extractPublicMeta(page.html) : {};
  add(bodyResults, {
    slug: article.slug,
    sourceSha256: sourceHash,
    renderedSha256: proseHash,
    notice: Boolean(page && page.html.includes(KH_NOTICE)),
    canonical: meta.canonical || "",
    ok: pin?.bodySha256 === sourceHash && pin?.renderedBodySha256 === rendered && proseHash === pin.renderedBodySha256 && page?.html.includes(KH_NOTICE) && meta.canonical === canonical,
  });
  for (const field of KH_SHARED_FIELDS) {
    const expected = expectedEmittedValue(found.meta, field);
    const actual = page ? (extractPublicMeta(page.html)[field] ?? "") : "";
    const hit = doc.entries.find((entry) => entry.route === route && entry.field === field);
    const held = KH_TITLE_HOLDS.includes(article.slug) && field.endsWith("title");
    const ok = held ? actual === expected : Boolean(hit) && actual === hit.literal && sha256(actual) === hit.newHash;
    add(shared, { route, field, held, actualSha256: sha256(actual), ok });
  }
}

const report = {
  head: "",
  pins: results.length,
  pinsOk: results.filter((row) => row.ok).length,
  holds: holds.length,
  holdsOk: holds.filter((row) => row.ok).length,
  bodies: bodyResults.length,
  bodiesOk: bodyResults.filter((row) => row.ok).length,
  shared: shared.length,
  sharedOk: shared.filter((row) => row.ok).length,
  failed,
  results,
  holdsDetail: holds,
  bodyResults,
  sharedResults: shared,
};
if (args.out) fs.writeFileSync(args.out, `${JSON.stringify(report, null, 2)}\n`);
console.log(`pins ${report.pinsOk}/${report.pins} holds ${report.holdsOk}/${report.holds} bodies ${report.bodiesOk}/${report.bodies} shared ${report.sharedOk}/${report.shared} failed ${failed}`);
if (report.pins !== KH_PIN_COUNT || report.holds !== 3 || report.bodies !== 38 || report.shared !== 152 || failed) process.exit(1);
