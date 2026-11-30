#!/usr/bin/env node
/**
 * Negative proofs for the CP1 gates.
 *
 *   node scripts/v52/prove-cp1-gates.mjs --fixtures
 *   node scripts/v52/prove-cp1-gates.mjs --live
 *   node scripts/v52/prove-cp1-gates.mjs --fixtures --write=docs/next-phase-3cd554d/cp1/negative-proofs
 *
 * Fixtures are temporary files. A mutation must fail and the restored file
 * must pass. Nothing broken is written into the repository.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import {
  GLOBAL_404_H1,
  LOCALE_404_CASES,
  assess404,
  characteristicPathsIn,
  checkHansMetadata,
  checkPublicNotes,
  checkReviewIndexability,
  checkRouteLocaleNav,
  loadNotesAllowlist,
  loadPages,
  mainPresenceFailures,
  markerHits,
  parseArgs,
  repoRoot,
  textSegments,
  xRobotsHeaderValues,
} from "./cp1-lib.mjs";
import {
  baselineShapeFailures,
  CANONICAL_ORIGIN,
  KH_MANIFEST_SHA256,
  KH_PIN_COUNT,
  KH_SHARED_FIELDS,
  KH_SOURCE_TITLE_SLUGS,
  KH_TITLE_HOLDS,
  checkExpectedRoutes,
  checkKhSourceProtection,
  checkMarkerInventory,
  checkPinnedMeta,
  checkRaw404Inventory,
  dataIssueFor,
  expectedEmittedValue,
  hansArticleSource,
  loadArticleIndex,
  loadBaseline,
  loadMetaOverrides,
  metaOverrideDocumentFailures,
  metaOverridePath,
  renderArticleBodyHtml,
  sha256,
} from "./cp1b-lib.mjs";
import { spawnGroup } from "./server-group.mjs";

const args = parseArgs(process.argv.slice(2));
const FIXTURE_POLICY = { applyAuthorized: false, entries: [], failures: [] };
const REELS_SLUG = "instagram-2022-top-10-hashtags-reels-and-selection-tips";
const REELS_ROUTE = `/zh-hans/knowledge-hub/${REELS_SLUG}`;
/** Site owner's decision, 30 Nov 2026: drop the count. KHT-201/204/208 are ordinary pins. */
const REELS_TITLE_PINS = [
  ["KHT-201", "title", "Instagram：最热门 Instagram Reels Hashtags | FIMMICK"],
  ["KHT-204", "og:title", "Instagram：最热门 Instagram Reels Hashtags"],
  ["KHT-208", "twitter:title", "Instagram：最热门 Instagram Reels Hashtags"],
];
/**
 * Fixture-only title hold. KH_TITLE_HOLDS is empty since the Reels titles became pins,
 * so the veto is exercised by passing this list as options.titleHolds. The Reels slug
 * stands in because it is a real fallback article with title debt rows.
 */
const FIXTURE_TITLE_HOLDS = [REELS_SLUG];
const HOLD_OPTIONS = { titleHolds: FIXTURE_TITLE_HOLDS };
const logs = [];
const log = (line) => {
  logs.push(line);
  console.log(line);
};

function fail(message) {
  throw new Error(message);
}

function mustFail(label, failures) {
  if (!failures.length) fail(`${label} was expected to FAIL`);
  log(`FAIL ${label}: ${failures[0]}`);
}

/** The failure list must name the target and must not include a different defect. */
function mustFailOnly(label, failures, expected) {
  const hits = failures.filter((line) => line.includes(expected));
  const other = failures.filter((line) => !line.includes(expected));
  if (!hits.length) fail(`${label} did not fail for ${expected}: ${failures.join(" | ") || "no failures"}`);
  if (other.length) fail(`${label} also failed for an unrelated reason: ${other.join(" | ")}`);
  log(`FAIL ${label}: ${hits[0]}`);
}

function mustPass(label, failures) {
  if (failures.length) fail(`${label} was expected to PASS (${failures[0]})`);
  log(`PASS ${label}`);
}

const navHtml = (href = "/zh-hans/example") => `<!doctype html><html lang="en"><body>
<header class="site-header">
<nav class="lang" aria-label="Language"><a href="/en/example" lang="en" hreflang="en">EN</a><a href="/zh-hant/example" lang="zh-Hant" hreflang="zh-Hant">繁</a><a href="${href}" lang="zh-Hans" hreflang="zh-Hans">简</a></nav>
</header>
<nav class="mm-lang" aria-label="Language"><a href="/en/example" lang="en" hreflang="en">EN</a><a href="/zh-hant/example" lang="zh-Hant" hreflang="zh-Hant">繁</a><a href="${href}" lang="zh-Hans" hreflang="zh-Hans">简</a></nav>
<main><p>Example</p></main>
</body></html>`;

function proveNav() {
  const route = "/en/example";
  const original = navHtml();
  mustPass("locale nav fixture", checkRouteLocaleNav(original, route));
  const mutated = navHtml("/zh-hant/example");
  mustFail("locale nav mutated href", checkRouteLocaleNav(mutated, route));
  mustPass("locale nav restored", checkRouteLocaleNav(original, route));
}

function proveNotes() {
  const entries = [{ route: "/en/example", text: "待確認：example note", count: 1 }];
  const page = (extra = "") => ({ route: "/en/example", html: `<html lang="en"><body><main><p>待確認：example note</p>${extra}</main></body></html>` });
  const clean = checkPublicNotes([page()], entries);
  mustPass("public notes fixture", clean.inventory);
  if (clean.markers.length) fail("public notes fixture had a marker");
  const extraCopy = checkPublicNotes([page("<p>待確認：example note</p>")], entries);
  mustFail("public notes extra occurrence", extraCopy.inventory);
  const restored = checkPublicNotes([page()], entries);
  mustPass("public notes restored", restored.inventory);
  const added = checkPublicNotes([page("<p>Unwired</p>")], entries);
  if (!added.markers.length) fail("new Unwired marker was expected to FAIL");
  log(`FAIL public notes new marker: ${added.markers[0].marker}`);
  const cleared = checkPublicNotes([page()], entries);
  if (cleared.markers.length || cleared.inventory.length) fail("public notes marker restore was expected to PASS");
  log("PASS public notes marker restored");
}

function proveMetadata() {
  const entries = [{ path: "/zh-hans/example", field: "title", value: "為例" }, { path: "/zh-hans/example", field: "meta_desc", value: "為例說明" }];
  const page = (title) => ({ route: "/zh-hans/example", html: `<html lang="zh-Hans"><head><title>${title}</title><meta name="description" content="為例說明"/></head><body><main></main></body></html>` });
  const other = { route: "/zh-hans/other", html: `<html lang="zh-Hans"><head><title>简体页</title><meta name="description" content="简体说明"/></head></html>` };
  mustPass("zh-hans metadata fixture", checkHansMetadata([page("為例"), other], entries));
  mustFail("zh-hans metadata mutated title", checkHansMetadata([page("為例體"), other], entries));
  mustPass("zh-hans metadata restored", checkHansMetadata([page("為例"), other], entries));
  const stray = { route: "/zh-hans/other", html: `<html lang="zh-Hans"><head><title>簡體頁</title><meta name="description" content="简体说明"/></head></html>` };
  mustFail("zh-hans metadata new page", checkHansMetadata([page("為例"), stray], entries));
  mustPass("zh-hans metadata new page restored", checkHansMetadata([page("為例"), other], entries));
}

