#!/usr/bin/env node
/**
 * Brand guideline v0.3.4c (APPROVED) check of the published archive: Knowledge Hub articles, events and
 * case studies, in every locale. Report only: it reads the built HTML (the page <main>, not the site
 * chrome) and changes nothing.
 *
 * Rules, from the guideline:
 *   §6.3  No "!" or 「！」 in any FIMMICK copy. FIMMICK in capitals (except "Fimmick Limited", URLs, emails).
 *   §6.6  Avoid: disrupt, revolutionise, replace your staff, guarantee mentions/citations/rankings/results,
 *         No.1, best, ultimate, all-in-one (without sign-off), real-time, sentiment AI, alerts, mention
 *         tracking; 顛覆、取代人手、保證被提及／引用／排名／成效、第一、最強、終極、全方位、即時、情緒分析、
 *         提示通知、追蹤提及，產品聲明旁的「勁」「必」「絕對」「喇」.
 *   §6.2  Website: 書面語 only, address the reader as 您, no emoji.
 *   §1/6.4 Retired working names (any "Copilot" name; never "AISO"), except "AI Ad Copilot", an approved
 *         display name in the later t981u decision (11 Nov 2026), which the site follows.
 * Negated forms ("does not guarantee", 「不保證」「亦不能保證」, an FAQ question answered "No.", "not a
 * real-time alert service", 「並不承諾即時警報」「並不是對…的保證」) are what the guideline asks for, so they
 * are not flagged.
 * "best" and 你 are listed as "review": they are often fine in context.
 *
 *   node scripts/brand/archive-guideline-scan.mjs [--out docs/brand]   (needs a build: npm run build)
 */
import { pathToFileURL } from "node:url";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveHtmlArtifacts } from "../v52/locale-html-artifacts.mjs";

export const SECTIONS = ["knowledge-hub", "events", "case-studies"];

/** True when the clause before the match (back to the last . ; : ! ?) contains a negation: "does not … guarantee". */
function negatedInClause(text, index) {
  const clause = text.slice(0, index).split(/[.;:!?]/).pop();
  if (/\b(?:not|no|never|cannot|can't|won't|doesn't|don't|without)\b/i.test(clause)) return true;
  // An FAQ question the page answers "No." / "No one can …": "Will a better score guarantee …? No."
  const end = text.slice(index).search(/[.;:!?]/);
  return end >= 0 && /^\?\s*No\b/.test(text.slice(index + end));
}

/**
 * A negation in the few words right before the match, inside the same phrase (back to the last
 * . ; : ! ? , or bracket): "not a real-time alert service", "this is not a promise of real-time alerts",
 * "does not promise instant alerts". A "no" earlier in the sentence ("No setup needed: real-time alerts")
 * does not count.
 */
function negatedJustBefore(text, index) {
  const phrase = text.slice(0, index).split(/[.;:!?,()]/).pop();
  const words = phrase.trim().split(/\s+/).slice(-6).join(" ");
  return /\b(?:not|no|never|cannot|can't|won't|doesn't|don't|isn't|aren't|without)\b/i.test(words);
}

/** 繁／简: a negation directly before the word: 不承諾即時、並非即時、並不是即時、沒有即時 (not 不同 or 非常). */
const negatedZhAdjacent = (text, index) =>
  /(?:不|非|無|无|未|沒有|没有)(?:承諾|承诺|是|會|会|提供)?$/.test(text.slice(Math.max(0, index - 4), index));

/** 繁／简: a negation shortly before the match: 不保證、亦不能保證、並非保證、不代表保證、拒絕一切保證、不包括 保證… */
const negatedZh = (text, index) => {
  if (/[不無无非未]|拒[絕绝]|[沒没]有/.test(text.slice(Math.max(0, index - 6), index))) return true;
  // The clause back to the last 。；？！ negates a list: 「不需要或承諾……或保證服務成果」.
  if (/不(?:需要|承諾|承诺|預設|预设|代表|包括|是對|是对)/.test(text.slice(0, index).split(/[。；？！]/).pop())) return true;
  // An FAQ question the page answers 「不會」「不是」「沒有人能……」.
  const end = text.slice(index).search(/[。；？！]/);
  return end >= 0 && /^？\s*(?:不|沒有|没有)/.test(text.slice(index + end));
};

/** The approved t981u display name "AI Ad Copilot" is not a retired working name. */
const approvedName = (text, index) => text.startsWith("AI Ad Copilot", index);

