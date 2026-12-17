#!/usr/bin/env node
/**
 * Site subsets of Noto Sans SC (Track 1, T1.1a).
 *
 *   node scripts/build-noto-sc-subset.mjs           fetch the subsets and rewrite public/fonts/noto-sans-sc.css
 *   node scripts/build-noto-sc-subset.mjs --check   exit 1 if any CJK character the zh-Hans pages publish is missing
 *
 * The zh-Hans pages are the Traditional copy converted by lib/hans.ts (lib/hans-table.ts), so this script
 * converts the same source files with the same table and subsets Noto Sans SC (wght 100–900, SIL OFL 1.1)
 * to exactly the Simplified characters those pages can show. Output: public/fonts/noto-sans-sc.css and
 * public/fonts/noto-sc/noto-sans-sc-<group>-<hash>.woff2.
 *
 * Groups: "core" is every Simplified character of the home page and the chrome; "pages" is the other zh-Hans
 * pages, code and stylesheets, plus ASCII, Latin-1, punctuation, arrows and common symbols; "archive" is what
 * only the Knowledge Hub articles add. Each group is split into files of about 450 characters.
 *
 * Order within "pages" and "archive": characters are ordered by how many built zh-Hans pages show them
 * (most first), so the characters most pages share sit in the first files. The counts come from the built
 * HTML, so generating needs `npm run build` first; --check only needs the committed files.
 * Needs network access to fonts.googleapis.com and fonts.gstatic.com (fetched with curl).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveHtmlArtifacts } from "./v52/locale-html-artifacts.mjs";

const root = join(import.meta.dirname, "..");
const cssPath = join(root, "public/fonts/noto-sans-sc.css");
const outDir = join(root, "public/fonts/noto-sc");
const check = process.argv.includes("--check");
const START = "/* site-subsets:start (scripts/build-noto-sc-subset.mjs) */";
const END = "/* site-subsets:end */";

/** Han ideographs, CJK punctuation and full-width forms: what Noto Sans SC is loaded for. */
const CJK = /[⺀-⿟　-〿㄀-ㄯ㐀-䶿一-鿿豈-﫿︰-﹏＀-￯]/gu;

function walk(dir, test) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : walk(path, test);
    return test(entry.name) ? [path] : [];
  });
}

/** The site's Traditional → Simplified converter, read from the generated lib/hans-table.ts (mirrors lib/hans.ts). */
function hansConverter() {
  const source = readFileSync(join(root, "lib/hans-table.ts"), "utf8");
  const lines = source.split("\n");
  const pairsLine = lines.find((line) => line.startsWith("export const hansPairs = "));
  const phrasesLine = lines.find((line) => line.startsWith("export const hansPhrases"));
  if (!pairsLine || !phrasesLine) throw new Error("could not read lib/hans-table.ts; run node scripts/i18n/build-hans-table.mjs");
  const pairs = JSON.parse(pairsLine.slice("export const hansPairs = ".length).replace(/;$/, ""));
  const phrases = JSON.parse(phrasesLine.slice(phrasesLine.indexOf(" = ") + 3).replace(/;$/, ""));
  const charMap = new Map();
  const chars = [...pairs];
  for (let i = 0; i + 1 < chars.length; i += 2) charMap.set(chars[i], chars[i + 1]);
  const phraseMap = new Map(phrases);
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const phrasePattern = phrases.length
    ? new RegExp(phrases.map(([from]) => from).sort((a, b) => b.length - a.length).map(escape).join("|"), "g")
    : null;
  return (text) => {
    if (!/[㐀-鿿豈-﫿]/.test(text)) return text;
    const kept = [];
    const masked = phrasePattern
      ? text.replace(phrasePattern, (m) => {
          kept.push(phraseMap.get(m));
          return `\u0000${kept.length - 1}\u0000`;
        })
      : text;
    let result = "";
    for (const ch of masked) result += charMap.get(ch) ?? ch;
    return kept.length ? result.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]) : result;
  };
}

function charsOfHans(files, toHans) {
  const set = new Set();
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const ch of toHans(text).match(CJK) ?? []) set.add(ch);
  }
  return set;
}

