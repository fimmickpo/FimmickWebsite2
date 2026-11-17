#!/usr/bin/env node
/**
 * 12 Nov 2026 copy decisions (docs/v52/COPY-DECISIONS-2026-11-12.md), as recorded by Willy on the shared
 * decision sheet. Every new string is the 9 Nov Content File's own wording, verbatim, or a string the
 * site already publishes elsewhere. Nothing else changes.
 *
 *   node scripts/v52/t1112-decisions-apply.mjs           apply to content/v52/catalog.json
 *   node scripts/v52/t1112-decisions-apply.mjs --check   exit 1 unless the catalog already carries every change
 *
 * Applied ("Content File" or "Fix" on the sheet):
 *   - /products H1 → "Products built for each job." / 為每項工作而設的產品。
 *   - /products/social-listening H1 → "From public conversation to action." / 由網上公開討論，到具體行動。
 *     (the zh-Hans override already carries 由网络公开讨论，到具体行动。)
 *   - /products/geo FAQ "What is a Fix Pack?" answer → the Content File's Fix Pack sentence (EN; no 繁中 given)
 *   - /solutions/management: the t806 F01 neutral sentence, as already published on /services (EN, 繁中)
 *   - /seminars status → "No sessions are open for registration yet." / 現時未有可報名場次。
 *   - /zh-hant/scan form label 您從何得知我們 → 您如何得知我們
 *   - footer services line → "(16 specialist services)" / （16 項專門服務） (zh-Hans footer uses the EN line)
 *   - /products/crm-ops: the optional C11b WhatsApp sentence (EN; no 繁中 given)
 *   - /en/about: the stray space in "partners , and"
 * Second round (Willy, 12 Nov):
 *   - /seminars meta description → the page's own body sentences (EN, 繁中; the zh-Hans page reuses the EN
 *     body, so its description and status line follow the EN wording)
 *   - GEO readiness: keep the site's "What GEO / AI SEO measures" paragraph (no change)
 * Not applied: "Keep site" rows and the held 〔待確認〕 items.
 * Other zh-Hans overrides with their own approved text are left for the zh-Hans review.
 * Legal bodies and the locked Home hero are asserted byte-identical. The run is idempotent.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const catalogPath = join(root, "content/v52/catalog.json");
const check = process.argv.includes("--check");
const sha = (text) => createHash("sha256").update(text).digest("hex");

const F01_EN = "Discuss the work, required inputs and review responsibilities with our team. The starting scope and relevant product requirements will be agreed before proceeding.";
const F01_ZH = "與我們的團隊商討工作、所需資料及審閱責任。開展前會先確認起步範圍與相關產品要求。";
const FIX_PACK = "Create a free GEO account to save your result and get a Fix Pack: llms.txt, a robots.txt patch and FAQ JSON-LD for your web team to review. Nothing changed without your web team applying it.";
const SEMINARS_EN = "Free, practical AI-search seminars will be published once dates, venue and format are confirmed. No sessions are open for registration yet.";
const SEMINARS_ZH = "免費 AI 搜尋實務講座將於日期、地點及形式確認後公布。現時未有可報名場次。";
const C11B = "WhatsApp inbox reporting and enquiry workflows, set up per client with our WhatsApp Business partner, so your team can see which enquiries remain open.";

/** [target, from, to]; see locate() for the target forms. Each `from` must occur exactly once. */
export const EDITS = [
  ["page:products:en", '<h1 class="scan-h1">Pick the job. Choose the product.</h1>', '<h1 class="scan-h1">Products built for each job.</h1>'],
  ["page:products:zh-hant", '<h1 class="scan-h1">先選定工作，再選擇產品。</h1>', '<h1 class="scan-h1">為每項工作而設的產品。</h1>'],
  ["page:products/social-listening:en", "<h1>Start with the question, then agree the sources.</h1>", "<h1>From public conversation to action.</h1>"],
  ["page:products/social-listening:zh-hant", "<h1>先釐清問題，再商定來源。</h1>", "<h1>由網上公開討論，到具體行動。</h1>"],
  [
    "page:products/geo:en",
    "<summary>What is a Fix Pack?</summary><p>A set of files — llms.txt, a robots.txt patch and FAQ JSON-LD — for your web team to review and apply. It requires a free account.</p>",
    `<summary>What is a Fix Pack?</summary><p>${FIX_PACK}</p>`,
  ],
  [
    "page:solutions/management:en",
    '<p class="pk-p">Existing consultation and training services, described as on our Services page. </p>',
    `<p class="pk-p">Existing consultation and training services, described as on our Services page. </p><p class="pk-p">${F01_EN}</p>`,
  ],
  [
    "page:solutions/management:zh-hant",
    '<p class="pk-p">現有諮詢及培訓服務，內容與服務頁相同（保留英文原文）。</p>',
    `<p class="pk-p">現有諮詢及培訓服務，內容與服務頁相同（保留英文原文）。</p><p class="pk-p">${F01_ZH}</p>`,
  ],
  ["page:seminars:en", "No sessions are open for registration.", "No sessions are open for registration yet."],
  ["page:seminars:zh-hant", "未開放任何場次報名。", "現時未有可報名場次。"],
  ["page:scan:zh-hant", "您從何得知我們", "您如何得知我們"],
  ["chrome:en", '<span class="fsv">16 specialist services (see Services page).</span>', '<span class="fsv">(16 specialist services)</span>'],
  ["chrome:zh-hans", '<span class="fsv">16 specialist services (see Services page).</span>', '<span class="fsv">(16 specialist services)</span>'],
  ["chrome:zh-hant", '<span class="fsv">16 項專門服務（見服務頁）。</span>', '<span class="fsv">（16 項專門服務）</span>'],
  [
    "page:products/crm-ops:en",
    '</p><p id="crm-workspace-review">',
    `</p><p id="crm-whatsapp-c11b">${C11B}</p><p id="crm-workspace-review">`,
  ],
  ["page:about:en", "deliver them with partners , and keep", "deliver them with partners, and keep"],
  ["page:seminars:en:description", "Free seminars — Coming soon ｜ FIMMICK", SEMINARS_EN],
  ["page:seminars:zh-hant:description", "免費講座——即將公布｜FIMMICK", SEMINARS_ZH],
  ["hans:seminars:description", "Free seminars — Coming soon ｜ FIMMICK", SEMINARS_EN],
  ["hans:seminars:main", "No sessions are open for registration.", "No sessions are open for registration yet."],
];

