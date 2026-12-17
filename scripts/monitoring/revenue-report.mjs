#!/usr/bin/env node
/**
 * Summarise the monthly lead funnel from aggregate counts exported from GA4 and the CRM.
 *
 *   node scripts/monitoring/revenue-report.mjs results.csv [--month=YYYY-MM]
 *
 * Input is an aggregate CSV (docs/track-2/monthly-revenue-template.csv), never a raw event or contact
 * export: one row per month/form/locale/attribution segment with form_started, lead_submitted,
 * crm_leads_received and qualified_leads counts. The script does not call GA4 or the CRM.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseCsv } from "./ai-visibility-summary.mjs";

export const HEADERS = [
  "month",
  "form",
  "locale",
  "origin_cta",
  "origin_placement",
  "origin_path",
  "source",
  "company_size",
  "timeline",
  "form_started",
  "lead_submitted",
  "crm_leads_received",
  "qualified_leads",
];

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const SAFE_ID = /^[a-z0-9_-]{1,40}$/;
const SAFE_PATH = /^\/[^\s?#@]{1,100}$/;
const DIMENSIONS = HEADERS.slice(0, 9);
const COUNTS = ["form_started", "lead_submitted", "crm_leads_received", "qualified_leads"];
const ALLOWED = {
  form: new Set(["call", "scan"]),
  locale: new Set(["en", "zh-hant", "zh-hans"]),
  origin_cta: new Set(["book", "contact", "scan"]),
  source: new Set(["search", "ai-assistant", "social", "event", "partner", "other"]),
  company_size: new Set(["1-50", "51-200", "201-1000", "1001-plus"]),
  timeline: new Set(["exploring", "within-3-months", "within-6-months", "not-sure"]),
};

export function parseRevenueCsv(text) {
  const table = parseCsv(text);
  if (!table.length) throw new Error("CSV is empty");
  const header = table[0].map((value) => value.trim());
  if (header.length !== HEADERS.length || header.some((value, index) => value !== HEADERS[index])) {
    throw new Error(`CSV header must be: ${HEADERS.join(",")}`);
  }

  const rows = [];
  const problems = [];
  const seen = new Set();
  for (let index = 1; index < table.length; index += 1) {
    const columns = table[index];
    const line = index + 1;
    if (columns.every((value) => !value.trim())) continue;
    if (columns.length !== HEADERS.length) {
      problems.push(`line ${line}: expected ${HEADERS.length} columns, got ${columns.length}`);
      continue;
    }
    const raw = Object.fromEntries(HEADERS.map((name, column) => [name, columns[column].trim()]));
    for (const key of ["month", "form", "locale"]) if (!raw[key]) problems.push(`line ${line}: missing ${key}`);
    if (raw.month && !MONTH.test(raw.month)) problems.push(`line ${line}: month must be YYYY-MM`);
    if (raw.form && !ALLOWED.form.has(raw.form)) problems.push(`line ${line}: form must be call or scan`);
    if (raw.locale && !ALLOWED.locale.has(raw.locale)) problems.push(`line ${line}: locale must be en, zh-hant or zh-hans`);
    if (raw.origin_cta && !ALLOWED.origin_cta.has(raw.origin_cta)) problems.push(`line ${line}: origin_cta must be book, contact or scan`);
    if (raw.origin_placement && !SAFE_ID.test(raw.origin_placement)) problems.push(`line ${line}: origin_placement must be an ID`);
    if (raw.origin_path && !SAFE_PATH.test(raw.origin_path)) problems.push(`line ${line}: origin_path must be a site path without query or hash`);
    if (raw.source && !ALLOWED.source.has(raw.source)) problems.push(`line ${line}: unknown source ${raw.source}`);
    if (raw.company_size && !ALLOWED.company_size.has(raw.company_size)) problems.push(`line ${line}: unknown company_size ${raw.company_size}`);
    if (raw.timeline && !ALLOWED.timeline.has(raw.timeline)) problems.push(`line ${line}: unknown timeline ${raw.timeline}`);

    const counts = {};
    for (const column of COUNTS) {
      if (!/^\d+$/.test(raw[column])) problems.push(`line ${line}: ${column} must be a non-negative integer`);
      else counts[column] = Number(raw[column]);
    }
    if (Number.isFinite(counts.qualified_leads) && Number.isFinite(counts.crm_leads_received) && counts.qualified_leads > counts.crm_leads_received) {
      problems.push(`line ${line}: qualified_leads cannot exceed crm_leads_received`);
    }
    const key = DIMENSIONS.map((column) => raw[column]).join("|");
    if (seen.has(key)) problems.push(`line ${line}: duplicate segment ${key}`);
    seen.add(key);
    rows.push({ ...raw, ...counts });
  }
  if (!rows.length && !problems.length) problems.push("CSV has no data rows");
  return { rows, problems };
}

const percent = (count, total) => (total ? Math.round((count / total) * 1000) / 10 : 0);

function emptyTotals() {
  return { form_started: 0, lead_submitted: 0, crm_leads_received: 0, qualified_leads: 0 };
}

function addRow(totals, row) {
  for (const column of COUNTS) totals[column] += row[column];
}

function metrics(totals) {
  return {
    formStarted: totals.form_started,
    leadSubmitted: totals.lead_submitted,
    crmLeadsReceived: totals.crm_leads_received,
    qualifiedLeads: totals.qualified_leads,
    completionRate: percent(totals.lead_submitted, totals.form_started),
    qualifiedRate: percent(totals.qualified_leads, totals.crm_leads_received),
  };
}

function compareFields(left, right, fields) {
  for (const field of fields) {
    const result = String(left[field] ?? "").localeCompare(String(right[field] ?? ""));
    if (result) return result;
  }
  return 0;
}

function compareVolume(left, right) {
  return (
    right.qualifiedLeads - left.qualifiedLeads ||
    right.crmLeadsReceived - left.crmLeadsReceived ||
    right.leadSubmitted - left.leadSubmitted ||
    right.formStarted - left.formStarted
  );
}

function groupRows(rows, columns, primarySort, secondarySort) {
  const groups = new Map();
  for (const row of rows) {
    const key = columns.map((column) => row[column] ?? "").join("\u0001");
    let group = groups.get(key);
    if (!group) {
      group = {
        dimensions: Object.fromEntries(columns.map((column) => [column, typeof row[column] === "string" ? row[column] : ""])),
        totals: emptyTotals(),
      };
      groups.set(key, group);
    }
    addRow(group.totals, row);
  }
  return [...groups.values()]
    .map((group) => ({ ...group.dimensions, ...metrics(group.totals) }))
    .sort((left, right) => compareFields(left, right, primarySort) || compareVolume(left, right) || compareFields(left, right, secondarySort));
}

export function summariseRevenue(rows) {
  const totals = emptyTotals();
  for (const row of rows) addRow(totals, row);
  const months = [...new Set(rows.map((row) => row.month))].filter(Boolean).sort();
  return {
    months,
    totals: metrics(totals),
    byFormLocale: groupRows(rows, ["month", "form", "locale"], ["month", "form", "locale"], []),
    byOrigin: groupRows(
      rows,
      ["month", "form", "locale", "origin_cta", "origin_placement", "origin_path"],
      ["month", "form", "locale"],
      ["origin_cta", "origin_placement", "origin_path"],
    ),
    byQualification: groupRows(rows, ["month", "form", "company_size", "timeline"], ["month", "form"], ["company_size", "timeline"]),
  };
}

const display = (value) => (value === "" || value === undefined ? "—" : String(value));

export function renderReport(summary) {
  const totals = summary.totals;
  const lines = [
    "# Monthly revenue and lead report",
    "",
    `- Period: ${summary.months.length ? summary.months.join(", ") : "—"}`,
    `- Form starts (GA4): ${totals.formStarted}`,
    `- Submitted leads (GA4): ${totals.leadSubmitted} (${totals.completionRate}% of starts)`,
    `- CRM leads received: ${totals.crmLeadsReceived}`,
    `- Qualified leads (CRM): ${totals.qualifiedLeads} (${totals.qualifiedRate}% of CRM leads received)`,
    "- `lead_submitted` is a consented JavaScript GA4 event; CRM received is the source of truth for delivered leads. This report contains aggregate counts only.",
    "",
    "## By form and locale",
    "",
    "| Month | Form | Locale | Form starts | Submitted | Completion | CRM leads | Qualified | Qualified rate |",
    "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...summary.byFormLocale.map((row) =>
      `| ${row.month} | ${row.form} | ${row.locale} | ${row.formStarted} | ${row.leadSubmitted} | ${row.completionRate}% | ${row.crmLeadsReceived} | ${row.qualifiedLeads} | ${row.qualifiedRate}% |`,
    ),
    "",
    "## By CTA origin and landing path",
    "",
    "| Month | Form | Locale | CTA | Placement | Origin path | Form starts | Submitted | CRM leads | Qualified |",
    "| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...summary.byOrigin.map((row) =>
      `| ${row.month} | ${row.form} | ${row.locale} | ${display(row.origin_cta)} | ${display(row.origin_placement)} | ${display(row.origin_path)} | ${row.formStarted} | ${row.leadSubmitted} | ${row.crmLeadsReceived} | ${row.qualifiedLeads} |`,
    ),
    "",
    "## By optional qualification",
    "",
    "| Month | Form | Company size | Timeline | Form starts | Submitted | CRM leads | Qualified |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...summary.byQualification.map((row) =>
      `| ${row.month} | ${row.form} | ${display(row.company_size)} | ${display(row.timeline)} | ${row.formStarted} | ${row.leadSubmitted} | ${row.crmLeadsReceived} | ${row.qualifiedLeads} |`,
    ),
  ];
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const file = args.find((arg) => !arg.startsWith("--"));
  const monthArg = args.find((arg) => arg.startsWith("--month="))?.slice("--month=".length);
  if (!file) {
    console.error("usage: node scripts/monitoring/revenue-report.mjs <monthly.csv> [--month=YYYY-MM]");
    process.exit(2);
  }
  if (monthArg && !MONTH.test(monthArg)) {
    console.error("revenue-report: --month must be YYYY-MM");
    process.exit(2);
  }
  let parsed;
  try {
    parsed = parseRevenueCsv(readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`revenue-report: ${error.message}`);
    process.exit(2);
  }
  if (parsed.problems.length) {
    console.error(parsed.problems.map((problem) => `- ${problem}`).join("\n"));
    process.exit(1);
  }
  const rows = monthArg ? parsed.rows.filter((row) => row.month === monthArg) : parsed.rows;
  if (!rows.length) {
    console.error(`revenue-report: no rows for ${monthArg}`);
    process.exit(1);
  }
  console.log(renderReport(summariseRevenue(rows)));
}