export function siteCharacters() {
  const toHans = hansConverter();
  const symbols = [];
  for (const [a, b] of [[0x20, 0x7e], [0xa0, 0xff], [0x2010, 0x205e], [0x2190, 0x21ff], [0x2200, 0x22ff], [0x2460, 0x24ff], [0x25a0, 0x25ff], [0x2600, 0x26ff], [0x2700, 0x27bf]]) {
    for (let cp = a; cp <= b; cp += 1) symbols.push(String.fromCodePoint(cp));
  }
  const pages = charsOfHans([
    join(root, "content/v52/catalog.json"),
    join(root, "content/v52/meta-descriptions.json"),
    ...walk(join(root, "content/v52/pages"), (n) => n.endsWith(".json")),
    ...walk(join(root, "content"), (n) => /\.ts$/.test(n)),
    ...walk(join(root, "lib"), (n) => /\.(ts|tsx|json)$/.test(n) && n !== "hans-archive-table.ts"),
    ...walk(join(root, "components"), (n) => /\.tsx?$/.test(n)),
    ...walk(join(root, "app"), (n) => /\.(tsx?|css)$/.test(n)),
    join(root, "public/hero-c2.js"),
  ], toHans);
  for (const ch of symbols) pages.add(ch);
  const core = coreCharacters(toHans);
  for (const ch of core) pages.delete(ch);
  const all = charsOfHans(walk(join(root, "content/legacy"), (n) => n.endsWith(".json")), toHans);
  const archive = new Set([...all].filter((ch) => !pages.has(ch) && !core.has(ch)));
  const sort = (set) => [...set].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  return { core: sort(core), pages: sort(pages), archive: sort(archive) };
}

/** The home page and the chrome Simplified characters (converted from home.json, chrome.json and the language switch). */
export function coreCharacters(toHans = hansConverter()) {
  return charsOfHans([
    join(root, "content/v52/pages/home.json"),
    join(root, "content/v52/pages/chrome.json"),
    join(root, "lib/v52/locale-switch.ts"),
  ], toHans);
}

/** Characters the committed subsets cover, read back from the CSS block; only one group's files when given. */
function coveredCharacters(group) {
  const css = readFileSync(cssPath, "utf8");
  const block = css.slice(css.indexOf(START), css.indexOf(END));
  const set = new Set();
  for (const [, file, ranges] of block.matchAll(/src:\s*url\("[^"]*\/noto-sans-sc-([a-z]+)-[0-9a-f]+\.woff2"\)[^;]*;\s*unicode-range:\s*([^;]+);/g)) {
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
    console.error(`noto-sc subsets: ${missing.length} published character(s) are not in a site subset (${missing.slice(0, 20).join("")}…). Run: node scripts/build-noto-sc-subset.mjs`);
    process.exit(1);
  }
  const inCore = coveredCharacters("core");
  const outside = core.filter((ch) => !inCore.has(ch));
  if (outside.length) {
    console.error(`noto-sc subsets: ${outside.length} home or chrome character(s) are not in a core subset (${outside.slice(0, 20).join("")}…), so the home pages would load other files too. Run: node scripts/build-noto-sc-subset.mjs`);
    process.exit(1);
  }
  console.log(`noto-sc subsets cover all ${core.length + pages.length + archive.length} published zh-Hans CJK characters (${core.length} in the core files)`);
  process.exit(0);
}

/** How many built zh-Hans pages show each character, Knowledge Hub articles counted apart. */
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
    if (!/^\/zh-hans(\/|$)/.test(record.pathname) || !record.files.length) continue;
    const html = readFileSync(record.files[0], "utf8");
    const text = html.replace(/<head[\s\S]*?<\/head>|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
    const counts = record.pathname.includes("/knowledge-hub/") ? articles : pages;
    for (const ch of new Set(text.match(CJK) ?? [])) counts.set(ch, (counts.get(ch) ?? 0) + 1);
    counted += 1;
  }
  if (counted < 100) throw new Error(`only ${counted} built zh-Hans pages found: run \`npm run build\` first`);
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
  const css = curl(`https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@100..900&display=swap&text=${encodeURIComponent(chars.join(""))}`, false);
  const faces = [...css.matchAll(/src:\s*url\(([^)]+)\)\s*format\('woff2'\);\s*unicode-range:\s*([^;]+);/g)];
  if (!faces.length) throw new Error("no woff2 face in the API answer");
  return faces.map(([, url, range]) => ({ bytes: curl(url, true), range: range.trim() }));
}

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
      const name = `noto-sans-sc-${group}-${createHash("sha256").update(face.bytes).digest("hex").slice(0, 10)}.woff2`;
      writeFileSync(join(outDir, name), face.bytes);
      total += face.bytes.length;
      rules.push(`@font-face {\n  font-family: "Noto Sans SC";\n  font-style: normal;\n  font-weight: 100 900;\n  font-display: swap;\n  src: url("/fonts/noto-sc/${name}") format("woff2");\n  unicode-range: ${face.range};\n}`);
    }
  }
}
const HEAD = `/* Self-hosted Noto Sans SC (SIL OFL 1.1, see app/fonts/OFL-NotoSansSC.txt), subset to the Simplified
   characters the site publishes by scripts/build-noto-sc-subset.mjs. Linked from the locale layout on zh-Hans only.
   No runtime font CDN. */`;
writeFileSync(cssPath, `${HEAD}\n${START}\n${rules.join("\n")}\n${END}\n`);
console.log(`noto-sc subsets: ${rules.length} files, ${(total / 1024).toFixed(0)} KB, ${groups.core.length} core + ${groups.pages.length} page + ${groups.archive.length} archive characters`);