/** id, label, applies to (en | zh), severity, pattern, optional skip(text, index), suggestion */
export const RULES = [
  { id: "exclamation", label: "Exclamation mark (§6.3)", lang: "all", severity: "fix", re: /[!！]/g, fix: "End the sentence with a full stop (。 in 繁中)." },
  { id: "fimmick-case", label: "FIMMICK not in capitals (§6.3)", lang: "all", severity: "fix", re: /\bFimmick\b(?! Limited)/g, fix: "Write FIMMICK (except the legal name Fimmick Limited)." },
  { id: "hype-en", label: "Hype word (§6.6)", lang: "en", severity: "fix", re: /\b(?:revolutioni[sz]\w*|disrupt\w*|ultimate|all-in-one|game[- ]chang\w*|world-class|best-in-class)\b/gi, fix: "State the concrete job or outcome instead (e.g. \"Hand one repeat job to an AI workflow\")." },
  { id: "replace-staff", label: "Replacing people (§6.6)", lang: "en", severity: "fix", re: /\breplac\w*\s+(?:your\s+|our\s+|the\s+)?(?:staff|team|people|employees|humans|workforce)\b/gi, fix: "Say AI prepares and your team approves each step." },
  { id: "guarantee", label: "Guarantee claim (§6.6)", lang: "en", severity: "fix", re: /\bguarantee\w*/gi, skip: negatedInClause, fix: "Remove the promise; for scan claims add \"It measures readiness; it does not track AI mentions or guarantee citations.\"" },
  { id: "number-one", label: "No.1 / number one (§6.6)", lang: "en", severity: "fix", re: /\bNo\.\s?1\b|\bnumber one\b/gi, fix: "Remove the ranking claim (needs sign-off)." },
  { id: "best", label: "\"best\" (§6.6, review)", lang: "en", severity: "review", re: /\bbest\b/gi, fix: "Keep only if it is not a superiority claim (\"best practice\" is usually fine)." },
  { id: "realtime-alerts", label: "Real-time / sentiment AI / alerts / mention tracking (§6.6)", lang: "en", severity: "fix", re: /\breal[- ]time\b|\bsentiment AI\b|\balerts?\b|\bmention tracking\b/gi, skip: negatedJustBefore, fix: "Describe the reviewed brief or dashboard your team sees instead." },
  { id: "retired-name", label: "Retired product name (§1, §6.4)", lang: "all", severity: "fix", re: /\bAISO\b|\b(?:AI|FIMMICK)(?:\s+[A-Z][\w-]*)?\s+Copilot\b/g, skip: approvedName, fix: "Use the approved product name." },
  { id: "hype-zh", label: "避免用字 (§6.6)", lang: "zh", severity: "fix", re: /顛覆|颠覆|取代人手|最強|最强|終極|终极|全方位|第一位|第一名|排名第一|即時|即时|情緒分析|情绪分析|提示通知|追蹤提及|追踪提及|必定|絕對|绝对|勁/g, skip: negatedZhAdjacent, fix: "改用具體工作或由團隊審批的說法。" },
  { id: "guarantee-zh", label: "保證（§6.6）", lang: "zh", severity: "fix", re: /保[證证]/g, skip: negatedZh, fix: "刪除承諾；體檢聲明須附「體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。」" },
  { id: "cantonese", label: "口語／粵語字 on the website (§6.2)", lang: "zh", severity: "fix", re: /[嘅唔喺咗啲冇嚟佢囉喇]/g, fix: "改為書面語。" },
  { id: "ni", label: "你 instead of 您 on the website (§6.2, review)", lang: "zh", severity: "review", re: /你/g, fix: "書面 B2B 內容用「您」（引用的品牌句保留原文）。" },
  { id: "emoji", label: "Emoji on the website (§6.2)", lang: "all", severity: "fix", re: /(?![\u2190-\u21ff\u2b00-\u2bff])\p{Extended_Pictographic}/gu, fix: "Remove the emoji." },
];

