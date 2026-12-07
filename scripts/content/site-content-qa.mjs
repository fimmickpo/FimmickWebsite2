#!/usr/bin/env node
/**
 * Content check of every published locale page (report only). It reads the built HTML and checks:
 *   - the brand guideline v0.3.4c rules (shared with scripts/brand/archive-guideline-scan.mjs);
 *   - leftover placeholders and draft markers (TBC, TODO, lorem, 待確認, [placeholder], "Sample" without a label);
 *   - Chinese pages whose main text is mostly English (untranslated);
 *   - internal links to pages the build does not have;
 *   - a page with no H1 or more than one, and empty headings;
 *   - images with no alt attribute;
 *   - retired product names (the site uses the t981u display names).
 *
 *   node scripts/content/site-content-qa.mjs [--out docs/content] [--all]   (needs a build)
 * Without --all the archive (Knowledge Hub articles, events, case studies) is left out: it has its own
 * report (docs/brand).
 */
import { pathToFileURL } from "node:url";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveHtmlArtifacts } from "../v52/locale-html-artifacts.mjs";
import { SECTIONS as ARCHIVE, mainText, scanText } from "../brand/archive-guideline-scan.mjs";

// Case-sensitive: "Draft" is a workflow label on many pages ("Draft reply for review"); only DRAFT / TODO / WIP mark unfinished copy.
export const PLACEHOLDER = /\bTBC\b|\bTODO\b|\bFIXME\b|[Ll]orem ipsum|\bXXX\b|\[placeholder\]|待確認|待确认|待定|\bDRAFT\b|\bWIP\b/g;
// "AI Ad Copilot" is an approved t981u display name; the guideline's AIMax OS-era names are retired.
export const RETIRED = /\bAIMax OS\b|\bContent\s+Copilot\b|\bAISO\b|\bCreativeMax\b|\bInsightMax\b/g;

/** Share of letters in the text that are CJK (0–1). */
export function cjkShare(text) {
  const cjk = (text.match(/[㐀-鿿]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return cjk + latin === 0 ? 1 : cjk / (cjk + latin / 4); // ~4 Latin letters carry what one CJK character does
}

const mainHtml = (html) => html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/&nbsp;|\s+/g, " ").trim();

/** Structural findings for one page's HTML. */
export function structure(html) {
  const main = mainHtml(html);
  const out = [];
  const h1 = [...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
  if (h1.length === 0) out.push({ rule: "no-h1", detail: "page has no H1" });
  if (h1.length > 1) out.push({ rule: "many-h1", detail: `${h1.length} H1s: ${h1.map((m) => strip(m[1]).slice(0, 40)).join(" | ")}` });
  const empty = [...main.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/g)].filter((m) => !strip(m[2]) && !/aria-label=/.test(m[0]));
  if (empty.length) out.push({ rule: "empty-heading", detail: `${empty.length} empty heading(s)` });
  const noAlt = [...main.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g)];
  if (noAlt.length) out.push({ rule: "img-no-alt", detail: `${noAlt.length} image(s) without alt: ${noAlt[0][0].slice(0, 80)}` });
  return out;
}

