#!/usr/bin/env node
/**
 * Site subsets of Noto Sans TC (audit fix 6).
 *
 *   node scripts/build-noto-subset.mjs           fetch the subsets and rewrite the site block of public/fonts/noto-sans-tc.css
 *   node scripts/build-noto-subset.mjs --check   exit 1 if any CJK character the site publishes is missing from the subsets
 *
 * Chinese pages loaded about 40 of the 101 unicode-range slices (≈1.1 MB), because each slice holds
 * hundreds of characters and a page touches a few in each. The site publishes about 2,900 distinct
 * CJK characters, so this script asks the Google Fonts API for the same variable family (wght
 * 100–900, SIL OFL 1.1) subset to exactly those characters, in a few files, and writes them to
 * public/fonts/noto-site/ under content-hashed names.
 *
 * The @font-face rules are the whole of public/fonts/noto-sans-tc.css. The 101 unicode-range slices
 * it used to list (≈100 KB of render-blocking CSS, 4.2 MB of files) were removed once the subsets
 * covered every published character. A character added to the content later fails the --check mode
 * (run by the unit tests) until this script is re-run.
 *
 * Groups: "core" is every character of the home page and the chrome (header, menus, footer, consent
 * banner, language switch), in both Chinese scripts; "pages" is what the other catalog pages, code and
 * stylesheets add, plus ASCII, Latin-1, punctuation, arrows and common symbols; "archive" is what only
 * the Knowledge Hub articles add. Each group is split into files of about 450 characters.
 *
 * Why a core group: the subsets used to be cut in code-point order, so the few hundred characters of
 * any one page fell in every "pages" file, and the Chinese home pages downloaded all of them (about
 * 490 KB) before their text could settle. With the home and chrome characters in their own files, the
 * home pages load only those, and every other page shares them from the cache. --check also fails when
 * a home or chrome character is not in a core file, so a content edit cannot quietly undo this.
 *
 * Order within "pages" and "archive" (phase 6 audit, 8 Dec 2026): those groups used to be cut in
 * code-point order too, so a zh-Hant page that used about 25 of their characters still downloaded three
 * "pages" files (about 300 KB), and a Knowledge Hub article two or three "archive" files on top. The
 * characters are now ordered by how many built pages show them (most first), so the characters most
 * pages share sit in the first files and the rarer ones in later files that few pages need. The counts come from the production build's HTML, so generating needs `npm run build`
 * first; --check only needs the committed files. Characters no built page shows keep code-point order
 * at the end of their group.
 * Needs network access to fonts.googleapis.com and fonts.gstatic.com (fetched with curl, which
 * honours the proxy settings). The runtime still has no font CDN: the files are committed.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveHtmlArtifacts } from "./v52/locale-html-artifacts.mjs";

const root = join(import.meta.dirname, "..");
const cssPath = join(root, "public/fonts/noto-sans-tc.css");
const outDir = join(root, "public/fonts/noto-site");
const check = process.argv.includes("--check");
const START = "/* site-subsets:start (scripts/build-noto-subset.mjs) */";
const END = "/* site-subsets:end */";

/** Han ideographs, CJK punctuation and full-width forms: what Noto Sans TC is loaded for. */
const CJK = /[⺀-⿟　-〿㄀-ㄯ㐀-䶿一-鿿豈-﫿︰-﹏＀-￯]/gu;

function walk(dir, test) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : walk(path, test);
    return test(entry.name) ? [path] : [];
  });
}

function charsOf(files) {
  const set = new Set();
  for (const file of files) for (const ch of readFileSync(file, "utf8").match(CJK) ?? []) set.add(ch);
  return set;
}

