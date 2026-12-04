#!/usr/bin/env node
/**
 * The award-pass-2 quality gate (Phase 9): runs the checks every PR must pass, takes a Lighthouse median,
 * compares it with the committed baseline (docs/redesign/award-2/quality-baseline.json) and writes the
 * "Current quality gate" table in docs/redesign/award-2/README.md. Exit code 1 when any check fails or
 * mobile /en drops more than `tolerance` points below its baseline.
 *
 *   node scripts/award-2/quality-gate.mjs                    # everything, on an existing build
 *   node scripts/award-2/quality-gate.mjs --build            # next build first
 *   node scripts/award-2/quality-gate.mjs --only=lighthouse  # just the Lighthouse gate
 *   node scripts/award-2/quality-gate.mjs --env=ci --no-write
 *
 * Axe runs inside Playwright (tests/e2e/axe.spec.ts), so an axe violation fails the Playwright step.
 * Lighthouse uses RUNS (default 5) runs and, when the median is under the floor, 5 more, judging the
 * median of all of them: single runs swing by several points.
 *
 * A shared CI runner can be slow for a whole job, for main as well as for a pull request. When the floor is
 * still missed and --compare=<base commit> is given, the gate builds that commit in a temporary worktree and
 * measures it on the same runner, interleaving base and build runs (2 × RUNS each). It then passes only if
 * the base misses the floor too and this build is within the tolerance of it (rules and tests:
 * scripts/award-2/lighthouse-judge.mjs, tests/unit/lighthouse-judge.test.ts). --ab runs that comparison even
 * when the floor is met (locally: the interleaved A/B against main the PR template asks for).
 *
 *   node scripts/award-2/quality-gate.mjs --only=lighthouse --env=ci --no-write --compare=origin/main
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { root } from "./lib.mjs";
import { judgeAgainstBase, middle } from "./lighthouse-judge.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;
const env = String(args.env || (process.env.CI ? "ci" : "local"));
const port = Number(process.env.E2E_PORT || 3100);
const base = `http://localhost:${port}`;
const runs = Number(process.env.RUNS || 5);
const wanted = (step) => !only || only.includes(step);

const results = [];
function run(step, command) {
  if (!wanted(step)) return;
  const started = Date.now();
  console.log(`\n▶ ${step}: ${command}`);
  const r = spawnSync(command, { cwd: root, shell: true, stdio: "inherit", env: process.env });
  results.push({ step, ok: r.status === 0, seconds: Math.round((Date.now() - started) / 1000) });
}

if (args.build) run("build", "npx next build");
run("typecheck", "npm run typecheck");
run("lint", "npm run lint");
run("unit + hans table", "npm test");
run("playwright", "npx playwright test");

if (wanted("lighthouse")) await lighthouseGate();

writeReadme();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.map((r) => `${r.ok ? "✓" : "✗"} ${r.step} (${r.seconds}s)${r.detail ? ` — ${r.detail}` : ""}`).join("\n")}`);
process.exit(failed.length ? 1 : 0);

async function lighthouseGate() {
  const baselines = JSON.parse(fs.readFileSync(path.join(root, "docs/redesign/award-2/quality-baseline.json"), "utf8"));
  const baseline = baselines.lighthouse[env]?.["/en"]?.mobile;
  const floor = baseline === undefined ? undefined : baseline - baselines.tolerance;
  const started = Date.now();
  const server = (await up()) ? null : await startServer();
  try {
    let scores = measure(runs);
    let median = middle(scores);
    if (floor !== undefined && median < floor) {
      console.log(`  median ${median} is under the floor ${floor}: measuring ${runs} more`);
      scores = scores.concat(measure(runs));
      median = middle(scores);
    }
    let ok = scores.length > 0 && (floor === undefined || median >= floor);
    let detail =
      floor === undefined
        ? `median ${median} of ${scores.length} (no ${env} baseline yet: record ${median} in quality-baseline.json)`
        : `median ${median} of ${scores.length}, baseline ${baseline}, floor ${floor}`;
    const compare = typeof args.compare === "string" && !/^0+$/.test(args.compare) ? args.compare : null;
    if (floor !== undefined && compare && (!ok || args.ab)) {
      console.log(`  ${ok ? "--ab" : `median ${median} is still under the floor ${floor}`}: measuring the base ${compare} on this runner`);
      const verdict = await compareWithBase(compare, floor, baselines.tolerance);
      if (!ok) ok = verdict.ok;
      detail += `; ${verdict.detail}`;
    }
    results.push({ step: `lighthouse mobile /en (${env})`, ok, seconds: Math.round((Date.now() - started) / 1000), detail });
  } finally {
    server?.kill();
  }
}

function measure(n) {
  const scores = [];
  for (let i = 0; i < n; i++) {
    const score = lighthouse(base);
    if (score === null) continue;
    console.log(`  run ${i + 1}: ${score}`);
    scores.push(score);
  }
  return scores;
}

/** One Lighthouse mobile performance run of `${origin}/en`; null when no report was written. */
function lighthouse(origin) {
  const file = path.join(root, ".next", "quality-gate-lh.json");
  fs.rmSync(file, { force: true });
  // Playwright's Chromium, as in scripts/award-2/lighthouse.mjs; the report file decides, not the exit
  // code (chrome-launcher can exit non-zero on Windows after writing it).
  spawnSync("npx", ["-y", "lighthouse@13.5.0", `${origin}/en`, "--only-categories=performance", "--output=json", `--output-path=${file}`, "--quiet", "--chrome-flags=\"--headless=new --no-sandbox\""], {
    cwd: root,
    shell: true,
    stdio: "ignore",
    env: { ...process.env, CHROME_PATH: chromiumPath() },
  });
  if (!fs.existsSync(file)) return null;
  const score = Math.round(JSON.parse(fs.readFileSync(file, "utf8")).categories.performance.score * 100);
  fs.rmSync(file, { force: true });
  return score;
}

