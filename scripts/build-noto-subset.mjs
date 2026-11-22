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
 * Groups: "pages" is every character on the catalog pages, the chrome, code and stylesheets, plus
 * ASCII, Latin-1, punctuation, arrows and common symbols; "archive" is
 * what only the Knowledge Hub articles add. Catalog pages then load the pages group only.
 * Needs network access to fonts.googleapis.com and fonts.gstatic.com (fetched with curl, which
 * honours the proxy settings). The runtime still has no font CDN: the files are committed.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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
    ...walk(join(root, "lib"), (n) => /\.(ts|tsx|json)$/.test(n)),
    ...walk(join(root, "components"), (n) => /\.tsx?$/.test(n)),
    ...walk(join(root, "app"), (n) => /\.(tsx?|css)$/.test(n)),
    join(root, "public/v52/scoped.css"),
    join(root, "public/hero-c2.js"),
  ]);
  for (const ch of symbols) pages.add(ch);
  const all = charsOf(walk(join(root, "content/legacy"), (n) => n.endsWith(".json")));
  const archive = new Set([...all].filter((ch) => !pages.has(ch)));
  const sort = (set) => [...set].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  return { pages: sort(pages), archive: sort(archive) };
}

/** Characters each committed subset covers, read back from the CSS block. */
function coveredCharacters() {
  const css = readFileSync(cssPath, "utf8");
  const block = css.slice(css.indexOf(START), css.indexOf(END));
  const set = new Set();
  for (const [, ranges] of block.matchAll(/unicode-range:\s*([^;]+);/g)) {
    for (const part of ranges.split(",")) {
      const [a, b] = part.trim().replace(/^U\+/i, "").split("-");
      for (let cp = parseInt(a, 16); cp <= parseInt(b ?? a, 16); cp += 1) set.add(String.fromCodePoint(cp));
    }
  }
  return set;
}

if (check) {
  const { pages, archive } = siteCharacters();
  const covered = coveredCharacters();
  const missing = [...pages, ...archive].filter((ch) => !covered.has(ch));
  if (missing.length) {
    console.error(`noto subsets: ${missing.length} published character(s) are not in a site subset (${missing.slice(0, 20).join("")}…). Run: node scripts/build-noto-subset.mjs`);
    process.exit(1);
  }
  console.log(`noto subsets cover all ${pages.length + archive.length} published CJK characters`);
  process.exit(0);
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

const CHUNK = 450; // characters per request, to keep the URL well under the API's limit
const groups = siteCharacters();
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const rules = [];
let total = 0;
for (const [group, chars] of Object.entries(groups)) {
  for (let i = 0; i < chars.length; i += CHUNK) {
    for (const face of fetchSubset(chars.slice(i, i + CHUNK))) {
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
console.log(`noto subsets: ${rules.length} files, ${(total / 1024).toFixed(0)} KB, ${groups.pages.length} page + ${groups.archive.length} archive characters`);
