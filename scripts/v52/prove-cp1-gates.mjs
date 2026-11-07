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
  LOCALE_404_CASES,
  assess404,
  characteristicPathsIn,
  checkHansMetadata,
  checkPublicNotes,
  checkReviewIndexability,
  checkRouteLocaleNav,
  loadNotesAllowlist,
  loadPages,
  parseArgs,
  repoRoot,
  xRobotsHeaderValues,
} from "./cp1-lib.mjs";
import { checkExpectedRoutes, checkMarkerInventory, checkPinnedMeta, expectedEmittedValue, hansArticleSource, sha256 } from "./cp1b-lib.mjs";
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
  mustPass("expected routes present", checkExpectedRoutes([{ route: "/en" }, { route: "/zh-hant" }], ["/en", "/zh-hant"]));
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
  const good = `<!doctype html><html lang="en"><head><meta name="robots" content="noindex, nofollow"/></head><body><header class="site-header"><nav class="lang">${homes}</nav></header><nav class="mm-lang">${homes}</nav><h1>Page</h1></body></html>`;
  const expected = { path: "/x", lang: "en", heading: "" };
  mustPass("404 fixture", assess404({ status: 404, html: good, xRobots: "", expected }).failures);
  mustFail("404 status mismatch", assess404({ status: 200, html: good, xRobots: "", expected }).failures);
  mustFail("404 empty nav", assess404({ status: 404, html: good.replaceAll(homes, ""), xRobots: "", expected }).failures);
  mustFail("404 missing heading", assess404({ status: 404, html: good.replace("<h1>Page</h1>", ""), xRobots: "", expected }).failures);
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