/** Internal hrefs in <main> that point at a locale page the build does not have. */
export function brokenLinks(html, known) {
  const main = mainHtml(html);
  const bad = new Set();
  for (const m of main.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const href = m[1];
    if (!/^\/(?:en|zh-hant|zh-hans)(?:\/|$)/.test(href)) continue;
    let path = href.split(/[?#]/)[0].replace(/\/$/, "") || "/";
    try {
      path = decodeURIComponent(path); // /category/Career%20Tips is the page /category/Career Tips
    } catch {
      // A malformed escape: compare as written.
    }
    if (!known.has(path)) bad.add(href);
  }
  return [...bad];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outDir = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : "docs/content";
  const all = process.argv.includes("--all");
  const { records } = resolveHtmlArtifacts(process.cwd());
  const locale = records.filter((r) => r.role === "locale");
  const known = new Set(locale.map((r) => r.pathname));
  // Redirect sources and other live routes the build serves without an HTML file are not "broken".
  try {
    const manifest = JSON.parse(readFileSync(".next/routes-manifest.json", "utf8"));
    for (const r of manifest.redirects ?? []) if (!r.source.includes(":") && !r.source.includes("(")) known.add(r.source.replace(/\/$/, ""));
  } catch {}
  const pages = locale.filter((r) => all || !ARCHIVE.includes(r.pathname.split("/")[2]));
  const rows = [];
  const family = (p) => p.split("/")[2] || "(home)";
  for (const record of pages) {
    const html = readFileSync(record.file, "utf8");
    const text = mainText(html);
    const lang = record.pathname.startsWith("/en") ? "en" : "zh";
    const add = (rule, severity, detail) => rows.push({ page: record.pathname, family: family(record.pathname), rule, severity, detail });
    for (const f of scanText(text, lang)) add(f.label, f.severity, `${f.count}× — ${f.examples[0]}`);
    const ph = [...text.matchAll(PLACEHOLDER)];
    if (ph.length) add("Placeholder or draft marker", "fix", `${ph.length}× — ${text.slice(Math.max(0, ph[0].index - 40), ph[0].index + 40)}`);
    const rn = [...text.matchAll(RETIRED)];
    if (rn.length) add("Retired product name", "fix", `${rn.length}× — ${text.slice(Math.max(0, rn[0].index - 40), rn[0].index + 50)}`);
    if (lang === "zh" && text.length > 200 && cjkShare(text) < 0.5) add("Mostly English on a Chinese page", "review", `CJK share ${cjkShare(text).toFixed(2)} — ${text.slice(0, 80)}`);
    for (const s of structure(html)) add(s.rule, s.rule === "many-h1" || s.rule === "img-no-alt" || s.rule === "no-h1" ? "fix" : "review", s.detail);
    const broken = brokenLinks(html, known);
    if (broken.length) add("Broken internal link", "fix", broken.slice(0, 5).join(" "));
  }
  mkdirSync(outDir, { recursive: true });
  const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;
  writeFileSync(join(outDir, "site-content-qa.csv"), ["page,family,rule,severity,detail", ...rows.map((r) => [r.page, r.family, r.rule, r.severity, r.detail].map(csv).join(","))].join("\n") + "\n");
  const byRule = new Map();
  for (const r of rows) { const e = byRule.get(r.rule) ?? { sev: r.severity, pages: new Set(), example: `${r.page}: ${r.detail}` }; e.pages.add(r.page); byRule.set(r.rule, e); }
  const byFamily = new Map();
  for (const r of rows.filter((x) => x.severity === "fix")) byFamily.set(r.family, (byFamily.get(r.family) ?? new Set()).add(r.page));
  const md = `# Site content check

\`node scripts/content/site-content-qa.mjs${all ? " --all" : ""}\` on the built site: ${pages.length} locale pages${all ? "" : " (archive excluded; see docs/brand)"}. Report only. Full list: \`site-content-qa.csv\`.

## By rule

| Rule | Type | Pages | Example |
| --- | --- | --- | --- |
${[...byRule].sort((a, b) => b[1].pages.size - a[1].pages.size).map(([k, e]) => `| ${k} | ${e.sev} | ${e.pages.size} | ${e.example.replace(/\|/g, "\\|").slice(0, 180)} |`).join("\n")}

## Pages with a "fix" finding, by family

| Family | Pages |
| --- | --- |
${[...byFamily].sort((a, b) => b[1].size - a[1].size).map(([f, s]) => `| ${f} | ${s.size} |`).join("\n")}
`;
  writeFileSync(join(outDir, "site-content-qa.md"), md);
  console.log(`site-content-qa: ${pages.length} pages, ${rows.length} findings, ${new Set(rows.filter((r) => r.severity === "fix").map((r) => r.page)).size} pages with fix findings -> ${outDir}`);
}
