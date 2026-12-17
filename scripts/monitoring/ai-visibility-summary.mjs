#!/usr/bin/env node
/**
 * Summarise a manual AI-visibility audit. Each row records one answer-engine sample for one prompt.
 *
 *   node scripts/monitoring/ai-visibility-summary.mjs results.csv
 *
 * The CSV records what a person saw in an answer: whether FIMMICK was mentioned, whether a FIMMICK page
 * was cited, and which URLs and competitor domains appeared. It does not call any AI provider or scrape
 * results. See docs/track-2/T2B-ai-visibility-measurement.md.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const HEADERS = [
  "date",
  "engine",
  "market",
  "locale",
  "prompt_id",
  "prompt",
  "fimmick_mentioned",
  "fimmick_cited",
  "fimmick_url",
  "competitor_domains",
  "evidence_path",
  "notes",
];

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      if (field !== "") throw new Error("Unexpected quote in CSV field");
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (quoted) throw new Error("Unclosed quote in CSV");
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function parseSamples(text) {
  const rows = parseCsv(text);
  if (!rows.length) throw new Error("CSV is empty");
  const header = rows[0].map((value) => value.trim());
  if (header.length !== HEADERS.length || header.some((value, index) => value !== HEADERS[index])) {
    throw new Error(`CSV header must be: ${HEADERS.join(",")}`);
  }
  const samples = [];
  const problems = [];
  const seen = new Set();
  for (let index = 1; index < rows.length; index += 1) {
    const cols = rows[index];
    const line = index + 1;
    if (cols.every((value) => !value.trim())) continue;
    if (cols.length !== HEADERS.length) {
      problems.push(`line ${line}: expected ${HEADERS.length} columns, got ${cols.length}`);
      continue;
    }
    const row = Object.fromEntries(HEADERS.map((name, column) => [name, cols[column].trim()]));
    for (const key of ["date", "engine", "market", "locale", "prompt_id", "prompt"]) {
      if (!row[key]) problems.push(`line ${line}: missing ${key}`);
    }
    if (row.date && !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) problems.push(`line ${line}: date must be YYYY-MM-DD`);
    if (row.locale && !["en", "zh-hant", "zh-hans"].includes(row.locale)) problems.push(`line ${line}: locale must be en, zh-hant or zh-hans`);
    const mentioned = row.fimmick_mentioned.toLowerCase();
    const cited = row.fimmick_cited.toLowerCase();
    if (!["yes", "no"].includes(mentioned)) problems.push(`line ${line}: fimmick_mentioned must be yes or no`);
    if (!["yes", "no"].includes(cited)) problems.push(`line ${line}: fimmick_cited must be yes or no`);
    if (cited === "yes" && !row.fimmick_url) problems.push(`line ${line}: fimmick_url is required when fimmick_cited is yes`);
    if (cited === "no" && row.fimmick_url) problems.push(`line ${line}: fimmick_url must be empty when fimmick_cited is no`);
    const key = [row.date, row.engine, row.market, row.locale, row.prompt_id].join("|");
    if (seen.has(key)) problems.push(`line ${line}: duplicate sample ${key}`);
    seen.add(key);
    samples.push({ ...row, fimmick_mentioned: mentioned, fimmick_cited: cited });
  }
  return { samples, problems };
}

const percent = (count, total) => (total ? Math.round((count / total) * 1000) / 10 : 0);

export function summariseVisibility(samples) {
  const total = samples.length;
  const mentioned = samples.filter((sample) => sample.fimmick_mentioned === "yes").length;
  const cited = samples.filter((sample) => sample.fimmick_cited === "yes").length;
  const group = (key) =>
    [...new Set(samples.map((sample) => sample[key]))]
      .filter(Boolean)
      .map((value) => {
        const rows = samples.filter((sample) => sample[key] === value);
        const rowMentioned = rows.filter((sample) => sample.fimmick_mentioned === "yes").length;
        const rowCited = rows.filter((sample) => sample.fimmick_cited === "yes").length;
        return { value, samples: rows.length, mentioned: rowMentioned, cited: rowCited, mentionRate: percent(rowMentioned, rows.length), citationRate: percent(rowCited, rows.length) };
      })
      .sort((a, b) => b.samples - a.samples || a.value.localeCompare(b.value));
  const urls = new Map();
  const competitors = new Map();
  for (const sample of samples) {
    if (sample.fimmick_cited === "yes" && sample.fimmick_url) urls.set(sample.fimmick_url, (urls.get(sample.fimmick_url) ?? 0) + 1);
    for (const domain of new Set(sample.competitor_domains.split(/[;,]/).map((value) => value.trim().toLowerCase()).filter(Boolean))) {
      competitors.set(domain, (competitors.get(domain) ?? 0) + 1);
    }
  }
  const ranked = (map) => [...map].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return {
    total,
    prompts: new Set(samples.map((sample) => sample.prompt_id).filter(Boolean)).size,
    mentioned,
    cited,
    mentionRate: percent(mentioned, total),
    citationRate: percent(cited, total),
    byEngine: group("engine"),
    byLocale: group("locale"),
    topUrls: ranked(urls),
    topCompetitors: ranked(competitors),
  };
}

export function renderSummary(summary) {
  const lines = [
    "# AI visibility summary",
    "",
    `- Samples: ${summary.total}`,
    `- Prompts: ${summary.prompts}`,
    `- FIMMICK mentioned: ${summary.mentioned}/${summary.total} (${summary.mentionRate}%)`,
    `- FIMMICK cited: ${summary.cited}/${summary.total} (${summary.citationRate}%)`,
    "",
    "## By engine",
    "",
    "| Engine | Samples | Mentioned | Cited | Mention rate | Citation rate |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...summary.byEngine.map((row) => `| ${row.value} | ${row.samples} | ${row.mentioned} | ${row.cited} | ${row.mentionRate}% | ${row.citationRate}% |`),
    "",
    "## By locale",
    "",
    "| Locale | Samples | Mentioned | Cited | Mention rate | Citation rate |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...summary.byLocale.map((row) => `| ${row.value} | ${row.samples} | ${row.mentioned} | ${row.cited} | ${row.mentionRate}% | ${row.citationRate}% |`),
    "",
    "## Top FIMMICK URLs",
    "",
    "| URL | Citations |",
    "| --- | ---: |",
    ...(summary.topUrls.length ? summary.topUrls.map((row) => `| ${row.value} | ${row.count} |`) : ["| — | 0 |"]),
    "",
    "## Competitor domains cited",
    "",
    "| Domain | Samples |",
    "| --- | ---: |",
    ...(summary.topCompetitors.length ? summary.topCompetitors.map((row) => `| ${row.value} | ${row.count} |`) : ["| — | 0 |"]),
  ];
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: node scripts/monitoring/ai-visibility-summary.mjs <results.csv>");
    process.exit(2);
  }
  let parsed;
  try {
    parsed = parseSamples(readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`ai-visibility-summary: ${error.message}`);
    process.exit(2);
  }
  if (parsed.problems.length) {
    console.error(parsed.problems.map((problem) => `- ${problem}`).join("\n"));
    process.exit(1);
  }
  console.log(renderSummary(summariseVisibility(parsed.samples)));
}