function reviewTree(dir, robots, html) {
  const app = path.join(dir, ".next/server/app");
  fs.mkdirSync(app, { recursive: true });
  fs.writeFileSync(path.join(app, "robots.txt.body"), robots);
  fs.writeFileSync(path.join(dir, ".next/routes-manifest.json"), JSON.stringify({ headers: [{ headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] }));
  fs.writeFileSync(path.join(app, "en.html"), html);
}

function proveReview() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cp1-review-"));
  const robots = "User-Agent: *\nDisallow: /\n";
  const html = `<html lang="en"><head><meta name="robots" content="noindex, nofollow"/></head><body><main>x</main></body></html>`;
  try {
    reviewTree(dir, robots, html);
    const pass = checkReviewIndexability(dir);
    mustPass("review noindex fixture", pass.failures);
    reviewTree(dir, "User-Agent: *\nAllow: /\nDisallow: /api/\n", html);
    const badRobots = checkReviewIndexability(dir);
    mustFail("review noindex mutated robots", badRobots.failures);
    reviewTree(dir, robots, html);
    mustPass("review noindex robots restored", checkReviewIndexability(dir).failures);
    reviewTree(dir, robots, `<html lang="en"><head><title>Indexable</title></head><body><main>x</main></body></html>`);
    mustFail("review noindex removed meta", checkReviewIndexability(dir).failures);
    reviewTree(dir, robots, html);
    mustPass("review noindex meta restored", checkReviewIndexability(dir).failures);
    fs.writeFileSync(path.join(dir, ".next/routes-manifest.json"), JSON.stringify({ headers: [{ headers: [{ key: "X-Content-Type-Options", value: "X-Robots-Tag noindex, nofollow" }] }] }));
    const substringOnly = xRobotsHeaderValues(fs.readFileSync(path.join(dir, ".next/routes-manifest.json"), "utf8"));
    if (substringOnly.values.length) fail("X-Robots substring was treated as a header");
    mustFail("review X-Robots substring is not a header", checkReviewIndexability(dir).failures);
    fs.writeFileSync(path.join(dir, ".next/routes-manifest.json"), JSON.stringify({ headers: [{ headers: [{ key: "X-Robots-Tag", value: "noindex" }] }] }));
    mustFail("review X-Robots value is not exact", checkReviewIndexability(dir).failures);
    reviewTree(dir, robots, html);
    fs.rmSync(path.join(dir, ".next/server/app/en.html"));
    mustFail("review build with 0 pages", checkReviewIndexability(dir).failures);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function proveReviewCli() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cp1-review-cli-"));
  const script = path.join(repoRoot, "scripts/v52/assert-cp1-build-output.mjs");
  try {
    const missing = spawnSync(process.execPath, [script, "--expect=review", `--root=${dir}`, "--checks=nav"], { encoding: "utf8" });
    if (missing.status === 0) fail("review CLI missing build was expected to FAIL");
    log("FAIL review CLI missing build");
    const app = path.join(dir, ".next/server/app");
    fs.mkdirSync(app, { recursive: true });
    fs.writeFileSync(path.join(app, "robots.txt.body"), "User-Agent: *\nDisallow: /\n");
    fs.writeFileSync(path.join(dir, ".next/routes-manifest.json"), JSON.stringify({ headers: [{ headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] }));
    const empty = spawnSync(process.execPath, [script, "--expect=review", `--root=${dir}`, "--checks=nav"], { encoding: "utf8" });
    if (empty.status === 0) fail("review CLI 0 pages was expected to FAIL");
    log("FAIL review CLI 0 pages");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function proveMarkerIsolation() {
  const entries = [{ route: "/en/example", text: "待確認：kept baseline", count: 1 }];
  const inventory = [{
    id: "CHR-00001",
    kind: "marker",
    httpClass: "2xx",
    route: "/en/example",
    location: "nav",
    marker: "待確認",
    value: "待確認：kept baseline",
    count: 1,
    owner: "Fiona",
    resolvingCp: "outside approved C1/C3; chrome-copy baseline only, not a waiver",
  }];
  const page = (extra) => ({
    route: "/en/example",
    html: `<html lang="en"><body><header><nav class="lang">待確認：kept baseline</nav></header><main><p>Clean</p>${extra}</main></body></html>`,
  });
  const baseline = checkPublicNotes([page("")], entries).markers;
  mustPass("marker baseline exception", checkMarkerInventory(baseline, inventory));
  const introduced = checkPublicNotes([page("<p>TODO CP1B-ISOLATED</p>")], entries).markers;
  const broken = checkMarkerInventory(introduced, inventory);
  if (!broken.some((line) => line.includes("TODO"))) fail("new marker was absorbed by the baseline exception");
  log(`FAIL marker isolated from baseline exception: ${broken[0]}`);
  mustPass("marker baseline restored", checkMarkerInventory(checkPublicNotes([page("")], entries).markers, inventory));
}

function proveKhFallback() {
  const index = [{
    slug: "example",
    locales: { "zh-hant": { title: "為例標題", summary: "為例說明。", contentLanguage: "zh-hant" } },
  }];
  const source = hansArticleSource(index, "example");
  const title = expectedEmittedValue(source.meta, "title");
  const description = expectedEmittedValue(source.meta, "meta_desc");
  const canonical = "https://www.fimmick.com/zh-hant/knowledge-hub/example";
  const html = (notice, canonicalHref, titleText) => `<html lang="zh-Hans"><head><title>${titleText}</title><meta name="description" content="${description}"/><link rel="canonical" href="${canonicalHref}"/></head><body><main><p>${notice}</p></main></body></html>`;
  const page = (body) => ({ route: "/zh-hans/knowledge-hub/example", html: body });
  const entries = [
    { id: "KHM-001", kind: "kh-fallback", route: "/zh-hans/knowledge-hub/example", field: "title", value: title, valueSha256: "", sourceRecord: "content/legacy/article-index.json#example/zh-hant/title", canonical, dataIssue: "", verifiedEnglish: false },
    { id: "KHM-002", kind: "kh-fallback", route: "/zh-hans/knowledge-hub/example", field: "meta_desc", value: description, valueSha256: "", sourceRecord: "content/legacy/article-index.json#example/zh-hant/summary", canonical, dataIssue: "", verifiedEnglish: false },
  ];
  for (const entry of entries) entry.valueSha256 = sha256(entry.value);
  const good = [page(html("此文章没有简体中文版本，以下以原文显示。", canonical, title))];
  mustPass("kh fallback fixture", checkPinnedMeta(good, entries, index, FIXTURE_POLICY));
  mustFail("kh fallback missing notice", checkPinnedMeta([page(html("存档", canonical, title))], entries, index, FIXTURE_POLICY));
  mustFail("kh fallback canonical drift", checkPinnedMeta([page(html("此文章没有简体中文版本", "https://www.fimmick.com/zh-hans/knowledge-hub/example", title))], entries, index, FIXTURE_POLICY));
  mustFail("kh fallback value drift", checkPinnedMeta([page(html("此文章没有简体中文版本", canonical, "為例標題改"))], entries, index, FIXTURE_POLICY));
  const translated = [{ slug: "example", locales: { "zh-hant": index[0].locales["zh-hant"], "zh-hans": { title: "简体", summary: "简体说明", contentLanguage: "zh-hans" } } }];
  mustFail("kh fallback stale translation", checkPinnedMeta(good, entries, translated, FIXTURE_POLICY));
  const stray = { route: "/zh-hans/other", html: `<html><head><title>簡體新頁</title><meta name="description" content="简体"/></head></html>` };
  mustFail("kh fallback new traditional field", checkPinnedMeta([...good, stray], entries, index, FIXTURE_POLICY));
  mustPass("kh fallback restored", checkPinnedMeta(good, entries, index, FIXTURE_POLICY));
}

function proveRoutes() {
  mustFail("missing expected route", checkExpectedRoutes([{ route: "/en" }], ["/en", "/zh-hant"]));
  const extra = checkExpectedRoutes([{ route: "/en" }, { route: "/zh-hant" }, { route: "/zh-hans/extra" }], ["/en", "/zh-hant"]);
  if (!extra.some((line) => line.includes("extra emitted route /zh-hans/extra"))) fail("extra emitted route was accepted");
  log("FAIL extra emitted route");
  mustPass("expected routes present", checkExpectedRoutes([{ route: "/en" }, { route: "/zh-hant" }], ["/en", "/zh-hant"]));
}

function proveMainAndScanLimits() {
  const withMain = [{ route: "/en", html: "<html><body><main><p>Clean</p></main></body></html>" }];
  mustPass("main present", mainPresenceFailures(withMain));
  mustFail("no main", mainPresenceFailures([{ route: "/en", html: "<html><body><p>OpenCC</p></body></html>" }]));
  const hidden = "<html><body><script>OpenCC 未经批准</script><style>未经批准</style><noscript>未經批准</noscript><svg>未经批准</svg><main class=\"未经批准\"><p>Clean</p></main></body></html>";
  const split = "<html><body><main>未<span>经批准</span></main></body></html>";
  const visible = "<html><body><main><p>未经批准</p><p>OpenCC</p></main></body></html>";
  const hits = (html) => checkPublicNotes([{ route: "/en", html }], []).markers.map((row) => row.marker);
  if (hits(hidden).length || hits(split).length) fail("scanner treated a skipped tree, attribute, or split marker as visible");
  log("PASS scanner limits skip script, style, noscript, svg, non-id attributes, and split markers");
  const seen = new Set(hits(visible));
  if (!seen.has("未经批准") || !seen.has("OpenCC")) fail("visible OpenCC or 未经批准 was not detected");
  log("FAIL visible OpenCC and 未经批准");
  if (markerHits("opencc").length || markerHits("未经验").some((hit) => hit.includes("批准")) || markerHits("待确认问题").length || markerHits("待確認問題").length) fail("exemption negative matched");
  if (!markerHits("未經批准").includes("未經批准")) fail("traditional 未經批准 was not detected");
  const idHit = textSegments('<main id="scenario-expansions-t789u"><p>Clean</p></main>').ids.join(" ");
  if (!idHit.includes("t789u")) fail("id attributes were dropped");
  log("PASS vocabulary exemptions and id-attribute coverage");
}

function proveDebtBurnDown() {
  const index = loadArticleIndexSafe();
  const committed = loadBaseline();
  const holdSlug = REELS_SLUG;
  const otherSlug = "instagram-algorithm-tips";
  const rowFor = (id, slug, field, kind = "kh-fallback") => {
    const found = hansArticleSource(index, slug);
    if (!found?.meta || found.hasZhHans) fail(`${slug} is not a fallback source for the burn-down fixture`);
    const value = expectedEmittedValue(found.meta, field);
    const recordField = field === "title" || field.endsWith("title") ? "title" : "summary";
    return {
      id,
      kind,
      httpClass: "2xx",
      route: `/zh-hans/knowledge-hub/${slug}`,
      field,
      value,
      valueSha256: sha256(value),
      sourceRecord: `content/legacy/article-index.json#${slug}/${found.source}/${recordField}`,
      canonical: `https://www.fimmick.com/${found.source}/knowledge-hub/${slug}`,
      owner: "Fiona",
      resolvingCp: "CP2",
      dataIssue: dataIssueFor(slug, found.source),
      verifiedEnglish: false,
    };
  };
  const hold = rowFor("KHM-041", holdSlug, "title");
  const other = rowFor("KHM-042", otherSlug, "title");
  const socialTitles = ["og:title", "twitter:title"].map((field, index) => rowFor(`OG-T${index}`, holdSlug, field, "kh-social"));
  const committedHold = committed.entries.find((entry) => entry.id === "KHM-041");
  if (committedHold) {
    const keys = ["kind", "httpClass", "route", "field", "value", "valueSha256", "sourceRecord", "canonical", "dataIssue", "verifiedEnglish"];
    const drifted = keys.filter((key) => committedHold[key] !== hold[key]);
    if (drifted.length || String(committedHold.route || "").includes("*")) fail(`KHM-041 debt row is not the exact source title (${drifted.join(", ") || "wildcard"})`);
    log("PASS committed KHM-041 debt row stays exact");
  } else {
    log("PASS committed baseline has no KHM-041 row");
  }
  const shrunk = committed.entries.filter((entry) => !String(entry.id || "").startsWith("KHM-") || entry.id === "KHM-041");
  const shape = baselineShapeFailures(shrunk);
  if (shape.some((line) => /73|KHM entries|missing KHM-|data-issue routes/.test(line))) fail(`removing other KHM rows was rejected for a historical count:\n${shape.join("\n")}`);
  log("PASS removing other KHM rows does not depend on a fixed count");
  const page = (row, title, social = []) => ({
    route: row.route,
    html: `<html lang="zh-Hans"><head><title>${title}</title>${social.map((item) => `<meta property="${item.field}" content="${item.value}"/>`).join("")}<link rel="canonical" href="${row.canonical}"/></head><body><main><p>此文章没有简体中文版本，以下以原文显示。</p></main></body></html>`,
  });
  const holdPage = page(hold, hold.value, socialTitles);
  const fixedPage = page(other, "简体已修标题");
  const stillDebt = page(other, other.value);
  mustPass("KHM-041 debt row and removed fixed field", checkPinnedMeta([holdPage, fixedPage], [hold, ...socialTitles], index, FIXTURE_POLICY));
  const deleted = checkPinnedMeta([holdPage, stillDebt], [hold, ...socialTitles], index, FIXTURE_POLICY);
  mustFailOnly("deleted KHM row whose traditional title remains", deleted, `new zh-hans Traditional title ${other.route}`);
  const staleHold = checkPinnedMeta([holdPage, fixedPage], [hold, other, ...socialTitles], index, FIXTURE_POLICY);
  const staleRelated = new Set([`${other.id} meta != source field`, `${other.id} value hash drifted`]);
  if (!staleHold.includes(`${other.id} meta != source field`)) fail(`resolved KHM row still listed did not fail for the remaining row: ${staleHold.join(" | ") || "no failures"}`);
  const staleUnrelated = staleHold.filter((line) => !staleRelated.has(line));
  if (staleUnrelated.length) fail(`resolved KHM row still listed also failed for an unrelated reason: ${staleUnrelated.join(" | ")}`);
  log(`FAIL resolved KHM row still listed: ${other.id} meta != source field`);
  mustFail("social title debt row removed while the value remains", checkPinnedMeta([holdPage], [hold], index, FIXTURE_POLICY));
  const bareHold = holdPage.html.replace(/<meta property="[^"]+" content="[^"]*"\/>/g, "");
  const noNotice = { ...holdPage, html: bareHold.replace("此文章没有简体中文版本，以下以原文显示。", "正文") };
  mustFailOnly("KHM-041 notice removed", checkPinnedMeta([noNotice], [hold], index, FIXTURE_POLICY), "KHM-041 missing notice 此文章没有简体中文版本");
  const wrongCanonical = { ...holdPage, html: bareHold.replace(hold.canonical, "https://www.fimmick.com/zh-hans/knowledge-hub/instagram-2022-top-10-hashtags-reels-and-selection-tips") };
  mustFailOnly("KHM-041 canonical mutated", checkPinnedMeta([wrongCanonical], [hold], index, FIXTURE_POLICY), "KHM-041 canonical");
  const driftedTitle = page(hold, "另一标题");
  const drifted = checkPinnedMeta([driftedTitle], [hold], index, FIXTURE_POLICY);
  if (!drifted.includes("KHM-041 meta != source field")) fail(`KHM-041 source drift did not fail: ${drifted.join(" | ") || "no failures"}`);
  const titleVeto = `title hold ${hold.route.split("/").pop()} title`;
  if (drifted.some((line) => !line.startsWith("KHM-041 meta != source field") && !line.startsWith("KHM-041 value hash drifted") && line !== titleVeto)) fail(`KHM-041 source drift failed for an unrelated reason: ${drifted.join(" | ")}`);
  log("FAIL KHM-041 source drift");
  const unauthorized = { applyAuthorized: false, entries: [{ route: hold.route, field: "title", selector: "title", literal: hold.value, count: 1, oldHash: hold.valueSha256, newValue: "简体新标题" }], failures: [] };
  mustFail("unauthorized override does not replace source equality", checkPinnedMeta([page(hold, "简体新标题", socialTitles)], [hold, ...socialTitles], index, unauthorized));
  const incomplete = { applyAuthorized: true, entries: [{ route: hold.route, field: "title", newValue: "简体新标题", oldHash: hold.valueSha256 }], failures: [] };
  mustFail("override without selector, count, and literal", checkPinnedMeta([page(hold, "简体新标题")], [hold], index, incomplete));
  const authorized = { applyAuthorized: true, entries: [{ route: hold.route, field: "title", selector: "head > title", literal: hold.value, count: 1, oldHash: hold.valueSha256, newValue: "简体新标题" }], failures: [] };
  mustFail("authorized title override does not waive the description", checkPinnedMeta([page(hold, "简体新标题")], [{ ...hold, field: "meta_desc", value: hold.value, valueSha256: sha256(hold.value) }], index, authorized));
  const policy = loadMetaOverrides();
  if (policy.applyAuthorized !== true || policy.entries.length !== KH_PIN_COUNT || policy.failures.length) fail(`committed kh metadata override file is not the ${KH_PIN_COUNT} manifest mapping`);
  if (!metaOverrideDocumentFailures({ applyAuthorized: true, manifestSha256: KH_MANIFEST_SHA256, entries: [] }).failures.length) fail("true empty override was accepted");
  const realPins = JSON.parse(fs.readFileSync(metaOverridePath, "utf8"));
  const altered = JSON.parse(JSON.stringify(realPins));
  const alteredEntry = altered.entries.find((entry) => entry.target_id === "KHT-001");
  alteredEntry.literal = `${alteredEntry.literal} unauthorized`;
  alteredEntry.newValue = alteredEntry.literal;
  alteredEntry.newHash = sha256(alteredEntry.literal);
  if (altered.manifestSha256 !== KH_MANIFEST_SHA256) fail("tamper fixture lost the manifest string");
  const tampered = metaOverrideDocumentFailures(altered);
  if (!tampered.failures.includes("unauthorized manifest literal KHT-001")) fail(`altered literal with a stale manifest string was accepted: ${tampered.failures.slice(0, 3).join(" | ") || "no failures"}`);
  log("FAIL altered literal and newHash with the stale manifest string");
  const missingManifest = metaOverrideDocumentFailures(realPins, { manifestPath: path.join(os.tmpdir(), "kh-authorized-manifest-missing.json") });
  if (!missingManifest.failures.includes("kh authorized manifest missing")) fail(`missing manifest was accepted: ${missingManifest.failures.slice(0, 3).join(" | ") || "no failures"}`);
  log("FAIL missing authorized manifest");
  const incompleteDoc = JSON.parse(JSON.stringify(realPins));
  delete incompleteDoc.entries[0].literal;
  delete incompleteDoc.entries[0].newHash;
  delete incompleteDoc.entries[0].newValue;
  if (!metaOverrideDocumentFailures(incompleteDoc).failures.length) fail("incomplete pin was accepted");
  log("FAIL incomplete pin");
  const restored = loadMetaOverrides();
  if (restored.failures.length || restored.entries.length !== KH_PIN_COUNT) fail(`restored authorized pins failed: ${restored.failures[0] || restored.entries.length}`);
  log("PASS authorized manifest binding restored");
  const markerRow = { id: "MK-01", kind: "marker", httpClass: "2xx", route: "/en/example", location: "main", marker: "Unwired", value: "Unwired", count: 1, owner: "Fiona", resolvingCp: "D5/C4 HOLD" };
  mustPass("marker debt removed after the marker is gone", checkMarkerInventory([], []));
  mustFail("marker debt still listed after the marker is gone", checkMarkerInventory([], [markerRow]));
  mustFail("new marker with no debt row", checkMarkerInventory([{ route: "/en/example", location: "main", marker: "Unwired", value: "Unwired", count: 1, httpClass: "2xx" }], []));
  const resolvedProbe = LOCALE_404_CASES.map((item) => ({ path: item.path, status: 404, failures: [] }));
  const matchingDebt = LOCALE_404_CASES.filter((item) => item.path !== "/x").map((item, index) => ({ id: `404-0${index + 1}`, kind: "raw-404", path: item.path, failures: ["heading missing"] }));
  const stillBroken = LOCALE_404_CASES.map((item) => ({ path: item.path, status: 404, failures: item.path === "/x" ? [] : ["heading missing"] }));
  mustPass("fixed 404 row removed", checkRaw404Inventory(stillBroken, matchingDebt));
  mustFailOnly("resolved 404 row still listed", checkRaw404Inventory(resolvedProbe, [{ id: "404-07", kind: "raw-404", path: "/x", failures: ["heading missing"] }]), "resolved 404 still listed 404-07");
  if (baselineShapeFailures([hold]).some((line) => line.includes("!= 73"))) fail("one remaining KHM row was measured against 73");
  log("PASS debt burn-down keeps probes and rejects stale rows");
}

function proveOverrideEnforcement() {
  const index = loadArticleIndexSafe();
  const found = hansArticleSource(index, "instagram-algorithm-tips");
  const route = "/zh-hans/knowledge-hub/instagram-algorithm-tips";
  const before = expectedEmittedValue(found.meta, "title");
  const literal = "简体新标题";
  const canonical = `${CANONICAL_ORIGIN}/${found.source}/knowledge-hub/instagram-algorithm-tips`;
  const html = (title) => `<html lang="zh-Hans"><head>${title}<link rel="canonical" href="${canonical}"/></head><body><main><p>此文章没有简体中文版本，以下以原文显示。</p></main></body></html>`;
  const goodHtml = html(`<title>${literal}</title>`);
  const page = { route, html: goodHtml };
  const pin = {
    route,
    field: "title",
    selector: "head > title",
    expectedCount: 1,
    before,
    oldHash: sha256(before),
    literal,
    newHash: sha256(literal),
    newValue: literal,
  };
  const policy = (entry) => ({ applyAuthorized: true, entries: [entry], failures: [] });
  const debt = [{
    id: "KHM-042",
    kind: "kh-fallback",
    httpClass: "2xx",
    route,
    field: "title",
    value: before,
    valueSha256: sha256(before),
    sourceRecord: `content/legacy/article-index.json#instagram-algorithm-tips/${found.source}/title`,
    canonical,
    owner: "Fiona",
    resolvingCp: "CP2",
    dataIssue: dataIssueFor("instagram-algorithm-tips", found.source),
    verifiedEnglish: false,
  }];
  mustPass("authorized override with debt row", checkPinnedMeta([page], debt, index, policy(pin)));
  mustPass("authorized override with debt row removed", checkPinnedMeta([page], [], index, policy(pin)));
  const wrong = policy({ ...pin, oldHash: sha256("not-the-source") });
  mustFailOnly("wrong oldHash with debt row removed", checkPinnedMeta([page], [], index, wrong), `wrong oldHash ${route} title`);
  mustFailOnly("wrong oldHash with debt row", checkPinnedMeta([page], debt, index, wrong), `wrong oldHash ${route} title`);
  const missing = { ...page, html: html("") };
  mustFailOnly("missing selector with debt row removed", checkPinnedMeta([missing], [], index, policy(pin)), `missing selector ${route} head > title`);
  mustFailOnly("count 99 with debt row removed", checkPinnedMeta([page], [], index, policy({ ...pin, expectedCount: 99 })), `count 99 != 1 ${route} title`);
  const extra = { ...page, html: html(`<title>${literal}</title><title>${literal}</title>`) };
  mustFailOnly("extra occurrence with debt row removed", checkPinnedMeta([extra], [], index, policy(pin)), `extra occurrence ${route} head > title`);
  const unauthorized = policy({ ...pin, field: "keywords" });
  const heldPage = { route, html: html(`<title>${before}</title>`) };
  mustFailOnly("unauthorized field", checkPinnedMeta([heldPage], debt, index, unauthorized), `unauthorized field ${route} keywords`);
  const ghost = policy({ ...pin, route: "/zh-hans/knowledge-hub/not-a-real-article" });
  mustFailOnly("old-value provenance unavailable", checkPinnedMeta([{ route: "/zh-hans/knowledge-hub/not-a-real-article", html: goodHtml }], [], index, ghost), "old-value provenance unavailable");
  const holdSlug = FIXTURE_TITLE_HOLDS[0];
  const holdPin = { ...pin, route: `/zh-hans/knowledge-hub/${holdSlug}`, field: "og:title", selector: "meta[property=og:title]" };
  const holdFound = hansArticleSource(index, holdSlug);
  holdPin.before = expectedEmittedValue(holdFound.meta, "og:title");
  holdPin.oldHash = sha256(holdPin.before);
  holdPin.literal = "简体标题";
  holdPin.newValue = holdPin.literal;
  holdPin.newHash = sha256(holdPin.literal);
  const holdTitle = expectedEmittedValue(holdFound.meta, "title");
  const holdCanonical = `${CANONICAL_ORIGIN}/${holdFound.source}/knowledge-hub/${holdSlug}`;
  const holdHtml = `<html><head><title>${holdTitle}</title><link rel="canonical" href="${holdCanonical}"/></head><body><main><p>此文章没有简体中文版本</p></main></body></html>`;
  const holdTitleRow = {
    id: "KHM-041",
    kind: "kh-fallback",
    httpClass: "2xx",
    route: holdPin.route,
    field: "title",
    value: holdTitle,
    valueSha256: sha256(holdTitle),
    sourceRecord: `content/legacy/article-index.json#${holdSlug}/${holdFound.source}/title`,
    canonical: holdCanonical,
    owner: "Fiona",
    resolvingCp: "CP2",
    dataIssue: dataIssueFor(holdSlug, holdFound.source),
    verifiedEnglish: false,
  };
  mustFailOnly("title hold blocks an override", checkPinnedMeta([{ route: holdPin.route, html: holdHtml }], [holdTitleRow], index, policy(holdPin), HOLD_OPTIONS), `title hold ${holdSlug} og:title`);
  if (!metaOverrideDocumentFailures({ applyAuthorized: true, manifestSha256: KH_MANIFEST_SHA256, entries: [holdPin] }, HOLD_OPTIONS).failures.some((line) => line.includes(`${holdPin.route} og:title is not a unique`))) fail("title hold did not veto the override document");
  log(`FAIL title hold vetoes the override document: ${holdPin.route} og:title`);
  const unheld = checkPinnedMeta([{ route: holdPin.route, html: holdHtml }], [holdTitleRow], index, policy(holdPin));
  if (unheld.some((line) => line.startsWith("title hold "))) fail(`the committed title-hold list still vetoes ${holdSlug}: ${unheld.join(" | ")}`);
  log(`PASS committed title-hold list is empty, so ${holdSlug} is not vetoed`);
  const h1Html = html(`<title>Unapproved document title</title><h1>${literal}</h1>`);
  const h1Pin = { ...pin, selector: "h1" };
  const namedHtml = html(`<title>Unapproved document title</title><h1>${literal}</h1>`);
  mustFailOnly("named title differs with debt removed", checkPinnedMeta([{ route, html: namedHtml }], [], index, policy(pin)), `literal candidate != named field ${route} title`);
  mustFailOnly("title selector h1 with debt removed", checkPinnedMeta([{ route, html: h1Html }], [], index, policy(h1Pin)), `selector field mismatch ${route} title`);
  mustFailOnly("title selector h1 with debt row", checkPinnedMeta([{ route, html: h1Html }], debt, index, policy(h1Pin)), `selector field mismatch ${route} title`);
  const desc = expectedEmittedValue(found.meta, "meta_desc");
  const descLiteral = "Approved description literal";
  const descPin = {
    route,
    field: "meta_desc",
    selector: "meta[property=og:title]",
    expectedCount: 1,
    before: desc,
    oldHash: sha256(desc),
    literal: descLiteral,
    newHash: sha256(descLiteral),
  };
  const descHtml = html(`<title>${literal}</title><meta property="og:title" content="${descLiteral}"/>`);
  mustFailOnly("description selector is another social field", checkPinnedMeta([{ route, html: descHtml }], [], index, policy(descPin)), `selector field mismatch ${route} meta_desc`);
  const socialLiteral = "Approved social literal";
  const socialBefore = expectedEmittedValue(found.meta, "twitter:title");
  const socialPin = {
    route,
    field: "twitter:title",
    selector: "meta[name=description]",
    expectedCount: 1,
    before: socialBefore,
    oldHash: sha256(socialBefore),
    literal: socialLiteral,
    newHash: sha256(socialLiteral),
  };
  const socialHtml = html(`<title>${literal}</title><meta name="description" content="${socialLiteral}"/>`);
  mustFailOnly("social selector is the description field", checkPinnedMeta([{ route, html: socialHtml }], [], index, policy(socialPin)), `selector field mismatch ${route} twitter:title`);
  mustPass("authorized override restored", checkPinnedMeta([page], [], index, policy(pin)));
  const committed = loadMetaOverrides();
  if (committed.applyAuthorized !== true || committed.entries.length !== KH_PIN_COUNT || committed.failures.length) fail("committed kh metadata override file is not the manifest mapping");
  if (KH_TITLE_HOLDS.length !== 0) fail(`title hold list is not empty: ${KH_TITLE_HOLDS.join(", ")}`);
  if (committed.entries.some((entry) => KH_TITLE_HOLDS.includes(String(entry.route).split("/").pop()) && String(entry.field).endsWith("title"))) fail("title hold is an override entry");
  const reelsPins = committed.entries.filter((entry) => entry.route === REELS_ROUTE && String(entry.field).endsWith("title")).map((entry) => [entry.target_id, entry.field, entry.literal]);
  if (JSON.stringify(reelsPins) !== JSON.stringify(REELS_TITLE_PINS)) fail(`Reels title pins are not the owner's literals: ${JSON.stringify(reelsPins)}`);
  log("PASS override pins are the manifest mapping, the title-hold list is empty, and the Reels titles are the owner's pins");
}

function proveKhSourceProtection() {
  const index = loadArticleIndex();
  const files = {
    en: JSON.parse(fs.readFileSync(path.join(repoRoot, "content/legacy/articles-en.json"), "utf8")),
    "zh-hant": JSON.parse(fs.readFileSync(path.join(repoRoot, "content/legacy/articles-zh-hant.json"), "utf8")),
  };
  const pages = [];
  for (const item of index) {
    const found = hansArticleSource(index, item.slug);
    if (!found || found.hasZhHans || !found.meta) continue;
    const blocks = files[found.source][item.slug];
    const route = `/zh-hans/knowledge-hub/${item.slug}`;
    const canonical = `${CANONICAL_ORIGIN}/${found.source}/knowledge-hub/${item.slug}`;
    const meta = KH_SHARED_FIELDS.map((field) => `<meta property="${field}" content="${String(expectedEmittedValue(found.meta, field)).replace(/"/g, "&quot;")}"/>`).join("");
    const prose = renderArticleBodyHtml(blocks, { slug: item.slug, source: found.source, locale: "zh-hans", index });
    pages.push({
      route,
      html: `<html><head><title>${expectedEmittedValue(found.meta, "title")}</title>${meta}<link rel="canonical" href="${canonical}"/></head><body><main><p>此文章没有简体中文版本，以下以原文显示。</p><div class="prose">${prose}</div></main></body></html>`,
    });
  }
  mustPass("source protection without debt rows", checkKhSourceProtection(pages, index));
  const brokenNotice = pages.map((page, index) => index === 0 ? { ...page, html: page.html.replace("此文章没有简体中文版本，以下以原文显示。", "正文") } : page);
  mustFailOnly("notice survives debt removal", checkKhSourceProtection(brokenNotice, index), `missing notice ${pages[0].route}`);
  const brokenCanonical = pages.map((page, index) => index === 1 ? { ...page, html: page.html.replace(/rel="canonical" href="[^"]+"/, 'rel="canonical" href="https://example.invalid/changed"') } : page);
  mustFailOnly("canonical survives debt removal", checkKhSourceProtection(brokenCanonical, index), `canonical ${pages[1].route}`);
  const brokenShared = pages.map((page, index) => index === 2 ? { ...page, html: page.html.replace(/property="og:title" content="[^"]*"/, 'property="og:title" content="改过的标题"') } : page);
  mustFailOnly("shared target survives debt removal", checkKhSourceProtection(brokenShared, index), `shared target ${pages[2].route} og:title`);
  const unavailable = checkKhSourceProtection(pages, index, { readBodies: () => null });
  mustFailOnly("body provenance fail closed", unavailable, "body provenance unavailable");
  const bodyPage = pages[0];
  const bodySlug = bodyPage.route.split("/").pop();
  const mutateProse = (html, change) => {
    const match = html.match(/<div class="prose">([\s\S]*?)<\/div>/);
    if (!match) fail("fixture prose missing");
    return html.replace(match[0], `<div class="prose">${change(match[1])}</div>`);
  };
  const inserted = pages.map((page, index) => index === 0 ? { ...page, html: mutateProse(page.html, (inner) => `<p>Unapproved inserted article paragraph.</p>${inner}`) } : page);
  mustFailOnly("inserted paragraph", checkKhSourceProtection(inserted, index), `rendered body ${bodySlug}`);
  const reordered = pages.map((page, index) => index === 0 ? {
    ...page,
    html: mutateProse(page.html, (inner) => {
      const tags = [...inner.matchAll(/<(p|h2|ul)\b[^>]*>[\s\S]*?<\/\1>/g)].map((item) => item[0]);
      if (tags.length < 2) fail("fixture prose has fewer than two blocks");
      return inner.replace(tags[0] + tags[1], tags[1] + tags[0]);
    }),
  } : page);
  mustFailOnly("reordered prose", checkKhSourceProtection(reordered, index), `rendered body ${bodySlug}`);
  const shortened = pages.map((page, index) => index === 0 ? { ...page, html: mutateProse(page.html, (inner) => inner.replace(/(<p>)(.)/, "$1X")) } : page);
  mustFailOnly("short prose mutation", checkKhSourceProtection(shortened, index), `rendered body ${bodySlug}`);
  const missingProse = pages.map((page, index) => index === 0 ? { ...page, html: page.html.replace(/<div class="prose">[\s\S]*?<\/div>/, "") } : page);
  mustFailOnly("missing prose fails closed", checkKhSourceProtection(missingProse, index), `rendered body unavailable ${bodySlug}`);
  mustPass("rendered body restored", checkKhSourceProtection(pages, index));
  const emptyPolicy = { applyAuthorized: false, entries: [] };
  const holdPages = FIXTURE_TITLE_HOLDS.map((slug) => {
    const found = hansArticleSource(index, slug);
    const title = expectedEmittedValue(found.meta, "title");
    const canonical = `${CANONICAL_ORIGIN}/${found.source}/knowledge-hub/${slug}`;
    return { route: `/zh-hans/knowledge-hub/${slug}`, html: `<html><head><title>${title}</title><link rel="canonical" href="${canonical}"/></head><body><p>此文章没有简体中文版本</p></body></html>` };
  });
  const holdDebt = FIXTURE_TITLE_HOLDS.map((slug) => {
    const found = hansArticleSource(index, slug);
    const title = expectedEmittedValue(found.meta, "title");
    return {
      id: "KHM-041",
      kind: "kh-fallback",
      httpClass: "2xx",
      route: `/zh-hans/knowledge-hub/${slug}`,
      field: "title",
      value: title,
      valueSha256: sha256(title),
      sourceRecord: `content/legacy/article-index.json#${slug}/${found.source}/title`,
      canonical: `${CANONICAL_ORIGIN}/${found.source}/knowledge-hub/${slug}`,
      owner: "Fiona",
      resolvingCp: "CP2",
      dataIssue: dataIssueFor(slug, found.source),
      verifiedEnglish: false,
    };
  });
  mustPass("held document titles with empty policy", checkPinnedMeta(holdPages, holdDebt, index, emptyPolicy, HOLD_OPTIONS));
  for (const slug of FIXTURE_TITLE_HOLDS) {
    const drift = (list) => list.map((page) => page.route.endsWith(`/${slug}`) ? { ...page, html: page.html.replace(/<title>[^<]*<\/title>/, "<title>Unapproved English title</title>") } : page);
    mustFailOnly(`${slug} document title drifts`, checkKhSourceProtection(drift(pages), index, HOLD_OPTIONS), `title hold ${slug} title`);
    mustFailOnly(`${slug} document title drifts in pinned meta`, checkPinnedMeta(drift(holdPages), [], index, emptyPolicy, HOLD_OPTIONS), `title hold ${slug} title`);
    mustPass(`${slug} document title restored`, checkKhSourceProtection(pages, index, HOLD_OPTIONS));
    mustPass(`${slug} document title restored in pinned meta`, checkPinnedMeta(holdPages, holdDebt, index, emptyPolicy, HOLD_OPTIONS));
  }
  log("PASS source protection does not depend on debt rows");
  proveTitleAlignment(index, pages);
}

/** Fixture-only pins. They are not written to kh-meta-overrides.json. */
const SELECTED_TITLE_FIXTURES = [
  ["KHT-141", "generate-instagram-lead", "title", "head > title", "Instagram：吸引更多潜在客户的3个步骤 | FIMMICK"],
  ["KHT-144", "generate-instagram-lead", "og:title", "meta[property=og:title]", "Instagram：吸引更多潜在客户的3个步骤"],
  ["KHT-148", "generate-instagram-lead", "twitter:title", "meta[property=twitter:title]", "Instagram：吸引更多潜在客户的3个步骤"],
  ["KHT-221", "instagram-ban", "title", "head > title", "历史文章｜Instagram：你的账号被限制了吗？ | FIMMICK"],
  ["KHT-224", "instagram-ban", "og:title", "meta[property=og:title]", "历史文章｜Instagram：你的账号被限制了吗？"],
  ["KHT-228", "instagram-ban", "twitter:title", "meta[property=twitter:title]", "历史文章｜Instagram：你的账号被限制了吗？"],
  ["KHT-261", "instagram-likes-tips", "title", "head > title", "Instagram：争取更多点赞的3个思路 | FIMMICK"],
  ["KHT-264", "instagram-likes-tips", "og:title", "meta[property=og:title]", "Instagram：争取更多点赞的3个思路"],
  ["KHT-268", "instagram-likes-tips", "twitter:title", "meta[property=twitter:title]", "Instagram：争取更多点赞的3个思路"],
];

const REELS_DESCRIPTION_FIXTURE = "2022年的文章提到，当时 Instagram 用户平均20%的使用时间用于 Reels，并讨论热门 Reels 主题标签及挑选思路；该数字反映历史内容，不代表当前使用情况。";

function mustInclude(label, failures, expected) {
  if (!failures.some((line) => line.includes(expected))) fail(`${label} did not include ${expected}: ${failures.join(" | ") || "no failures"}`);
  log(`FAIL ${label}: ${expected}`);
}

function replaceEmittedField(html, field, next) {
  const encoded = String(next).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  if (field === "title") return html.replace(/<title>[^<]*<\/title>/, `<title>${encoded}</title>`);
  const re = new RegExp(`(<meta property="${field}" content=")[^"]*("/>)`);
  if (!re.test(html)) fail(`fixture has no ${field} meta`);
  return html.replace(re, `$1${encoded}$2`);
}

function completePin(index, slug, field, selector, literal) {
  const found = hansArticleSource(index, slug);
  const before = expectedEmittedValue(found.meta, field);
  return {
    route: `/zh-hans/knowledge-hub/${slug}`,
    field,
    selector,
    expectedCount: 1,
    before,
    oldHash: sha256(before),
    literal,
    newHash: sha256(literal),
    newValue: literal,
  };
}

function proveTitleAlignment(index, pages) {
  const emptyPolicy = { applyAuthorized: false, entries: [] };
  const holdSlug = FIXTURE_TITLE_HOLDS[0];
  if (KH_TITLE_HOLDS.length !== 0) fail("title hold list is not empty after the Reels decision");
  if (KH_SOURCE_TITLE_SLUGS.length !== 3) fail("source-title slug count changed");
  const overrideBytes = fs.readFileSync(metaOverridePath, "utf8");
  const overrideDoc = JSON.parse(overrideBytes);
  if (overrideDoc.manifestSha256 !== KH_MANIFEST_SHA256 || overrideDoc.applyAuthorized !== true || overrideDoc.entries.length !== KH_PIN_COUNT) fail("runtime override file is not the manifest mapping");
  const titleAlignment = overrideDoc.runtimeAlignment?.["KHM-041"];
  if (titleAlignment?.action !== "pin" || titleAlignment?.target_id !== "KHT-201" || overrideDoc.runtimeAlignment?.["KHM-040"]?.action !== "pin") fail("KHM-041 title pin and KHM-040 description pin are not explicit");
  const committed = loadMetaOverrides();
  if (committed.failures.length) fail(`runtime override file failed the pin guard: ${committed.failures[0]}`);

  for (const [id, slug, field, selector, literal] of SELECTED_TITLE_FIXTURES) {
    const route = `/zh-hans/knowledge-hub/${slug}`;
    const pin = completePin(index, slug, field, selector, literal);
    const drifted = pages.map((page) => page.route === route ? { ...page, html: replaceEmittedField(page.html, field, "Unapproved English title") } : page);
    const applied = pages.map((page) => page.route === route ? { ...page, html: replaceEmittedField(page.html, field, literal) } : page);
    const expectedDrift = field === "title" ? `source title ${route} title` : `shared target ${route} ${field}`;
    mustFailOnly(`${id} false/empty drift`, checkKhSourceProtection(drifted, index, { overrides: emptyPolicy }), expectedDrift);
    mustFailOnly(`${id} false policy keeps a fixture pin from loosening`, checkKhSourceProtection(drifted, index, { overrides: { applyAuthorized: false, entries: [pin] } }), expectedDrift);
    mustPass(`${id} fixture pin`, checkKhSourceProtection(applied, index, { overrides: { applyAuthorized: true, entries: [pin], failures: [] } }));
    mustPass(`${id} source restored`, checkKhSourceProtection(pages, index));
  }

  const reelsRoute = REELS_ROUTE;
  const reelsFields = [
    ["title", "head > title"],
    ["og:title", "meta[property=og:title]"],
    ["twitter:title", "meta[property=twitter:title]"],
  ];
  for (const [field, selector] of reelsFields) {
    const literal = field === "title" ? "Unapproved Reels title | FIMMICK" : "Unapproved Reels title";
    const pin = completePin(index, holdSlug, field, selector, literal);
    const applied = pages.map((page) => page.route === reelsRoute ? { ...page, html: replaceEmittedField(page.html, field, literal) } : page);
    const pinned = checkPinnedMeta(applied.filter((page) => page.route === reelsRoute), [], index, { applyAuthorized: true, entries: [pin], failures: [] }, HOLD_OPTIONS);
    mustInclude(`fixture-held Reels ${field} pin is vetoed`, pinned, `title hold ${holdSlug} ${field}`);
    const protectedPages = checkKhSourceProtection(applied, index, { overrides: { applyAuthorized: true, entries: [pin], failures: [] }, ...HOLD_OPTIONS });
    mustInclude(`fixture-held Reels ${field} pin stays vetoed in source protection`, protectedPages, `title hold ${holdSlug} ${field === "title" ? "title" : field}`);
    mustPass(`fixture-held Reels ${field} restored`, checkKhSourceProtection(pages, index, HOLD_OPTIONS));
  }

  const missing = checkKhSourceProtection(pages.filter((page) => page.route !== reelsRoute), index, HOLD_OPTIONS);
  mustInclude("fixture-held page missing fails closed", missing, `title hold ${holdSlug} page missing`);
  mustInclude("Reels page missing still fails the fallback gate", missing, `fallback page missing ${reelsRoute}`);
  mustInclude("Reels page missing fails the fallback gate without a hold", checkKhSourceProtection(pages.filter((page) => page.route !== reelsRoute), index), `fallback page missing ${reelsRoute}`);
  const hidden = index.filter((item) => item.slug !== holdSlug);
  const provenance = checkKhSourceProtection(pages, hidden, HOLD_OPTIONS);
  mustInclude("fixture-held provenance missing fails closed", provenance, `old-value provenance unavailable ${holdSlug} title`);

  // The committed Reels pins (owner decision, 30 Nov 2026) behave like every other pin.
  const reelsPolicy = { applyAuthorized: true, entries: committed.entries.filter((entry) => entry.route === reelsRoute), failures: [] };
  if (reelsPolicy.entries.length !== 6) fail(`Reels route has ${reelsPolicy.entries.length} committed pins, not 6`);
  const reelsDebt = loadBaseline().entries.filter((entry) => entry.route === reelsRoute && (entry.kind === "kh-fallback" || entry.kind === "kh-social"));
  if (reelsDebt.length !== 6) fail(`Reels route has ${reelsDebt.length} debt rows, not 6`);
  const reelsPage = pages.find((page) => page.route === reelsRoute);
  const withDescription = reelsPage.html.replace("<link rel=\"canonical\"", `<meta name="description" content="${expectedEmittedValue(hansArticleSource(index, holdSlug).meta, "meta_desc")}"/><link rel="canonical"`);
  const applyPins = (html, skip = "") => reelsPolicy.entries.reduce((out, entry) => entry.field === skip ? out : entry.field === "meta_desc" ? out.replace(/(<meta name="description" content=")[^"]*("\/>)/, `$1${entry.literal}$2`) : replaceEmittedField(out, entry.field, entry.literal), html);
  const reelsApplied = { route: reelsRoute, html: applyPins(withDescription) };
  if (/[熱門]/.test(reelsApplied.html.match(/<head>[\s\S]*<\/head>/)[0])) fail("applied Reels fixture head still has Traditional title text");
  mustPass("committed Reels pins in pinned meta", checkPinnedMeta([reelsApplied], reelsDebt, index, reelsPolicy));
  mustPass("committed Reels pins in source protection", checkKhSourceProtection(pages.map((page) => page.route === reelsRoute ? { ...page, html: applyPins(page.html, "meta_desc") } : page), index, { overrides: reelsPolicy }));
  for (const [, field] of REELS_TITLE_PINS) {
    const unapplied = checkPinnedMeta([{ route: reelsRoute, html: applyPins(withDescription, field) }], reelsDebt, index, reelsPolicy);
    mustInclude(`committed Reels ${field} pin not applied`, unapplied, `literal candidate != named field ${reelsRoute} ${field}`);
  }
  mustInclude("committed Reels title pin is still vetoed by a fixture hold", checkPinnedMeta([reelsApplied], reelsDebt, index, reelsPolicy, HOLD_OPTIONS), `title hold ${holdSlug} title`);

  const descriptionFields = [
    ["meta_desc", "meta[name=description]"],
    ["og:description", "meta[property=og:description]"],
    ["twitter:description", "meta[property=twitter:description]"],
  ];
  for (const [field, selector] of descriptionFields) {
    const pin = completePin(index, holdSlug, field, selector, REELS_DESCRIPTION_FIXTURE);
    if (field === "meta_desc") {
      const found = hansArticleSource(index, holdSlug);
      const title = expectedEmittedValue(found.meta, "title");
      const canonical = `${CANONICAL_ORIGIN}/${found.source}/knowledge-hub/${holdSlug}`;
      const html = `<html><head><title>${title}</title><meta name="description" content="${REELS_DESCRIPTION_FIXTURE}"/><link rel="canonical" href="${canonical}"/></head><body><p>此文章没有简体中文版本</p></body></html>`;
      const titleRow = {
        id: "KHM-041",
        kind: "kh-fallback",
        httpClass: "2xx",
        route: reelsRoute,
        field: "title",
        value: title,
        valueSha256: sha256(title),
        sourceRecord: `content/legacy/article-index.json#${holdSlug}/${found.source}/title`,
        canonical,
        owner: "Fiona",
        resolvingCp: "CP2",
        dataIssue: dataIssueFor(holdSlug, found.source),
        verifiedEnglish: false,
      };
      mustPass("Reels description pin does not waive the title hold", checkPinnedMeta([{ route: reelsRoute, html }], [titleRow], index, { applyAuthorized: true, entries: [pin], failures: [] }, HOLD_OPTIONS));
      const titled = { ...pin, field: "title", selector: "head > title", before: title, oldHash: sha256(title), literal: "Unapproved Reels title | FIMMICK", newValue: "Unapproved Reels title | FIMMICK", newHash: sha256("Unapproved Reels title | FIMMICK") };
      const both = html.replace(/<title>[^<]*<\/title>/, `<title>${titled.literal}</title>`);
      mustInclude("Reels description pin still vetoes a title pin", checkPinnedMeta([{ route: reelsRoute, html: both }], [titleRow], index, { applyAuthorized: true, entries: [pin, titled], failures: [] }, HOLD_OPTIONS), `title hold ${holdSlug} title`);
    } else {
      const applied = pages.map((page) => page.route === reelsRoute ? { ...page, html: replaceEmittedField(page.html, field, REELS_DESCRIPTION_FIXTURE) } : page);
      mustPass(`Reels ${field} pin stays separate from the title hold`, checkKhSourceProtection(applied, index, { overrides: { applyAuthorized: true, entries: [pin], failures: [] }, ...HOLD_OPTIONS }));
    }
  }
  mustPass("description fixtures restored", checkKhSourceProtection(pages, index));

  const reconciliationPath = path.join(repoRoot, "docs/next-phase-3cd554d/cp1/kh-field-hash-reconciliation.json");
  const reconciliation = JSON.parse(fs.readFileSync(reconciliationPath, "utf8"));
  if (reconciliation.apply !== false || reconciliation.autoBindByBaselineId !== false) fail("reconciliation file is marked as an apply or id-binding input");
  const lib = fs.readFileSync(path.join(repoRoot, "scripts/v52/cp1b-lib.mjs"), "utf8");
  if (lib.includes("kh-field-hash-reconciliation.json")) fail("the override gate reads the reconciliation file");
  const baseline = loadBaseline();
  for (const row of reconciliation.rows) {
    const runtime = baseline.entries.find((entry) => entry.id === row.runtimeId);
    if (!runtime) fail(`reconciliation names a missing runtime row ${row.runtimeId}`);
    if (runtime.field !== row.field || runtime.valueSha256 !== row.originalTextSha256) fail(`reconciliation ${row.runtimeId} does not match runtime field and hash`);
    if (runtime.valueSha256 !== row.selectionTarget.oldValueSha256) fail(`reconciliation ${row.runtimeId} hash is not the selection target hash`);
  }
  log(`PASS title alignment keeps ${KH_PIN_COUNT} pins, source equality, the fixture title-hold veto, the Reels title pins, and false/empty policy`);
}

function proveLayer1Unavailable() {
  const writer = path.join(repoRoot, "scripts/v52/write-cp1-layer1.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cp1b-layer1-"));
  const run = (extra) => {
    const out = path.join(dir, `layer1-${extra.length}.json`);
    const result = spawnSync(process.execPath, [writer, "--kind=production", `--out=${out}`, ...extra], { cwd: repoRoot, encoding: "utf8" });
    if (result.status !== 0) fail(`layer1 writer failed while reporting an unavailable build:\n${result.stdout}\n${result.stderr}`);
    const doc = JSON.parse(fs.readFileSync(out, "utf8"));
    if (doc.available !== false || doc.status !== "unavailable" || doc.buildId !== null || doc.localePages !== null || doc.navSamples !== null) {
      fail(`layer1 writer measured a build that was not completed: ${JSON.stringify({ available: doc.available, status: doc.status, buildId: doc.buildId, localePages: doc.localePages })}`);
    }
    if (doc.historical !== false) fail("unavailable layer1 manifest was marked historical");
    return doc;
  };
  const missing = run([`--marker=${path.join(dir, "missing-marker.json")}`]);
  if (!String(missing.reason || "").includes("build step did not complete")) fail(`missing build marker reason was ${missing.reason}`);
  const marker = path.join(dir, "build-production.json");
  fs.writeFileSync(marker, `${JSON.stringify({ kind: "production", buildId: "not-a-completed-build" })}\n`);
  const mismatched = run([`--marker=${marker}`]);
  if (mismatched.diagnostic?.markerBuildId !== "not-a-completed-build") fail("unavailable layer1 manifest dropped the marker diagnostic");
  if (mismatched.localePages !== null || mismatched.emittedHtml !== null) fail("unavailable layer1 manifest invented page counts");
  const ci = fs.readFileSync(path.join(repoRoot, ".github/workflows/ci.yml"), "utf8");
  const between = (start, end) => {
    const from = ci.indexOf(start);
    const to = ci.indexOf(end, from + start.length);
    if (from < 0 || to < 0) fail(`CI is missing ${start}`);
    return ci.slice(from, to);
  };
  const productionStep = between("- name: Production layer1 manifest", "- name: Review build");
  const reviewStep = between("- name: Review layer1 manifest", "- name: Simplified Chinese pages");
  if (!productionStep.includes("if: always()") || !reviewStep.includes("if: always()")) fail("layer1 manifests do not run when an earlier gate fails");
  if (!between("- name: Production build", "- name: Production build is indexable").includes("mark-cp1-build.mjs --kind=production")) fail("production build does not record completion");
  if (!between("- name: Review build (what previews serve)", "- name: Review build is not indexable").includes("mark-cp1-build.mjs --kind=review")) fail("review build does not record completion");
  log("PASS layer1 manifest stays unavailable when the build step did not complete");
}

function loadArticleIndexSafe() {
  return JSON.parse(fs.readFileSync(path.join(repoRoot, "content/legacy/article-index.json"), "utf8"));
}

async function proveCleanup() {
  const decoy = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { detached: true, stdio: "ignore" });
  const group = spawnGroup(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
  const exited = new Promise((resolve) => group.child.once("exit", resolve));
  group.stop();
  const code = await Promise.race([exited, new Promise((resolve) => setTimeout(() => resolve("timeout"), 1000))]);
  if (code === "timeout") fail("cleanup trap left its own process running");
  let decoyAlive = true;
  try {
    process.kill(decoy.pid, 0);
  } catch {
    decoyAlive = false;
  }
  try {
    process.kill(-decoy.pid, "SIGTERM");
  } catch {
    try { decoy.kill("SIGTERM"); } catch { /* already stopped */ }
  }
  if (!decoyAlive) fail("cleanup trap killed an unrelated PID");
  log("PASS cleanup trap stops its own process group");
}

function prove404Fixture() {
  const spec = fs.readFileSync(path.join(repoRoot, "tests/e2e/craft.spec.ts"), "utf8");
  const described = characteristicPathsIn(spec);
  const covered = new Set(LOCALE_404_CASES.map((item) => item.path));
  const missing = described.filter((item) => !covered.has(item));
  if (missing.length) fail(`locale 404 characteristics dropped: ${missing.join(", ")}`);
  log(`PASS locale 404 characteristics cover ${described.join(", ")}`);
  const homes = `<a href="/en" lang="en">EN</a><a href="/zh-hant" lang="zh-Hant">繁</a><a href="/zh-hans" lang="zh-Hans">简</a>`;
  const good = `<!doctype html><html lang="en"><head><meta name="robots" content="noindex, nofollow"/></head><body><header class="site-header"><nav class="lang">${homes}</nav></header><nav class="mm-lang">${homes}</nav><h1>${GLOBAL_404_H1}</h1><p>找不到此頁面</p></body></html>`;
  const expected = { path: "/x", lang: "en", heading: GLOBAL_404_H1 };
  mustPass("404 fixture", assess404({ status: 404, html: good, xRobots: "", expected }).failures);
  mustFail("404 status mismatch", assess404({ status: 200, html: good, xRobots: "", expected }).failures);
  mustFail("404 empty nav", assess404({ status: 404, html: good.replaceAll(homes, ""), xRobots: "", expected }).failures);
  mustFail("404 missing heading", assess404({ status: 404, html: good.replace(`<h1>${GLOBAL_404_H1}</h1>`, `<p>${GLOBAL_404_H1}</p>`), xRobots: "", expected }).failures);
  mustFail("404 heading is not text outside h1", assess404({ status: 404, html: good.replace(`<h1>${GLOBAL_404_H1}</h1>`, `<h1>Page</h1>`), xRobots: "", expected }).failures);
  const wrongHome = good.replace('href="/zh-hans"', 'href="/en"');
  mustFail("404 wrong locale link", assess404({ status: 404, html: wrongHome, xRobots: "", expected }).failures);
  const dropped = good.replace(' lang="en"', "");
  mustFail("404 mutated lang", assess404({ status: 404, html: dropped, xRobots: "", expected }).failures);
  mustPass("404 restored", assess404({ status: 404, html: good, xRobots: "", expected }).failures);
  mustFail("404 mutated header", assess404({ status: 404, html: good.replace('class="site-header"', 'class="page"'), xRobots: "", expected }).failures);
  mustPass("404 header restored", assess404({ status: 404, html: good, xRobots: "", expected }).failures);
  const onlyInTemplate = good.replace(/<body>([\s\S]*)<\/body>/, "<body><template>$1</template></body>");
  mustFail("404 required nodes only inside template", assess404({ status: 404, html: onlyInTemplate, xRobots: "", expected }).failures);
  mustPass("404 template mutation restored", assess404({ status: 404, html: good, xRobots: "", expected }).failures);
}

function proveLive() {
  const appDir = path.join(repoRoot, ".next/server/app");
  if (!fs.existsSync(appDir)) {
    log("SKIP live proofs: no .next build");
    return;
  }
  const script = path.join(repoRoot, "scripts/v52/assert-cp1-build-output.mjs");
  const run = () => spawnSync(process.execPath, [script, "--checks=nav,notes"], { cwd: repoRoot, encoding: "utf8" });
  const first = run();
  if (first.status !== 0) fail(`live build-output gate did not start PASS:\n${first.stdout}\n${first.stderr}`);
  log("PASS live build-output gate");
  const pages = loadPages(appDir).filter((page) => page.route === "/en");
  if (!pages.length) fail("live proof could not find /en.html");
  const target = pages[0].file;
  const original = fs.readFileSync(target, "utf8");
  try {
    const mutated = original.replace('<nav class="lang"', '<nav class="lang" data-cp1-proof="1"').replace('href="/zh-hans"', 'href="/zh-hant"');
    if (mutated === original) fail("live nav mutation did not change /en");
    fs.writeFileSync(target, mutated);
    const broken = run();
    if (broken.status === 0) fail("live mutated locale nav was expected to FAIL");
    log("FAIL live locale nav mutation");
  } finally {
    fs.writeFileSync(target, original);
  }
  const restored = run();
  if (restored.status !== 0) fail(`live locale nav restore was expected to PASS:\n${restored.stderr}`);
  log("PASS live locale nav restored");

  const notes = loadNotesAllowlist();
  const host = notes.entries.find((entry) => entry.count >= 1);
  const zh = loadPages(appDir).find((page) => page.route === host?.route);
  if (!zh || !host) fail("live proof could not find an allowlisted note page");
  const zhOriginal = fs.readFileSync(zh.file, "utf8");
  try {
    const mutated = zhOriginal.replace(/<main\b[^>]*>/, (open) => `${open}<p>${host.text}</p>`);
    if (mutated === zhOriginal) fail("live note mutation did not change the page");
    fs.writeFileSync(zh.file, mutated);
    const broken = run();
    if (broken.status === 0) fail("live extra public-note occurrence was expected to FAIL");
    log(`FAIL live public note extra occurrence on ${zh.route}`);
  } finally {
    fs.writeFileSync(zh.file, zhOriginal);
  }
  const notesRestored = run();
  if (notesRestored.status !== 0) fail("live public note restore was expected to PASS");
  log("PASS live public note restored");

  const markerScript = path.join(repoRoot, "scripts/v52/assert-known-baseline.mjs");
  const cleanPage = loadPages(appDir).find((page) => page.route === "/en/contact") || zh;
  const cleanOriginal = fs.readFileSync(cleanPage.file, "utf8");
  const marker = () => spawnSync(process.execPath, [markerScript, "--part=html"], { cwd: repoRoot, encoding: "utf8" });
  const before = marker();
  if (before.status !== 0) fail(`live marker baseline did not start PASS:\n${before.stderr}`);
  log("PASS live marker baseline with existing exceptions");
  const token = "TODO CP1B-LIVE-ISOLATED";
  try {
    const mutated = cleanOriginal.replace(/<main\b[^>]*>/, (open) => `${open}<p>${token}</p>`);
    fs.writeFileSync(cleanPage.file, mutated);
    const broken = marker();
    const text = `${broken.stdout}\n${broken.stderr}`;
    if (broken.status === 0 || !text.includes(token.split(" ")[0])) fail("live new marker was hidden by baseline exceptions");
    log(`FAIL live new marker isolated on ${cleanPage.route}`);
  } finally {
    fs.writeFileSync(cleanPage.file, cleanOriginal);
  }
  const after = marker();
  if (after.status !== 0) fail(`live marker restore was expected to PASS:\n${after.stderr}`);
  log("PASS live new marker restored");
}

function listen(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function prove404Server() {
  let mode = "good";
  const links = `<a href="/en/platform/nope" lang="en">EN</a><a href="/zh-hant/platform/nope" lang="zh-Hant">繁</a><a href="/zh-hans/platform/nope" lang="zh-Hans">简</a>`;
  const body = `<!doctype html><html lang="zh-Hant-HK"><head><meta name="robots" content="noindex"/></head><body><header class="site-header"><nav class="lang">${links}</nav></header><nav class="mm-lang">${links}</nav><h1>找不到此頁面</h1></body></html>`;
  const server = await listen((_req, res) => {
    const html = mode === "good" ? body : body.replace(' lang="zh-Hant-HK"', "");
    res.writeHead(404, { "content-type": "text/html" });
    res.end(html);
  });
  try {
    const port = server.address().port;
    const read = async () => {
      const response = await fetch(`http://127.0.0.1:${port}/zh-hant/platform/nope`);
      return assess404({ status: response.status, html: await response.text(), xRobots: "", expected: LOCALE_404_CASES[0] });
    };
    mustPass("404 server fixture", (await read()).failures);
    mode = "bad";
    mustFail("404 server mutated lang", (await read()).failures);
    mode = "good";
    mustPass("404 server restored", (await read()).failures);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const runFixtures = args.fixtures || (!args.fixtures && !args.live);
const runLive = Boolean(args.live);
if (runFixtures) {
  proveNav();
  proveNotes();
  proveMetadata();
  proveReview();
  proveReviewCli();
  proveMarkerIsolation();
  proveKhFallback();
  proveRoutes();
  proveMainAndScanLimits();
  proveDebtBurnDown();
  proveOverrideEnforcement();
  proveKhSourceProtection();
  proveLayer1Unavailable();
  await proveCleanup();
  prove404Fixture();
  await prove404Server();
}
if (runLive) proveLive();

if (args.write) {
  const dir = path.resolve(String(args.write));
  fs.mkdirSync(dir, { recursive: true });
  const name = runLive && !runFixtures ? "live.log" : runLive ? "fixtures-and-live.log" : "fixtures.log";
  fs.writeFileSync(path.join(dir, name), `${logs.join("\n")}\n`);
  log(`wrote ${path.join(dir, name)}`);
}
log("CP1 negative proofs passed");