/**
 * Builds `ref` in a temporary worktree, serves it on the next port and measures it on this runner,
 * alternating base and build runs so a slow stretch hits both alike. Returns judgeAgainstBase's verdict.
 */
async function compareWithBase(ref, floor, tolerance) {
  const fail = (detail) => ({ ok: false, detail });
  const git = (...a) => spawnSync("git", a, { cwd: root, encoding: "utf8" });
  // A shallow CI checkout has only the head commit.
  if (git("cat-file", "-e", `${ref}^{commit}`).status !== 0) git("fetch", "--quiet", "--depth=1", "origin", ref);
  const sha = git("rev-parse", "--verify", `${ref}^{commit}`).stdout.trim();
  if (!sha) return fail(`base ${ref} could not be fetched`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lh-base-"));
  let server = null;
  try {
    if (git("worktree", "add", "--detach", dir, sha).status !== 0) return fail(`base ${sha.slice(0, 7)}: worktree failed`);
    // Same lockfile: hard-link the installed modules (fast, no symlinks for the bundler to refuse).
    const sameLock = fs.readFileSync(path.join(root, "package-lock.json"), "utf8") === fs.readFileSync(path.join(dir, "package-lock.json"), "utf8");
    const install = sameLock
      ? spawnSync("cp", ["-al", path.join(root, "node_modules"), path.join(dir, "node_modules")], { stdio: "inherit" })
      : spawnSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: dir, stdio: "inherit", shell: true });
    if (install.status !== 0) return fail(`base ${sha.slice(0, 7)}: install failed`);
    console.log(`  building the base ${sha.slice(0, 7)} (npm run build)`);
    const env = { ...process.env };
    delete env.SITE_ENV; // a review build, like the one this gate measures in CI
    if (spawnSync("npm", ["run", "build"], { cwd: dir, stdio: "ignore", shell: true, env }).status !== 0) return fail(`base ${sha.slice(0, 7)}: build failed`);
    const basePort = port + 1;
    const origin = `http://localhost:${basePort}`;
    server = spawn(process.execPath, [path.join(dir, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(basePort)], { cwd: dir, stdio: "ignore", env });
    for (let i = 0; i < 60 && !(await up(origin)); i++) await new Promise((r) => setTimeout(r, 1000));
    if (!(await up(origin))) return fail(`base ${sha.slice(0, 7)}: server did not start`);
    const head = [];
    const baseScores = [];
    for (let i = 0; i < runs * 2; i++) {
      const b = lighthouse(origin);
      const h = lighthouse(base);
      console.log(`  pair ${i + 1}: base ${b ?? "–"}, this build ${h ?? "–"}`);
      if (b !== null) baseScores.push(b);
      if (h !== null) head.push(h);
    }
    const verdict = judgeAgainstBase({ head, base: baseScores, floor, tolerance });
    return { ok: verdict.ok, detail: `base ${sha.slice(0, 7)}, ${verdict.detail}` };
  } finally {
    server?.kill();
    git("worktree", "remove", "--force", dir);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function chromiumPath() {
  const r = spawnSync("node", ["-e", "console.log(require('@playwright/test').chromium.executablePath())"], { cwd: root, encoding: "utf8" });
  return r.stdout.trim();
}

async function up(origin = base) {
  try {
    return (await fetch(`${origin}/en`)).ok;
  } catch {
    return false;
  }
}

async function startServer() {
  // Next's own binary in this process's node, not npx in a shell: killing a shell or npx wrapper
  // leaves the server running and holding the port.
  const next = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [next, "start", "-p", String(port)], { cwd: root, stdio: "ignore", env: process.env });
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 1000));
  return child;
}

function writeReadme() {
  if (args["no-write"]) return;
  const file = path.join(root, "docs/redesign/award-2/README.md");
  const readme = fs.readFileSync(file, "utf8");
  const start = "<!-- quality-gate:start -->";
  const end = "<!-- quality-gate:end -->";
  const from = readme.indexOf(start);
  const to = readme.indexOf(end);
  if (from < 0 || to < from) return;
  const head = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).stdout.trim();
  const dirty = spawnSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: root, encoding: "utf8" }).stdout.trim();
  const commit = dirty ? `${head} with uncommitted changes` : head;
  const rows = results.map((r) => `| ${r.step} | ${r.ok ? "pass" : "**fail**"}${r.detail ? ` — ${r.detail}` : ""} | ${r.seconds} s |`);
  const table = [
    start,
    `Last run ${new Date().toISOString().slice(0, 10)} on ${commit} (${env}): \`node scripts/award-2/quality-gate.mjs${only ? ` --only=${only.join(",")}` : ""}\`.`,
    "",
    "| Check | Result | Time |",
    "| --- | --- | --- |",
    ...rows,
    end,
  ].join("\n");
  fs.writeFileSync(file, readme.slice(0, from) + table + readme.slice(to + end.length));
}
