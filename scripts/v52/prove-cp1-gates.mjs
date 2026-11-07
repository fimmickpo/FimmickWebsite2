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
  checkExpectedRoutes,
  checkMarkerInventory,
  checkPinnedMeta,
  checkRaw404Inventory,
  expectedEmittedValue,
  hansArticleSource,
  loadBaseline,
  loadMetaOverrides,
  sha256,
} from "./cp1b-lib.mjs";
import { spawnGroup } from "./server-group.mjs";

const args = parseArgs(process.argv.slice(2));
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
  mustPass("kh fallback fixture", checkPinnedMeta(good, entries, index));
  mustFail("kh fallback missing notice", checkPinnedMeta([page(html("存档", canonical, title))], entries, index));
  mustFail("kh fallback canonical drift", checkPinnedMeta([page(html("此文章没有简体中文版本", "https://www.fimmick.com/zh-hans/knowledge-hub/example", title))], entries, index));
  mustFail("kh fallback value drift", checkPinnedMeta([page(html("此文章没有简体中文版本", canonical, "為例標題改"))], entries, index));
  const translated = [{ slug: "example", locales: { "zh-hant": index[0].locales["zh-hant"], "zh-hans": { title: "简体", summary: "简体说明", contentLanguage: "zh-hans" } } }];
  mustFail("kh fallback stale translation", checkPinnedMeta(good, entries, translated));
  const stray = { route: "/zh-hans/other", html: `<html><head><title>簡體新頁</title><meta name="description" content="简体"/></head></html>` };
  mustFail("kh fallback new traditional field", checkPinnedMeta([...good, stray], entries, index));
  mustPass("kh fallback restored", checkPinnedMeta(good, entries, index));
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
  const committed = loadBaseline();
  const khm = committed.entries.filter((entry) => entry.id.startsWith("KHM-"));
  if (khm.length !== 73) fail(`committed baseline no longer records the 73 KH fields (${khm.length})`);
  const hold = khm.find((entry) => entry.id === "KHM-041");
  if (!hold || !hold.route.endsWith("/instagram-2022-top-10-hashtags-reels-and-selection-tips") || hold.field !== "title") fail("KHM-041 is not the held title");
  const socialTitles = committed.entries.filter((entry) => entry.kind === "kh-social" && entry.route === hold.route && entry.field.endsWith("title"));
  if (socialTitles.length < 2) fail("the held article is missing its social title rows");
  const shrunk = committed.entries.filter((entry) => !entry.id.startsWith("KHM-") || entry.id === "KHM-041");
  const shape = baselineShapeFailures(shrunk);
  if (shape.some((line) => /KHM entries|missing KHM-|data-issue routes/.test(line))) fail(`shrunk baseline was rejected for a historical count:\n${shape.join("\n")}`);
  log("PASS deleting 72 KHM rows leaves KHM-041 without a fixed count");
  const other = khm.find((entry) => entry.id !== "KHM-041" && entry.field === "title");
  const page = (route, title, social = []) => ({
    route,
    html: `<html lang="zh-Hans"><head><title>${title}</title>${social.map((row) => `<meta property="${row.field === "og:title" ? "og:title" : "twitter:title"}" content="${row.value}"/>`).join("")}<link rel="canonical" href="${hold.canonical}"/></head><body><main><p>此文章没有简体中文版本，以下以原文显示。</p></main></body></html>`,
  });
  const holdPage = page(hold.route, hold.value, socialTitles);
  const fixedPage = page(other.route, "简体已修标题");
  const stillDebt = page(other.route, other.value);
  const index = loadArticleIndexSafe();
  mustPass("KHM-041 hold and removed fixed field", checkPinnedMeta([holdPage, fixedPage], [hold, ...socialTitles], index));
  mustFail("deleted KHM row whose traditional title remains", checkPinnedMeta([holdPage, stillDebt], [hold, ...socialTitles], index));
  mustFail("resolved KHM row still listed", checkPinnedMeta([holdPage, fixedPage], [hold, other, ...socialTitles], index));
  mustFail("social title hold removed while the value remains", checkPinnedMeta([holdPage], [hold], index));
  const unauthorized = { applyAuthorized: false, entries: [{ route: hold.route, field: "title", selector: "title", literal: hold.value, count: 1, oldHash: hold.valueSha256, newValue: "简体新标题" }], failures: [] };
  mustFail("unauthorized override does not replace source equality", checkPinnedMeta([page(hold.route, "简体新标题", socialTitles)], [hold, ...socialTitles], index, unauthorized));
  const incomplete = { applyAuthorized: true, entries: [{ route: hold.route, field: "title", newValue: "简体新标题", oldHash: hold.valueSha256 }], failures: [] };
  mustFail("override without selector, count, and literal", checkPinnedMeta([page(hold.route, "简体新标题")], [hold], index, incomplete));
  const authorized = { applyAuthorized: true, entries: [{ route: hold.route, field: "title", selector: "head > title", literal: hold.value, count: 1, oldHash: hold.valueSha256, newValue: "简体新标题" }], failures: [] };
  mustFail("authorized title override does not waive the description", checkPinnedMeta([page(hold.route, "简体新标题")], [{ ...hold, field: "meta_desc", value: hold.value, valueSha256: sha256(hold.value) }], index, authorized));
  const policy = loadMetaOverrides();
  if (policy.applyAuthorized !== false || policy.entries.length) fail("committed kh metadata override file is not an implementation hold");
  log("PASS metadata override stays unauthorized and pinned");
  const markerRow = { id: "MK-01", kind: "marker", httpClass: "2xx", route: "/en/example", location: "main", marker: "Unwired", value: "Unwired", count: 1, owner: "Fiona", resolvingCp: "D5/C4 HOLD" };
  mustPass("marker debt removed after the marker is gone", checkMarkerInventory([], []));
  mustFail("marker debt still listed after the marker is gone", checkMarkerInventory([], [markerRow]));
  mustFail("new marker with no debt row", checkMarkerInventory([{ route: "/en/example", location: "main", marker: "Unwired", value: "Unwired", count: 1, httpClass: "2xx" }], []));
  const probe = LOCALE_404_CASES.map((item) => ({ path: item.path, status: 404, failures: item.path === "/x" ? [] : ["heading missing"] }));
  mustPass("fixed 404 row removed", checkRaw404Inventory(probe, probe.filter((item) => item.path !== "/x").map((item, index) => ({ id: `404-${index}`, kind: "raw-404", path: item.path, failures: item.failures }))));
  mustFail("resolved 404 row still listed", checkRaw404Inventory(probe, [{ id: "404-07", kind: "raw-404", path: "/x", failures: ["heading missing"] }]));
  if (baselineShapeFailures([{ id: "KHM-041", kind: "kh-fallback", httpClass: "2xx", route: hold.route, field: "title", valueSha256: hold.valueSha256, sourceRecord: hold.sourceRecord, canonical: hold.canonical, owner: "Fiona", resolvingCp: "CP2", verifiedEnglish: false }]).some((line) => line.includes("!= 73"))) fail("one remaining KHM row was measured against 73");
  log("PASS debt burn-down keeps probes and rejects stale rows");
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
