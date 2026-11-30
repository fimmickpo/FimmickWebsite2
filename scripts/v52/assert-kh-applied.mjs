#!/usr/bin/env node
/**
 * Read a production build and check the 228 knowledge-hub pins against the HTML.
 * Title holds (KH_TITLE_HOLDS) are checked against the source; there are none since
 * the Reels titles became pins on 30 Nov 2026.
 *
 *   node scripts/v52/assert-kh-applied.mjs --out=/path/results.json
 */
import { execFileSync } from "node:child_process";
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
  KH_NOTICE,
  KH_PIN_COUNT,
  KH_SHARED_FIELDS,
  KH_TITLE_HOLDS,
  authorizedManifestPath,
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
const social = [];
let failed = 0;

function add(list, row) {
  list.push(row);
  if (!row.ok) failed += 1;
}

const doc = JSON.parse(fs.readFileSync(path.join(repoRoot, "scripts/v52/fixtures/kh-meta-overrides.json"), "utf8"));
const bindingOk = policy.applyAuthorized === true && policy.entries.length === KH_PIN_COUNT && policy.failures.length === 0;
if (!bindingOk) failed += 1;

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
    add(social, { route, field, held, actualSha256: sha256(actual), ok });
  }
}

const BRAND_FIELDS = {
  "application-name": "meta[name=application-name]",
  "og:site_name": "meta[property=og:site_name]",
  "og:image:alt": "meta[property=og:image:alt]",
  "twitter:image:alt": "meta[name=twitter:image:alt]",
};
const manifest = JSON.parse(fs.readFileSync(authorizedManifestPath, "utf8"));
const brandHolds = (manifest.holds || []).filter((hold) => Object.hasOwn(BRAND_FIELDS, hold.field));
const brandNoWrite = [];
for (const hold of brandHolds) {
  const page = pages.get(hold.route);
  const selector = BRAND_FIELDS[hold.field];
  const matches = page ? selectorTexts(page.html, selector) : null;
  const actual = matches?.length === 1 ? matches[0] : "";
  add(brandNoWrite, {
    target_id: hold.target_id,
    route: hold.route,
    field: hold.field,
    selector,
    count: matches ? matches.length : 0,
    actualSha256: sha256(actual),
    oldHash: hold.old_value_sha256,
    ok: matches?.length === 1 && sha256(actual) === hold.old_value_sha256 && hold.action === "no-write",
  });
}

function gitRev(spec) {
  try {
    return execFileSync("git", ["rev-parse", spec], { cwd: repoRoot, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}
const head = gitRev("HEAD");
const tree = gitRev("HEAD^{tree}");
const buildIdPath = path.join(repoRoot, ".next/BUILD_ID");
const buildId = fs.existsSync(buildIdPath) ? fs.readFileSync(buildIdPath, "utf8").trim() : "";
if (!head || !tree || !buildId) failed += 1;

if (args.custody) {
  const htmlDir = path.join(args.custody, "html");
  fs.mkdirSync(htmlDir, { recursive: true });
  const sourceBodies = {};
  for (const article of articles) {
    const found = hansArticleSource(index, article.slug);
    const route = `/zh-hans/knowledge-hub/${article.slug}`;
    const page = pages.get(route);
    const blocks = bodies[found.source]?.[article.slug];
    fs.writeFileSync(path.join(htmlDir, `${article.slug}.html`), faithfulHtml(page?.html || ""));
    sourceBodies[article.slug] = { source: found.source, blocks };
  }
  fs.writeFileSync(path.join(args.custody, "source-bodies.json"), `${JSON.stringify(sourceBodies)}\n`);
  fs.copyFileSync(path.join(repoRoot, "scripts/v52/fixtures/kh-fallback-provenance.json"), path.join(args.custody, "kh-fallback-provenance.json"));
}

function faithfulHtml(html) {
  const headEnd = html.indexOf("</head>");
  const headHtml = headEnd >= 0 ? html.slice(0, headEnd + "</head>".length) : "";
  const noticeAt = html.indexOf(KH_NOTICE);
  let notice = "";
  if (noticeAt >= 0) {
    const from = html.lastIndexOf("<div", noticeAt);
    const to = html.indexOf("</div>", noticeAt);
    if (from >= 0 && to > from) notice = html.slice(from, to + "</div>".length);
  }
  const proseClass = html.indexOf('class="prose"');
  let prose = "";
  if (proseClass >= 0) {
    const from = html.lastIndexOf("<div", proseClass);
    const open = html.indexOf(">", from);
    const to = html.indexOf("</div>", open);
    if (from >= 0 && to > from) prose = html.slice(from, to + "</div>".length);
  }
  return `<!DOCTYPE html>${headHtml}<body>${notice}${prose}</body></html>\n`;
}

const socialAuthorized = social.filter((row) => row.ok && row.held === false).length;
const socialHeld = social.filter((row) => row.ok && row.held === true).length;
const report = {
  head,
  tree,
  buildId,
  bindingOk,
  pins: results.length,
  pinsOk: results.filter((row) => row.ok).length,
  holds: holds.length,
  holdsOk: holds.filter((row) => row.ok).length,
  bodies: bodyResults.length,
  bodiesOk: bodyResults.filter((row) => row.ok).length,
  socialTargets: social.length,
  socialTargetsOk: social.filter((row) => row.ok).length,
  socialAuthorized,
  socialHeld,
  brandNoWrite: brandNoWrite.length,
  brandNoWriteOk: brandNoWrite.filter((row) => row.ok).length,
  note: "brandNoWrite is the original 152 shared-brand no-write fields (application-name, og:site_name, og:image:alt, twitter:image:alt). socialTargets is the separate 152 article og/twitter title and description slots: all 152 are authorized pins since the Reels og/twitter titles (KHT-204/208) were pinned on 30 Nov 2026, so none is held. The counts match; the sets do not.",
  failed,
  results,
  holdsDetail: holds,
  bodyResults,
  socialResults: social,
  brandNoWriteResults: brandNoWrite,
};
if (args.out) fs.writeFileSync(args.out, `${JSON.stringify(report, null, 2)}\n`);
console.log(`head ${head} tree ${tree} build ${buildId}`);
console.log(`pins ${report.pinsOk}/${report.pins} holds ${report.holdsOk}/${report.holds} bodies ${report.bodiesOk}/${report.bodies} social ${report.socialTargetsOk}/${report.socialTargets} authorized ${socialAuthorized} held ${socialHeld} brand-no-write ${report.brandNoWriteOk}/${report.brandNoWrite} failed ${failed}`);
const expectedHeld = KH_TITLE_HOLDS.length * 2;
if (!head || !tree || !buildId || !bindingOk || report.pins !== KH_PIN_COUNT || report.holds !== KH_TITLE_HOLDS.length * 3 || report.bodies !== 38 || report.socialTargets !== 152 || socialAuthorized !== 152 - expectedHeld || socialHeld !== expectedHeld || report.brandNoWrite !== 152 || failed) process.exit(1);