export function siteCharacters() {
  // Symbols Noto is also asked for when the page's Latin face lacks them (arrows, ×, quotes, dashes):
  // always in the pages group, so a stray symbol never pulls a whole 70 KB slice.
  const symbols = [];
  for (const [a, b] of [[0x20, 0x7e], [0xa0, 0xff], [0x2010, 0x205e], [0x2190, 0x21ff], [0x2200, 0x22ff], [0x2460, 0x24ff], [0x25a0, 0x25ff], [0x2600, 0x26ff], [0x2700, 0x27bf]]) {
    for (let cp = a; cp <= b; cp += 1) symbols.push(String.fromCodePoint(cp));
  }
  const pages = charsOf([
    join(root, "content/v52/catalog.json"),
    join(root, "content/v52/meta-descriptions.json"),
    // Page bodies and the chrome (typed content since R9; the catalog keeps titles and descriptions).
    ...walk(join(root, "content/v52/pages"), (n) => n.endsWith(".json")),
    ...walk(join(root, "content"), (n) => /\.ts$/.test(n)),
    // lib/hans-archive-table.ts holds Simplified forms used only in Knowledge Hub meta tags, which are
    // not drawn with the web font (scripts/i18n/build-hans-table.mjs).
    ...walk(join(root, "lib"), (n) => /\.(ts|tsx|json)$/.test(n) && n !== "hans-archive-table.ts"),
    ...walk(join(root, "components"), (n) => /\.tsx?$/.test(n)),
    ...walk(join(root, "app"), (n) => /\.(tsx?|css)$/.test(n)),
    join(root, "public/hero-c2.js"),
  ]);
  for (const ch of symbols) pages.add(ch);
  const core = coreCharacters();
  for (const ch of core) pages.delete(ch);
  const all = charsOf(walk(join(root, "content/legacy"), (n) => n.endsWith(".json")));
  const archive = new Set([...all].filter((ch) => !pages.has(ch) && !core.has(ch)));
  const sort = (set) => [...set].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  return { core: sort(core), pages: sort(pages), archive: sort(archive) };
}

/**
 * The home page and the chrome: the home and chrome page trees (both Chinese scripts are stored there)
 * and the language switch's own labels. Checked against the built home pages when the group was made:
 * every CJK character their HTML shows is in this set.
 */
export function coreCharacters() {
  return charsOf([join(root, "content/v52/pages/home.json"), join(root, "content/v52/pages/chrome.json"), join(root, "lib/v52/locale-switch.ts")]);
}

/** Characters the committed subsets cover, read back from the CSS block; only one group's files when given. */
function coveredCharacters(group) {
  const css = readFileSync(cssPath, "utf8");
  const block = css.slice(css.indexOf(START), css.indexOf(END));
  const set = new Set();
  for (const [, file, ranges] of block.matchAll(/src:\s*url\("[^"]*\/noto-sans-tc-([a-z]+)-[0-9a-f]+\.woff2"\)[^;]*;\s*unicode-range:\s*([^;]+);/g)) {
    if (group && file !== group) continue;
    for (const part of ranges.split(",")) {
      const [a, b] = part.trim().replace(/^U\+/i, "").split("-");
      for (let cp = parseInt(a, 16); cp <= parseInt(b ?? a, 16); cp += 1) set.add(String.fromCodePoint(cp));
    }
  }
  return set;
}

if (check) {
  const { core, pages, archive } = siteCharacters();
  const covered = coveredCharacters();
  const missing = [...core, ...pages, ...archive].filter((ch) => !covered.has(ch));
  if (missing.length) {
    console.error(`noto subsets: ${missing.length} published character(s) are not in a site subset (${missing.slice(0, 20).join("")}…). Run: node scripts/build-noto-subset.mjs`);
    process.exit(1);
  }
  const inCore = coveredCharacters("core");
  const outside = core.filter((ch) => !inCore.has(ch));
  if (outside.length) {
    console.error(`noto subsets: ${outside.length} home or chrome character(s) are not in a core subset (${outside.slice(0, 20).join("")}…), so the home pages would load other files too. Run: node scripts/build-noto-subset.mjs`);
    process.exit(1);
  }
  console.log(`noto subsets cover all ${core.length + pages.length + archive.length} published CJK characters (${core.length} in the core files)`);
  process.exit(0);
}

/**
 * How many built Chinese pages show each character, Knowledge Hub articles counted apart: what the
 * "pages" and "archive" groups are ordered by. Text inside <head>, <script> and <style> is left out
 * (it is not drawn with the web font).
 */
function builtPageCounts() {
  let records;
  try {
    ({ records } = resolveHtmlArtifacts(root));
  } catch (error) {
    throw new Error(`the subsets are ordered by how many built pages show each character: run \`npm run build\` first (${error.message})`);
  }
  const pages = new Map();
  const articles = new Map();
  let counted = 0;
  for (const record of records) {
    if (!/^\/zh-han[st](\/|$)/.test(record.pathname) || !record.files.length) continue;
    const html = readFileSync(record.files[0], "utf8");
    const text = html.replace(/<head[\s\S]*?<\/head>|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
    const counts = record.pathname.includes("/knowledge-hub/") ? articles : pages;
    for (const ch of new Set(text.match(CJK) ?? [])) counts.set(ch, (counts.get(ch) ?? 0) + 1);
    counted += 1;
  }
  if (counted < 100) throw new Error(`only ${counted} built Chinese pages found: run \`npm run build\` first`);
  return { pages, articles };
}

/** Most-shown first; characters no built page shows keep code-point order at the end. */
function byUse(chars, ...counts) {
  const key = (ch) => counts.map((c) => -(c.get(ch) ?? 0));
  return [...chars].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i += 1) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return a.codePointAt(0) - b.codePointAt(0);
  });
}

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const curl = (url, binary) => execFileSync("curl", ["-sSfL", "--max-time", "120", "-A", UA, url], { encoding: binary ? "buffer" : "utf8", maxBuffer: 64 * 1024 * 1024 });

