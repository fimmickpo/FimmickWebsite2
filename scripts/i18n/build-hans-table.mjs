#!/usr/bin/env node
/**
 * Generate lib/hans-table.ts — the Traditional (Hong Kong) → Simplified
 * Chinese table used to render the /zh-hans pages from the zh-HK copy.
 *
 *   npm run i18n:hans          # regenerate after changing Chinese copy
 *   npm run i18n:hans -- --check   # exit 1 if the committed table is stale
 *
 * The table covers every CJK character that appears in the site source
 * (app, components, lib, content — not the preserved legacy archive, which
 * already has native Simplified articles). Conversion uses OpenCC (hk → cn)
 * character by character, plus a short phrase list for cases where a
 * character's Simplified form depends on the word. The same table runs on
 * the server and in the browser, so rendering is identical on both.
 *
 * This is machine conversion. Mainland vocabulary is not substituted
 * (e.g. 電郵 → 电邮, not 邮件); a native reviewer should check the output
 * before release (see docs/redesign/release-runbook.md, B3).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as OpenCC from "opencc-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "lib/hans-table.ts");
const convert = OpenCC.Converter({ from: "hk", to: "cn" });

/** Words whose Simplified form differs from character-by-character conversion. */
const phrases = [
  // 著 is simplified to 着 except in these words, where 著 is retained.
  ["著名", "著名"], ["顯著", "显著"], ["著作", "著作"], ["名著", "名著"], ["原著", "原著"], ["土著", "土著"], ["編著", "编著"], ["論著", "论著"], ["專著", "专著"], ["著稱", "著称"], ["卓著", "卓著"],
  ["甚麼", "什么"],
  // 覆 → 复 in these words (覆 is kept in 覆蓋 etc.).
  ["回覆", "回复"], ["反覆", "反复"], ["答覆", "答复"],
  // Glossary (award pass 2, 8.3): Hong Kong words that read as foreign on the mainland, replaced by the
  // mainland word. A native reviewer's corrections go here too, never into the generated strings.
  ["質素", "质量"], ["搜尋", "搜索"], ["預設", "默认"], ["介面", "界面"], ["程式", "程序"], ["影片", "视频"],
  ["檔案", "文件"], ["存取", "访问"], ["登入", "登录"], ["電郵", "邮件"], ["資訊", "信息"], ["軟件", "软件"],
  // T1.2 review (18 Dec 2026): mainland standard forms approved by the owner.
  ["連結", "链接"], ["行銷", "营销"],
  // Phase 3 audit: character conversion gives Hong Kong forms (帐户, 纪录, 部份) where mainland readers
  // expect 账户, 记录 and 部分; 透過 and 營運 read as 通过 and 运营; 睇樓 is Cantonese for a viewing.
  ["帳戶", "账户"], ["紀錄", "记录"], ["部份", "部分"], ["透過", "通过"], ["營運", "运营"], ["睇樓預約", "看房预约"],
  // Confirmed hero-card wording. Character conversion keeps 袋/中; this is the mainland form.
  ["放進袋中", "放进包里"],
];
const charOverrides = { "著": "着" };

function walk(dir, list = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (name === "node_modules" || name === ".next" || name === "legacy") continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full, list);
    // .json too: the v5.2 page copy (content/v52/pages) and other rendered JSON copy live there.
    else if (/\.(ts|tsx|json)$/.test(name) && !full.endsWith("hans-table.ts") && !full.endsWith("hans-archive-table.ts")) list.push(full);
  }
  return list;
}

const chars = new Set();
// assets-src/photography/scenes.json holds the photographs' alt text (imported by content/photography.ts).
const extraFiles = [path.join(root, "assets-src", "photography", "scenes.json")];
for (const dir of ["app", "components", "lib", "content"]) {
  for (const file of [...walk(path.join(root, dir)), ...(dir === "content" ? extraFiles : [])]) {
    for (const ch of fs.readFileSync(file, "utf8").match(/[㐀-鿿豈-﫿]/g) ?? []) chars.add(ch);
  }
}