export function mainText(html) {
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
  return main
    .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/** Listing pages (category and page-N indexes) repeat article excerpts; fixing the article fixes them. */
export const isListing = (pathname) => /\/(?:category|page)\/|\/(?:knowledge-hub|events|case-studies)$/.test(pathname);

const langOf = (pathname) => (pathname.startsWith("/en") ? "en" : "zh");

/** All findings for one page's main text. */
export function scanText(text, lang) {
  const findings = [];
  for (const rule of RULES) {
    if (rule.lang !== "all" && rule.lang !== lang) continue;
    const hits = [...text.matchAll(rule.re)].filter((m) => !rule.skip?.(text, m.index));
    if (!hits.length) continue;
    const examples = hits.slice(0, 2).map((m) => text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).trim());
    findings.push({ rule: rule.id, label: rule.label, severity: rule.severity, count: hits.length, examples, fix: rule.fix });
  }
  return findings;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outDir = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : "docs/brand";
  const { records } = resolveHtmlArtifacts(process.cwd());
  const pages = records.filter((r) => r.role === "locale" && SECTIONS.some((s) => r.pathname.split("/")[2] === s));
  const rows = [];
  for (const record of pages) {
    const text = mainText(readFileSync(record.file, "utf8"));
    for (const f of scanText(text, langOf(record.pathname))) rows.push({ pathname: record.pathname, ...f });
  }
  const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "archive-guideline-findings.csv"), ["page,section,locale,rule,severity,count,example,suggested fix", ...rows.map((r) => [r.pathname, r.pathname.split("/")[2], r.pathname.split("/")[1], r.label, r.severity, r.count, r.examples[0], r.fix].map(csv).join(","))].join("\n") + "\n");
  // Summary
  const flagged = new Set(rows.filter((r) => r.severity === "fix" && !isListing(r.pathname)).map((r) => r.pathname));
  const byRule = new Map();
  for (const r of rows.filter((row) => !isListing(row.pathname))) {
    const e = byRule.get(r.rule) ?? { label: r.label, severity: r.severity, pages: 0, hits: 0, example: r.examples[0], fix: r.fix };
    e.pages += 1; e.hits += r.count; byRule.set(r.rule, e);
  }
  const bySection = SECTIONS.map((s) => {
    const all = pages.filter((p) => p.pathname.split("/")[2] === s && !isListing(p.pathname)).length;
    const bad = [...flagged].filter((p) => p.split("/")[2] === s).length;
    return `| ${s} | ${all} | ${bad} |`;
  });
  const top = [...rows.filter((r) => r.severity === "fix" && !isListing(r.pathname)).reduce((m, r) => m.set(r.pathname, (m.get(r.pathname) ?? 0) + r.count), new Map())].sort((a, b) => b[1] - a[1]).slice(0, 25);
  const md = `# Archive check against the brand guideline v0.3.4c

Generated by \`node scripts/brand/archive-guideline-scan.mjs\` from the built HTML (page \`<main>\` only, all locales). **Report only: no copy was changed.** Full list: \`archive-guideline-findings.csv\` (one row per page and rule, with an example and a suggested fix).

${pages.length} archive pages scanned (${pages.filter((p) => !isListing(p.pathname)).length} articles, events and case studies, plus ${pages.filter((p) => isListing(p.pathname)).length} listing pages that repeat their excerpts). **${flagged.size}** of the article, event and case-study pages have at least one "fix" finding; the counts below leave listing pages out, and the CSV keeps them (fixing the article fixes its listings). "Review" rules ("best", 你) are often fine in context and need a human read.

| Section | Pages (excluding listings) | With a "fix" finding |
| --- | --- | --- |
${bySection.join("\n")}

## By rule

| Rule | Severity | Pages | Occurrences | Example | Suggested fix |
| --- | --- | --- | --- | --- | --- |
${[...byRule.values()].sort((a, b) => b.pages - a.pages).map((e) => `| ${e.label} | ${e.severity} | ${e.pages} | ${e.hits} | ${e.example.replace(/\|/g, "\\|")} | ${e.fix.replace(/\|/g, "\\|")} |`).join("\n")}

## Pages with the most "fix" findings

| Page | Occurrences |
| --- | --- |
${top.map(([p, n]) => `| ${p} | ${n} |`).join("\n")}

## Not covered by this scan

- Unsigned figures, prices, plan names and client names (§6.6) need a human read.
- Sentence case for headings (§6.3) and the GEO readiness disclaimer next to scan claims (§6.5).
- Product names: the site follows the later display-name decision t981u (11 Nov 2026), not the guideline's AIMax OS names (confirmed 23 Nov 2026); the guideline should be updated to match.
`;
  writeFileSync(join(outDir, "archive-guideline-report.md"), md);
  console.log(`archive-guideline-scan: ${pages.length} pages, ${flagged.size} with fix findings, ${rows.length} rows -> ${outDir}`);
}
