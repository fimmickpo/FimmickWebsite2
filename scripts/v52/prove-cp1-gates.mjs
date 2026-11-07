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
import { spawnSync } from "node:child_process";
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
} from "./cp1-lib.mjs";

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
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function prove404Fixture() {
  const spec = fs.readFileSync(path.join(repoRoot, "tests/e2e/craft.spec.ts"), "utf8");
  const described = characteristicPathsIn(spec);
  const covered = new Set(LOCALE_404_CASES.map((item) => item.path));
  const missing = described.filter((item) => !covered.has(item));
  if (missing.length) fail(`locale 404 characteristics dropped: ${missing.join(", ")}`);
  log(`PASS locale 404 characteristics cover ${described.join(", ")}`);
  const good = `<!doctype html><html lang="en"><head><meta name="robots" content="noindex, nofollow"/></head><body><header class="site-header"><nav class="lang"></nav></header><nav class="mm-lang"></nav></body></html>`;
  const expected = { lang: "en", heading: "" };
  mustPass("404 fixture", assess404({ status: 404, html: good, xRobots: "", expected }).failures);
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

  const markerScript = path.join(repoRoot, "scripts/v52/assert-public-note-markers.mjs");
  const cleanPage = loadPages(appDir).find((page) => page.route === "/en/contact") || zh;
  const cleanOriginal = fs.readFileSync(cleanPage.file, "utf8");
  const marker = () => spawnSync(process.execPath, [markerScript], { cwd: repoRoot, encoding: "utf8" });
  try {
    const mutated = cleanOriginal.replace(/<main\b[^>]*>/, (open) => `${open}<p>TODO CP1 negative proof</p>`);
    fs.writeFileSync(cleanPage.file, mutated);
    const broken = marker();
    if (broken.status === 0) fail("live new TODO marker was expected to FAIL");
    log(`FAIL live new note marker on ${cleanPage.route}`);
  } finally {
    fs.writeFileSync(cleanPage.file, cleanOriginal);
  }
  log("PASS live note marker mutation restored the file");
}

function listen(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function prove404Server() {
  let mode = "good";
  const body = `<!doctype html><html lang="zh-Hant-HK"><head><meta name="robots" content="noindex"/></head><body><header class="site-header"><nav class="lang"></nav></header><nav class="mm-lang"></nav><h1>找不到此頁面</h1></body></html>`;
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