const pairs = [];
for (const ch of [...chars].sort()) {
  const simplified = charOverrides[ch] ?? convert(ch);
  if (simplified !== ch && [...simplified].length === 1) pairs.push(ch + simplified);
}

// The preserved legacy archive is not part of the site table (it ships to the browser). A Simplified
// Knowledge Hub page that shows a Traditional article builds its meta description from that article's
// sentences on the server, so the archive's other characters get a server-only table of their own:
// lib/hans-archive-table.ts. Meta tags are not drawn with the web font, so scripts/build-noto-subset.mjs
// leaves that file out.
const archiveChars = new Set();
function walkLegacy(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walkLegacy(full);
    else if (name.endsWith(".json")) for (const ch of fs.readFileSync(full, "utf8").match(/[㐀-鿿豈-﫿]/g) ?? []) if (!chars.has(ch)) archiveChars.add(ch);
  }
}
walkLegacy(path.join(root, "content", "legacy"));
const archivePairs = [];
for (const ch of [...archiveChars].sort()) {
  const simplified = charOverrides[ch] ?? convert(ch);
  if (simplified !== ch && [...simplified].length === 1) archivePairs.push(ch + simplified);
}
const archiveOut = path.join(root, "lib/hans-archive-table.ts");
const archiveBody = `// Generated by scripts/i18n/build-hans-table.mjs — do not edit by hand.
// Traditional → Simplified pairs for the legacy archive's characters that the site table (hans-table.ts)
// does not hold. Server only: lib/hans-archive.ts uses it for Knowledge Hub meta descriptions.
export const hansArchivePairs = ${JSON.stringify(archivePairs.join(""))};
`;

const body = `// Generated by scripts/i18n/build-hans-table.mjs — do not edit by hand.
// Traditional → Simplified pairs for every CJK character used in the site source.
export const hansPairs = ${JSON.stringify(pairs.join(""))};
export const hansPhrases: [string, string][] = ${JSON.stringify(phrases)};
`;

/** The conversion lib/hans.ts runs (phrases masked longest first, then characters); a unit test holds them equal. */
const charMap = new Map(pairs.map((p) => [...p]));
const phraseMap = new Map(phrases);
const phrasePattern = new RegExp(phrases.map(([from]) => from).sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
function toHans(text) {
  const kept = [];
  const masked = text.replace(phrasePattern, (m) => `\u0000${kept.push(phraseMap.get(m)) - 1}\u0000`);
  return [...masked].map((ch) => charMap.get(ch) ?? ch).join("").replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]);
}

// The explainer's Simplified caption track, generated from the Traditional one (video/render.mjs writes
// the English and Traditional tracks from content/media.ts).
const captionsDir = path.join(root, "public", "media", "explainer");
const hansCaptions = toHans(fs.readFileSync(path.join(captionsDir, "captions-zh-hant.vtt"), "utf8"));
const outputs = [
  [out, body],
  [archiveOut, archiveBody],
  [path.join(captionsDir, "captions-zh-hans.vtt"), hansCaptions],
];

if (process.argv.includes("--check")) {
  const stale = outputs.filter(([file, text]) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "") !== text);
  if (stale.length) {
    console.error(`${stale.map(([file]) => path.relative(root, file)).join(", ")} out of date. Run: npm run i18n:hans`);
    process.exit(1);
  }
  console.log(`hans table up to date (${pairs.length} characters); Simplified captions current`);
} else {
  for (const [file, text] of outputs) fs.writeFileSync(file, text);
  console.log(`wrote ${path.relative(root, out)}: ${pairs.length} character pairs, ${phrases.length} phrases; ${path.relative(root, archiveOut)}: ${archivePairs.length} archive pairs; and the Simplified captions`);
}