/** One subset request; the API answers one or more woff2 faces for the text. */
function fetchSubset(chars) {
  const css = curl(`https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@100..900&display=swap&text=${encodeURIComponent(chars.join(""))}`, false);
  const faces = [...css.matchAll(/src:\s*url\(([^)]+)\)\s*format\('woff2'\);\s*unicode-range:\s*([^;]+);/g)];
  if (!faces.length) throw new Error("no woff2 face in the API answer");
  return faces.map(([, url, range]) => ({ bytes: curl(url, true), range: range.trim() }));
}

// Characters per file, keeping the request URL well under the API's limit. 450 in every group: with
// 200 in the ordered groups, pages downloaded less but needed five files instead of three, and each file
// that arrives re-lays out the page (four zh-Hant pages went from about 100 to 350–470 ms TBT).
const CHUNK = { core: 450, pages: 450, archive: 450 };
const groups = siteCharacters();
const use = builtPageCounts();
groups.pages = byUse(groups.pages, use.pages, use.articles);
groups.archive = byUse(groups.archive, use.articles);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const rules = [];
let total = 0;
for (const [group, chars] of Object.entries(groups)) {
  for (let i = 0; i < chars.length; i += CHUNK[group]) {
    for (const face of fetchSubset(chars.slice(i, i + CHUNK[group]))) {
      if (face.bytes.subarray(0, 4).toString("latin1") !== "wOF2") throw new Error("subset is not WOFF2");
      const name = `noto-sans-tc-${group}-${createHash("sha256").update(face.bytes).digest("hex").slice(0, 10)}.woff2`;
      writeFileSync(join(outDir, name), face.bytes);
      total += face.bytes.length;
      rules.push(`@font-face {\n  font-family: "Noto Sans TC";\n  font-style: normal;\n  font-weight: 100 900;\n  font-display: swap;\n  src: url("/fonts/noto-site/${name}") format("woff2");\n  unicode-range: ${face.range};\n}`);
    }
  }
}
// The site subsets are the whole stylesheet: the 101 unicode-range slices it used to list are gone
// (they were a fallback; the unit tests run --check, so a new character fails CI instead).
const HEAD = `/* Self-hosted Noto Sans TC (SIL OFL 1.1, see app/fonts/OFL-NotoSansTC.txt), subset to the characters the
   site publishes by scripts/build-noto-subset.mjs. Linked from the locale layout on Chinese routes only.
   No runtime font CDN. */`;
writeFileSync(cssPath, `${HEAD}\n${START}\n${rules.join("\n")}\n${END}\n`);
console.log(`noto subsets: ${rules.length} files, ${(total / 1024).toFixed(0)} KB, ${groups.core.length} core + ${groups.pages.length} page + ${groups.archive.length} archive characters`);
