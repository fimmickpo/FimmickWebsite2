#!/usr/bin/env node
/**
 * Summarise field monitoring (R11) from exported runtime logs: every line containing `rum {json}`
 * (Vercel: Logs, filter "rum", export; or `vercel logs <deployment> > logs.txt`).
 *
 *   node scripts/monitoring/rum-summary.mjs logs.txt [--min 5]
 *
 * Prints, per page (and for the whole site), the page views and the p75 of each Core Web Vital with
 * its rating (good / needs improvement / poor, web.dev thresholds), then the script errors by count.
 */
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

export const THRESHOLDS = { lcp: [2500, 4000], inp: [200, 500], cls: [0.1, 0.25], fcp: [1800, 3000], ttfb: [800, 1800] };

export function p75(values) {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.75) - 1)];
}

export const rating = (metric, value) => (value === undefined ? "" : value <= THRESHOLDS[metric][0] ? "good" : value <= THRESHOLDS[metric][1] ? "needs improvement" : "poor");

/**
 * Reports from log text. A line is either plain (`... rum {json}`) or a JSON log record whose
 * `message` holds that text (Vercel's JSON export); other lines are ignored.
 */
export function readReports(text) {
  const out = [];
  for (const raw of text.split("\n")) {
    let line = raw;
    try {
      const record = JSON.parse(raw);
      if (record && typeof record.message === "string") line = record.message;
    } catch {
      // A plain text line.
    }
    const at = line.indexOf("rum {");
    if (at < 0) continue;
    try {
      out.push(JSON.parse(line.slice(at + 4, line.lastIndexOf("}") + 1)));
    } catch {
      // A truncated line.
    }
  }
  return out;
}

export function summarise(reports, min = 1) {
  const pages = new Map();
  const errors = new Map();
  for (const r of reports) {
    if (r.k === "v") {
      const locale = /^\/(en|zh-hant|zh-hans)(?:\/|$)/.exec(r.p)?.[1];
      const keys = [r.p, "(site)", ...(locale ? [`(locale: ${locale})`] : [])];
      for (const key of keys) {
        const page = pages.get(key) ?? { views: 0, metrics: {} };
        page.views += 1;
        for (const [m, v] of Object.entries(r.m ?? {})) (page.metrics[m] ??= []).push(v);
        pages.set(key, page);
      }
    } else if (r.k === "e") {
      const key = `${r.msg} @ ${r.src ?? "?"}:${r.line ?? "?"}`;
      const e = errors.get(key) ?? { count: 0, pages: new Set() };
      e.count += 1;
      e.pages.add(r.p);
      errors.set(key, e);
    }
  }
  const rows = [...pages].filter(([k, p]) => k === "(site)" || p.views >= min).map(([page, p]) => ({
    page,
    views: p.views,
    ...Object.fromEntries(Object.keys(THRESHOLDS).map((m) => [m, p75(p.metrics[m] ?? [])])),
    samples: Object.fromEntries(Object.keys(THRESHOLDS).map((m) => [m, (p.metrics[m] ?? []).length])),
  }));
  rows.sort((a, b) => (a.page === "(site)" ? -1 : b.page === "(site)" ? 1 : b.views - a.views));
  return { rows, errors: [...errors].sort((a, b) => b[1].count - a[1].count).map(([key, e]) => ({ error: key, count: e.count, pages: [...e.pages].slice(0, 3) })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: node scripts/monitoring/rum-summary.mjs <exported-logs.txt> [--min 5]");
    process.exit(2);
  }
  const min = process.argv.includes("--min") ? Number(process.argv[process.argv.indexOf("--min") + 1]) : 1;
  const { rows, errors } = summarise(readReports(readFileSync(file, "utf8")), min);
  const fmt = (m, v, count) => (v === undefined ? "–" : `${m === "cls" ? v : Math.round(v)} (${count < min ? "insufficient samples" : rating(m, v)}; n=${count})`);
  console.log("| Page | Views | LCP p75 | INP p75 | CLS p75 | FCP p75 | TTFB p75 |\n| --- | --- | --- | --- | --- | --- | --- |");
  for (const r of rows) console.log(`| ${r.page} | ${r.views} | ${["lcp", "inp", "cls", "fcp", "ttfb"].map((m) => fmt(m, r[m], r.samples[m])).join(" | ")} |`);
  console.log(errors.length ? `\nScript errors:\n${errors.map((e) => `- ${e.count}× ${e.error} (${e.pages.join(", ")})`).join("\n")}` : "\nNo script errors reported.");
}