// Later FIRST-PR decisions supersede these specific historical edits in check mode.
export const SUPERSEDED = new Set([
  ...[4].map((i) => `${EDITS[i][0]}|${EDITS[i][1]}`), // deck-v2 n=19 GEO-07, n=21 GEO-08
  ...[5, 6].map((i) => `${EDITS[i][0]}|${EDITS[i][1]}`), // R2.5 n=332–333 SOL-CONS-4
  ...[13].map((i) => `${EDITS[i][0]}|${EDITS[i][1]}`), // deck-v2 n=196 CRM-01
  ...[7, 8, 15, 16, 17, 18].map((i) => `${EDITS[i][0]}|${EDITS[i][1]}`), // v5.2 catalog; R2.5 SEM-01 n=344–346 (Willy t1081u item 6)
  ...[10, 11, 12].map((i) => `${EDITS[i][0]}|${EDITS[i][1]}`), // v5.2 catalog footer has no service-count line
]);

/** "page:<id>:<locale>[:<field>]", "hans:<id>:<field>" or "chrome:<locale>"; the field defaults to main. */
function locate(catalog, target) {
  const [kind, a, b, c] = target.split(":");
  if (kind === "chrome") return [catalog.chrome, a];
  if (kind === "hans") return [catalog.hans[a], b];
  return [catalog.pages[a][b], c || "main"];
}
function read(catalog, target) {
  const [obj, key] = locate(catalog, target);
  return obj[key];
}
function write(catalog, target, value) {
  const [obj, key] = locate(catalog, target);
  obj[key] = value;
}
const count = (s, sub) => s.split(sub).length - 1;

/** Apply EDITS to a catalog object; returns the list of edits still missing (empty when applied). */
export function applyEdits(catalog, { dryRun = false } = {}) {
  const missing = [];
  for (const [target, from, to] of EDITS) {
    if (dryRun && SUPERSEDED.has(`${target}|${from}`)) continue;
    const text = read(catalog, target);
    const done = count(text, to) === 1 && (to.includes(from) ? count(text, from) === 1 : count(text, from) === 0);
    if (done) continue;
    if (count(text, from) !== 1) throw new Error(`t1112: ${target}: expected the original text once, found ${count(text, from)}: ${from.slice(0, 80)}`);
    missing.push(target);
    if (!dryRun) write(catalog, target, text.replace(from, to));
  }
  return missing;
}

function guarded(catalog) {
  const legal = ["privacy", "terms", "cookies", "data-deletion"].flatMap((id) => ["en", "zh-hant"].map((l) => catalog.pages[id][l].main));
  const hero = (html) => html.slice(html.indexOf('<section class="hero c2-hero"'), html.indexOf("</section>", html.indexOf('<section class="hero c2-hero"')));
  return sha(JSON.stringify([legal, hero(catalog.pages.home.en.main), hero(catalog.pages.home["zh-hant"].main), catalog.hans.home?.main ? hero(catalog.hans.home.main) : ""]));
}

function main() {
  const raw = readFileSync(catalogPath, "utf8");
  const catalog = JSON.parse(raw);
  const before = guarded(catalog);
  if (check) {
    const missing = applyEdits(catalog, { dryRun: true });
    if (missing.length) {
      console.error(`t1112-decisions-apply --check: not applied: ${missing.join(", ")}`);
      process.exit(1);
    }
    console.log("t1112-decisions-apply --check: catalog is current");
    return;
  }
  const missing = applyEdits(catalog);
  if (guarded(catalog) !== before) throw new Error("t1112: legal bodies or the locked hero changed");
  if (!missing.length) {
    console.log("t1112-decisions-apply: nothing to do");
    return;
  }
  writeFileSync(catalogPath, `${JSON.stringify(catalog, null, raw.includes('\n  "') ? 2 : 0)}${raw.endsWith("\n") ? "\n" : ""}`);
  console.log(`t1112-decisions-apply: applied ${missing.length} edits: ${missing.join(", ")}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) main();
