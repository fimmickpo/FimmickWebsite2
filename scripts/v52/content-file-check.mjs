#!/usr/bin/env node
/**
 * Plan E4: check a Content File version against the site's v5.2 copy, and compare two versions.
 *
 *   node scripts/v52/content-file-check.mjs <content-file.md>                      report to stdout
 *   node scripts/v52/content-file-check.mjs <content-file.md> --out=report.md      report to a file
 *   node scripts/v52/content-file-check.mjs <new.md> --against=<old.md>            what changed between versions
 *   node scripts/v52/content-file-check.mjs <content-file.md> --json               machine-readable result
 *
 * Read-only. Since R9 the published copy is the typed content in content/v52/pages/*.json; this tool reads
 * it as published, from the production build (run `npm run build` first): each page's <main> and the
 * header and footer around it. The Content File is not committed; pass its path.
 *
 * What counts as a public string (everything else in the Content File is a process note):
 *   - table cells in a column headed EN, 繁中 or 简中 (also "EN body", "繁中 body"); other columns
 *     (row labels, routes, status, internal or live names) are skipped
 *   - lines `EN: …`, `繁中：…`, `**Section title EN:** …`
 *   - `Label: English／中文` lines (`- Title: …／…`, `H1: …／…`), except labels that introduce notes
 *     (Banned, Live public name, Package, Workflow, Hub, Scope bullets, …)
 *   - list items that lead with a bold sentence (`1. **Be found by AI search.** …`) and the bold
 *     Chinese line under them
 *   - plain English paragraphs of six words or more, and lines that start with `／` (their Chinese)
 * 〔…〕 markers, `→ /route` targets and `…` truncations are removed; a truncated string is checked
 * fragment by fragment.
 *
 * Each string is split into sentences. A string is `exact` when every sentence appears on one of the
 * section's pages (scripts/v52/content-file-map.json), `case` when it appears only if capitalisation
 * is ignored, `partial` when some sentences appear, and `missing` otherwise. 简中 strings are checked
 * against the zh-Hans override when the page has one, and otherwise reported as not checked.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(import.meta.dirname, "../..");

const NOTE_LABELS = new Set([
  "banned",
  "live public name",
  "package",
  "workflow",
  "hub",
  "scope bullets",
  "sample dashboard labels",
  "sections",
  "teasers",
  "detail pages",
  "leadership",
  "status badge",
  "target",
  "rule",
  "route",
  "f02",
]);

/** Subsections that hold rules for writers, not public copy. */
const NOTE_HEADINGS = /^(voice rules|rules)\b/i;

/** Locale of a table header cell, or null when the column is not public copy. */
export function columnLocale(header) {
  const h = header.replace(/\*/g, "").trim();
  if (/^EN(\s|$|（|\()/.test(h)) return "en";
  if (/^(Display|Name|Subtitle)(\s|$|（|\()/.test(h)) return "en";
  if (/^繁中/.test(h)) return "zh-hant";
  if (/^简中/.test(h)) return "zh-hans";
  return null;
}

const CJK = /[㐀-鿿]/;
export const scriptOf = (s) => (CJK.test(s) ? "zh" : "en");

/** Remove markers, routes and markdown; return the public fragments of one slot. */
export function cleanSlot(raw) {
  const s = raw
    .replace(/〔[^〕]*〕/g, " ")
    .replace(/（見[^）]*）/g, " ")
    .replace(/\*\*/g, "")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\s+Tag:\s.*$/, "")
    .replace(/\s+([.。,，;；])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (!s || s === "—" || s === "-") return [];
  if (/^[（(].*[)）]$/.test(s)) return []; // a whole-cell parenthesis is a note
  return s
    .split(/\s*(?:→|->)\s*|\s+·\s+|…+|\.{3}/)
    .map((f) => f.replace(/^[\s,，、;；.。]+|[\s,，、;；]+$/g, "").trim())
    .filter((f) => !/^(?:mailto:\S+|\/[\w\-/#]*|#[\w-]+|mailto)$/.test(f))
    .filter((f) => f.length >= (scriptOf(f) === "zh" ? 2 : 3));
}

/** `English／中文 · English／中文` into its halves. */
function halves(text) {
  return text.split(/\s+·\s+|\s+\d+\.\s+/).flatMap((part) => part.split("／"));
}

/** Split one public string into sentences. */
export function sentences(text) {
  const out = [];
  for (const part of text.split(/(?<=[.!?。！？])\s*(?=\S)/)) {
    const p = part.trim();
    if (p) out.push(p);
  }
  return out;
}

/**
 * Parse a Content File into sections: { slug, route, check, strings: [{ locale, text, line }], banned: [...] }.
 */
export function parseContentFile(md) {
  const lines = md.split(/\r?\n/);
  const sections = [];
  let cur = null;
  let table = null; // { locales: (string|null)[] }
  let inNotes = false;
  const push = (locale, raw, line) => {
    if (!cur) return;
    for (const text of cleanSlot(raw)) {
      const loc = locale ?? (scriptOf(text) === "zh" ? "zh-hant" : "en");
      if (loc === "en" && scriptOf(text) === "zh") continue; // a note in a Latin slot
      cur.strings.push({ locale: loc, text, line });
    }
  };
  lines.forEach((rawLine, i) => {
    const line = rawLine.replace(/\s+$/, "");
    const n = i + 1;
    const h1 = /^# (\S+)(?:\s+—\s+(.*))?$/.exec(line);
    if (h1) {
      cur = { slug: h1[1], title: h1[2] ?? "", strings: [], banned: [] };
      sections.push(cur);
      table = null;
      inNotes = false;
      return;
    }
    if (!cur) return;
    const sub = /^#{2,}\s+(.*)$/.exec(line);
    if (sub) {
      inNotes = NOTE_HEADINGS.test(sub[1]);
      table = null;
      return;
    }
    if (inNotes) return;
    if (/^\|/.test(line)) {
      const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) return;
      if (!table) {
        table = { locales: cells.map(columnLocale) };
        return;
      }
      cells.forEach((c, k) => {
        const loc = table.locales[k];
        if (loc) push(loc, c, n);
      });
      return;
    }
    table = null;
    if (cur.slug === "banned-claims") {
      const item = /^\s*-\s+(.*)$/.exec(line);
      if (item && !item[1].includes("相反")) {
        for (const term of item[1].replace(/（[^）]*）/g, "").split(/\s+\/\s+|／|；/)) {
          const t = term.replace(/[；;].*$/, "").trim();
          // A single lower-case word ("logo") describes a rule; it is not a banned phrase.
          if (t.length >= 4 && !/[…]/.test(t) && !/^[a-z]+$/.test(t)) cur.banned.push({ text: t, line: n });
        }
      }
      return;
    }
    if (/^#{2,}\s/.test(line) || /^>/.test(line) || /^---/.test(line) || !line.trim()) return;

    // `EN: …`, `繁中：…`, `**Section title EN:** …`, `**繁中：** …`
    const tagged = /^\s*(?:[-*]\s+)?(?:\*\*)?(?:[\w ]*?\b)?(EN|繁中|简中)(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*(.+)$/.exec(line);
    if (tagged && !/[|]/.test(line)) {
      push(tagged[1] === "EN" ? "en" : tagged[1] === "繁中" ? "zh-hant" : "zh-hans", tagged[2], n);
      return;
    }
    // `- Label: English／中文` and `H1: English／中文`
    const labelled = /^\s*(?:[-*]\s+)?([A-Za-z][A-Za-z0-9 ()#.'’\-]*?)\s*(?:（[^）]*）)?\s*[:：]\s+(.+)$/.exec(line);
    // A label is a few words ("Title", "PDF helper (t839 6A)"); a sentence that ends in a colon is copy.
    if (labelled && labelled[1].replace(/\s*\(.*\)$/, "").trim().split(/\s+/).length <= 4) {
      const label = labelled[1].replace(/\s*\(.*\)$/, "").trim().toLowerCase();
      if (NOTE_LABELS.has(label)) return;
      for (const half of halves(labelled[2])) push(null, half, n);
      return;
    }
    // `1. **Lead.** rest` and the bold Chinese line under it; `1. One job first.／先做好一項工作。`
    const item = /^\s*(?:\d+\.|[-*])\s+(.+)$/.exec(line);
    if (item) {
      const body = item[1];
      if (/^\*\*/.test(body) || body.includes("／")) {
        for (const half of halves(body)) push(null, half, n);
      } else if (/^\s{2,}\*\*/.test(rawLine)) {
        push(null, body, n);
      }
      return;
    }
    if (/^\s{2,}\*\*/.test(rawLine)) {
      push(null, line, n);
      return;
    }
    // `／中文` continuation lines, and plain English paragraphs.
    if (/^／/.test(line)) {
      push("zh-hant", line.slice(1), n);
      return;
    }
    if (scriptOf(line) === "en" && line.trim().split(/\s+/).length >= 6) push("en", line, n);
  });
  return sections;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#x27": "'" };
export function htmlText(html) {
  return normalise(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
        const k = e.toLowerCase();
        if (ENTITIES[k]) return ENTITIES[k];
        if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16));
        if (k.startsWith("#")) return String.fromCodePoint(parseInt(k.slice(1), 10));
        return m;
      }),
  );
}

export function normalise(s) {
  return s
    .replace(/[   ]/g, " ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Published text per locale for one section. `site` has the catalog's shape with each page's published
 * HTML as `main`, the zh-Hans overrides under `hans`, and the chrome per locale (siteFromBuild, or the
 * rendered components in tests/unit/content-file-check.test.ts).
 */
export function sectionText(catalog, entry) {
  const out = { en: "", "zh-hant": "", "zh-hans": "" };
  const hansChecked = new Set();
  for (const id of entry.pages ?? []) {
    const page = catalog.pages[id];
    // A page the build does not publish (siteFromBuild skips it) carries no text; map typos are caught by
    // tests/unit/content-file-check.test.ts, which checks every map entry against the catalog.
    if (!page) continue;
    for (const loc of ["en", "zh-hant"]) {
      const p = page[loc];
      if (p) out[loc] += ` ${normalise(p.title ?? "")} ${normalise(p.description ?? "")} ${htmlText(p.main ?? "")}`;
    }
    const h = catalog.hans?.[id];
    if (h) {
      hansChecked.add(id);
      out["zh-hans"] += ` ${normalise(h.title ?? "")} ${normalise(h.description ?? "")} ${htmlText(h.main ?? "")}`;
    }
  }
  if (entry.chrome) {
    out.en += ` ${htmlText(catalog.chrome.en)}`;
    out["zh-hant"] += ` ${htmlText(catalog.chrome["zh-hant"])}`;
    out["zh-hans"] += ` ${htmlText(catalog.chrome["zh-hans"])}`;
    hansChecked.add("chrome");
  }
  return { text: out, hansChecked: hansChecked.size > 0 };
}

export function statusOf(text, haystack) {
  const parts = sentences(normalise(text));
  const lower = haystack.toLowerCase();
  let exact = 0;
  let loose = 0;
  for (const p of parts) {
    if (haystack.includes(p)) exact++;
    else if (lower.includes(p.toLowerCase())) loose++;
  }
  if (exact === parts.length) return "exact";
  if (exact + loose === parts.length) return "case";
  if (exact + loose > 0) return "partial";
  return "missing";
}

export function checkContentFile(md, catalog, map) {
  const sections = parseContentFile(md);
  const results = [];
  for (const s of sections) {
    const entry = map.sections[s.slug];
    if (!entry) {
      results.push({ slug: s.slug, unmapped: true, strings: s.strings.length });
      continue;
    }
    if (entry.check === "skip") continue;
    if (entry.check === "absent") {
      const everywhere = { pages: Object.keys(catalog.pages), chrome: true };
      const { text } = sectionText(catalog, everywhere);
      const hits = [];
      for (const b of s.banned) {
        for (const loc of ["en", "zh-hant", "zh-hans"]) {
          const at = text[loc].toLowerCase().indexOf(b.text.toLowerCase());
          if (at >= 0) hits.push({ ...b, locale: loc, context: text[loc].slice(Math.max(0, at - 50), at + b.text.length + 50) });
        }
      }
      results.push({ slug: s.slug, check: "absent", terms: s.banned.length, hits });
      continue;
    }
    const { text, hansChecked } = sectionText(catalog, entry);
    const rows = s.strings.map((str) => {
      if (str.locale === "zh-hans" && !hansChecked) return { ...str, status: "not-checked" };
      return { ...str, status: statusOf(str.text, text[str.locale]) };
    });
    results.push({ slug: s.slug, check: "present", pages: entry.pages, chrome: !!entry.chrome, rows });
  }
  const mapped = new Set(sections.map((s) => s.slug));
  const unused = Object.keys(map.sections).filter((k) => !mapped.has(k));
  return { results, unused };
}

/** Strings added and removed between two Content File versions, per section and locale. */
export function diffVersions(newMd, oldMd) {
  const key = (s) => `${s.locale}\u0000${normalise(s.text)}`;
  const index = (md) => new Map(parseContentFile(md).map((s) => [s.slug, new Map(s.strings.map((x) => [key(x), x]))]));
  const a = index(newMd);
  const b = index(oldMd);
  const out = [];
  for (const slug of new Set([...a.keys(), ...b.keys()])) {
    const now = a.get(slug) ?? new Map();
    const before = b.get(slug) ?? new Map();
    const added = [...now].filter(([k]) => !before.has(k)).map(([, v]) => v);
    const removed = [...before].filter(([k]) => !now.has(k)).map(([, v]) => v);
    if (added.length || removed.length) out.push({ slug, added, removed, newSection: !b.has(slug), droppedSection: !a.has(slug) });
  }
  return out;
}

const LABEL = { exact: "on the site", case: "on the site, different capitalisation", partial: "partly on the site", missing: "not on the site", "not-checked": "not checked (no zh-Hans override for this page)" };

export function renderReport({ results, unused }, source) {
  const lines = [`# Content File check: ${source}`, ""];
  const totals = { exact: 0, case: 0, partial: 0, missing: 0, "not-checked": 0 };
  for (const r of results) for (const row of r.rows ?? []) totals[row.status]++;
  lines.push(
    "Generated by `scripts/v52/content-file-check.mjs` against the published site (the production build of content/v52/pages). Read-only. A string that is not on the site is not necessarily an error: later instructions (for example the t979u brief) can supersede the Content File; check each one against the instruction that applies.",
    "",
    "| Result | Strings |",
    "|---|---|",
    ...Object.entries(totals).map(([k, v]) => `| ${LABEL[k]} | ${v} |`),
    "",
  );
  for (const r of results) {
    if (r.unmapped) {
      lines.push(`## ${r.slug}`, "", `Not in scripts/v52/content-file-map.json (${r.strings} strings). Add the section to the map.`, "");
      continue;
    }
    if (r.check === "absent") {
      lines.push(`## ${r.slug}`, "", `${r.terms} banned terms checked on every catalog page and the chrome: ${r.hits.length} found.`, "");
      for (const h of r.hits) lines.push(`- "${h.text}" (${h.locale}, Content File line ${h.line}): …${h.context}…`);
      if (r.hits.length) lines.push("", "A hit can be a negation the Content File requires (for example \"is this a standard package? No.\"); review each one.", "");
      continue;
    }
    const counts = {};
    for (const row of r.rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
    const where = [...r.pages, ...(r.chrome ? ["chrome"] : [])].join(", ") || "—";
    lines.push(`## ${r.slug}`, "", `Pages: ${where}. ${r.rows.length} strings: ${Object.entries(counts).map(([k, v]) => `${v} ${LABEL[k]}`).join(", ") || "none"}.`, "");
    const open = r.rows.filter((row) => row.status !== "exact");
    if (open.length) {
      lines.push("| Line | Locale | Result | Content File string |", "|---|---|---|---|");
      for (const row of open) lines.push(`| ${row.line} | ${row.locale} | ${LABEL[row.status]} | ${row.text.replace(/\|/g, "\\|")} |`);
      lines.push("");
    }
  }
  if (unused.length) lines.push("## Map entries with no section in this Content File", "", unused.map((u) => `- ${u}`).join("\n"), "");
  return `${lines.join("\n")}\n`;
}

export function renderDiff(diff, newSource, oldSource) {
  const lines = [`# Content File changes: ${oldSource} → ${newSource}`, ""];
  if (!diff.length) lines.push("No public string changed.", "");
  for (const d of diff) {
    lines.push(`## ${d.slug}${d.newSection ? " (new section)" : ""}${d.droppedSection ? " (section removed)" : ""}`, "");
    for (const s of d.removed) lines.push(`- removed (${s.locale}): ${s.text}`);
    for (const s of d.added) lines.push(`- added (${s.locale}, line ${s.line}): ${s.text}`);
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

/** The published site from the production build: per page and locale its <main>, and the chrome around it. */
export function siteFromBuild(dir = join(root, ".next/server/app")) {
  const catalog = JSON.parse(readFileSync(join(root, "content/v52/catalog.json"), "utf8"));
  if (!existsSync(join(dir, "en.html"))) throw new Error(`content-file-check: no build in ${dir}. Run a production build first (npm run build).`);
  const read = (locale, route) => {
    const file = join(dir, `${locale}${route === "/" ? "" : route}.html`);
    if (!existsSync(file)) return null; // a catalog page no route publishes (e.g. a retired document)
    const html = readFileSync(file, "utf8");
    const start = html.indexOf("<main");
    const end = html.lastIndexOf("</main>");
    const body = html.slice(html.indexOf("<body"), html.lastIndexOf("</body>"));
    return { main: html.slice(start, end + 7), chrome: body.replace(html.slice(start, end + 7), " ") };
  };
  const site = { pages: {}, hans: {}, chrome: {} };
  for (const [id, page] of Object.entries(catalog.pages)) {
    const en = read("en", page.route);
    if (!en) continue;
    site.pages[id] = { route: page.route, en: { ...page.en, main: en.main }, "zh-hant": { ...page["zh-hant"], main: read("zh-hant", page.route)?.main ?? "" } };
    if (catalog.hans[id]) site.hans[id] = { ...catalog.hans[id], main: read("zh-hans", page.route)?.main ?? "" };
  }
  for (const locale of ["en", "zh-hant", "zh-hans"]) site.chrome[locale] = read(locale, "/").chrome.replace(/<script[\s\S]*?<\/script>/g, " ");
  return site;
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith("--"));
  const opt = (name) => argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=");
  if (!args[0]) {
    console.error("usage: node scripts/v52/content-file-check.mjs <content-file.md> [--against=<older.md>] [--out=<file>] [--json]");
    process.exit(2);
  }
  const md = readFileSync(args[0], "utf8");
  let output;
  if (opt("against")) {
    const diff = diffVersions(md, readFileSync(opt("against"), "utf8"));
    output = argv.includes("--json") ? `${JSON.stringify(diff, null, 2)}\n` : renderDiff(diff, args[0], opt("against"));
  } else {
    const map = JSON.parse(readFileSync(join(root, "scripts/v52/content-file-map.json"), "utf8"));
    const result = checkContentFile(md, siteFromBuild(), map);
    output = argv.includes("--json") ? `${JSON.stringify(result, null, 2)}\n` : renderReport(result, args[0].split("/").pop());
  }
  if (opt("out")) {
    writeFileSync(opt("out"), output);
    console.log(`wrote ${opt("out")}`);
  } else process.stdout.write(output);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv.slice(2));
