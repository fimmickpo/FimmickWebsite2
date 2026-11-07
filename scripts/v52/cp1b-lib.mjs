/**
 * CP1b exact-baseline checks. They read emitted HTML and the article index.
 * They do not change application copy, canonicals, or source records.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  HANS_META_FIELDS,
  HANS_META_PAGES,
  LOCALE_404_CASES,
  extractPublicMeta,
  loadMetadataAllowlist,
  localeOf,
  repoRoot,
  tradChars,
} from "./cp1-lib.mjs";

export const baselinePath = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures/known-baseline.json");
export const expectedRoutesPath = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures/expected-routes.json");
export const metaOverridePath = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures/kh-meta-overrides.json");
export const articleIndexPath = path.join(repoRoot, "content/legacy/article-index.json");

export const KH_NOTICE = "此文章没有简体中文版本";
export const CANONICAL_ORIGIN = "https://www.fimmick.com";
const BRAND_SUFFIX = " | FIMMICK";

const DATA_ISSUE_SLUGS = [
  "2022-digital-marketing-trends-hong-kong",
  "instagram-2021-top-10-hashtags-and-selection-tips",
  "instagram-2022-top-10-hashtags-reels-and-selection-tips",
  "market-insights-social-media-usage-hong-kong-survey-2023",
  "smb-what-is-tofu-mofu-bofu-sales-funnel",
];

export function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function clip(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:—–-]+$/, "")}…`;
}

/** Same fitting as lib/seo.ts fitTitle / fitDescription. The document title also receives the layout template. */
export function fittedTitle(raw) {
  let text;
  let templated;
  if (raw.includes("FIMMICK")) {
    text = clip(raw, 65);
    templated = false;
  } else if (raw.length + BRAND_SUFFIX.length <= 65) {
    text = raw;
    templated = true;
  } else {
    text = clip(raw, 60);
    templated = false;
  }
  return { text, documentTitle: templated ? `${text}${BRAND_SUFFIX}` : text };
}

export function fittedDescription(raw) {
  const clean = String(raw || "").slice(0, 300).replace(/\s+/g, " ").trim();
  const text = clean;
  if (text.length <= 155) return text;
  let out = "";
  for (const sentence of text.match(/[^.!?。！？]+[.!?。！？]+[\s"”’)]*/g) ?? []) {
    if ((out + sentence).trim().length > 155) break;
    out += sentence;
  }
  return out.trim().length >= 70 ? out.trim() : clip(text, 155);
}

export function loadArticleIndex(file = articleIndexPath) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function hansArticleSource(index, slug) {
  const entry = index.find((item) => item.slug === slug);
  if (!entry) return null;
  const hasZhHans = Boolean(entry.locales?.["zh-hans"]);
  const englishLabel = entry.locales?.en?.contentLanguage === "en";
  const source = hasZhHans ? "zh-hans" : englishLabel ? "en" : entry.locales?.["zh-hant"] ? "zh-hant" : Object.keys(entry.locales || {})[0];
  return { entry, source, meta: entry.locales?.[source] || null, hasZhHans, englishLabel };
}

export function sourceFieldValue(meta, field) {
  if (!meta) return "";
  if (field === "title" || field === "og:title" || field === "twitter:title") return fittedTitle(meta.title);
  return { text: fittedDescription(meta.summary), documentTitle: fittedDescription(meta.summary) };
}

export function expectedEmittedValue(meta, field) {
  const fitted = sourceFieldValue(meta, field);
  if (field === "title") return fitted.documentTitle;
  return fitted.text;
}

export function dataIssueFor(slug, source) {
  if (source === "en" && DATA_ISSUE_SLUGS.includes(slug)) {
    return "Legacy en record is labelled contentLanguage=en but the title and summary are Chinese. /en is not verified English.";
  }
  return "";
}

/** Shape rules for whatever debt rows remain. Counts of KHM, MK, raw 404, and data-issue routes are not fixed. */
export function baselineShapeFailures(entries) {
  const failures = [];
  const ids = new Set();
  for (const entry of entries) {
    if (!entry.id || ids.has(entry.id)) failures.push(`baseline id missing or duplicated: ${entry.id || "?"}`);
    ids.add(entry.id);
    if (!entry.owner || !entry.resolvingCp) failures.push(`${entry.id || "?"} has no owner or resolvingCp`);
    if (entry.route === "*" || entry.path === "*" || entry.value === "*" || String(entry.route || entry.path || "").includes("*")) failures.push(`${entry.id} uses a wildcard`);
    if (entry.httpClass !== "2xx" && entry.httpClass !== "404") failures.push(`${entry.id} httpClass must be 2xx or 404`);
    if (entry.kind === "kh-fallback" || /^KHM-\d+$/.test(entry.id || "")) {
      if (entry.field !== "title" && entry.field !== "meta_desc") failures.push(`${entry.id} is not an original title/meta_desc field`);
      if (!entry.valueSha256 || !entry.sourceRecord || !entry.canonical || !entry.route) failures.push(`${entry.id} is missing route, hash, source, or canonical`);
    }
    if (entry.dataIssue && entry.verifiedEnglish !== false) failures.push(`${entry.id} presents /en as verified English`);
  }
  const allow = loadMetadataAllowlist();
  if (allow.entries.length !== HANS_META_FIELDS || new Set(allow.entries.map((entry) => entry.path)).size !== HANS_META_PAGES) {
    failures.push("the 20-page 39-field allowlist was expanded or shrunk");
  }
  return failures;
}

export function loadBaseline(file = baselinePath) {
  const doc = JSON.parse(fs.readFileSync(file, "utf8"));
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  return { doc, entries, failures: baselineShapeFailures(entries) };
}

export function loadMetaOverrides(file = metaOverridePath) {
  if (!fs.existsSync(file)) return { applyAuthorized: false, entries: [], failures: ["kh metadata override file is missing"] };
  const doc = JSON.parse(fs.readFileSync(file, "utf8"));
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  const failures = [];
  if (typeof doc.applyAuthorized !== "boolean") failures.push("kh metadata override applyAuthorized must be boolean");
  if (doc.applyAuthorized === true) {
    for (const entry of entries) {
      const pinned = entry.route && entry.field && entry.selector && entry.literal && Number.isInteger(entry.count) && entry.count >= 1 && entry.oldHash && typeof entry.newValue === "string";
      if (!pinned || entry.route === "*" || String(entry.route).includes("*")) failures.push(`kh metadata override ${entry.route || "?"} ${entry.field || "?"} is not a pinned literal/selector/count/oldHash/newValue`);
    }
  }
  return { applyAuthorized: doc.applyAuthorized === true, entries, failures };
}

function pinnedOverride(overrides, route, field, oldHash) {
  if (!overrides?.applyAuthorized) return null;
  const hits = overrides.entries.filter((entry) => entry.route === route && entry.field === field);
  if (!hits.length) return null;
  if (hits.length !== 1) return { invalid: true };
  const hit = hits[0];
  const pinned = hit.selector && hit.literal && Number.isInteger(hit.count) && hit.count >= 1 && hit.oldHash && typeof hit.newValue === "string";
  if (!pinned || hit.oldHash !== oldHash) return { invalid: true };
  return { hit };
}

export function loadExpectedRoutes(file = expectedRoutesPath) {
  const doc = JSON.parse(fs.readFileSync(file, "utf8"));
  const routes = Array.isArray(doc.routes) ? doc.routes : [];
  const failures = [];
  if (!routes.length) failures.push("expected-route fixture is empty");
  if (routes.some((route) => route.includes("*"))) failures.push("expected-route fixture has a wildcard");
  if (new Set(routes).size !== routes.length) failures.push("expected-route fixture has duplicates");
  return { doc, routes, failures };
}

export function checkExpectedRoutes(pages, routes) {
  const have = [...new Set(pages.map((page) => page.route).filter((route) => localeOf(route)))];
  const want = new Set(routes);
  const present = new Set(have);
  const missing = routes.filter((route) => !present.has(route)).map((route) => `missing expected route ${route}`);
  const extra = have.filter((route) => !want.has(route)).map((route) => `extra emitted route ${route}`);
  return [...missing, ...extra];
}

export function markerKey(row) {
  return ["2xx", row.route, row.location, row.marker, row.value, String(row.count)].join("\t");
}

function pageNotice(page) {
  return page.html.includes(KH_NOTICE) || page.segmentsText?.includes(KH_NOTICE);
}

function sourceRecordId(slug, source, field) {
  const recordField = field === "title" || field.endsWith("title") ? "title" : "summary";
  return `content/legacy/article-index.json#${slug}/${source}/${recordField}`;
}

export function checkPinnedMeta(pages, entries, index, overrides = null) {
  const failures = [];
  const policy = overrides || loadMetaOverrides();
  if (policy.applyAuthorized) failures.push(...(policy.failures || []));
  const byRoute = new Map();
  for (const page of pages) if (page.route.startsWith("/zh-hans/")) byRoute.set(page.route, page);
  const handled = new Set();
  for (const entry of entries.filter((item) => item.kind === "kh-fallback" || item.kind === "kh-social")) {
    const page = byRoute.get(entry.route);
    if (!page) {
      failures.push(`stale ${entry.id}: ${entry.route} was not emitted`);
      continue;
    }
    const slug = entry.route.split("/").pop();
    const found = hansArticleSource(index, slug);
    if (!found?.meta) {
      failures.push(`${entry.id} source record is missing`);
      continue;
    }
    if (found.hasZhHans) failures.push(`stale fallback ${entry.id}: a zh-hans translation is available`);
    if (!pageNotice(page)) failures.push(`${entry.id} missing notice ${KH_NOTICE}`);
    const meta = extractPublicMeta(page.html);
    const emitted = meta[entry.field] ?? "";
    const override = pinnedOverride(policy, entry.route, entry.field, entry.valueSha256);
    if (override?.invalid) failures.push(`${entry.id} metadata override is not a pinned literal/selector/count/oldHash/newValue`);
    const expected = override?.hit ? override.hit.newValue : expectedEmittedValue(found.meta, entry.field);
    if (emitted !== expected) failures.push(`${entry.id} meta != ${override?.hit ? "pinned new value" : "source field"}`);
    if (sha256(emitted) !== entry.valueSha256) failures.push(`${entry.id} value hash drifted`);
    if (meta.canonical !== entry.canonical) failures.push(`${entry.id} canonical ${meta.canonical || "missing"} != ${entry.canonical}`);
    const sourceRecord = sourceRecordId(slug, found.source, entry.field);
    if (entry.sourceRecord !== sourceRecord) failures.push(`${entry.id} source record ${entry.sourceRecord} != ${sourceRecord}`);
    const issue = dataIssueFor(slug, found.source);
    if (Boolean(entry.dataIssue) !== Boolean(issue)) failures.push(`${entry.id} data-issue annotation drifted`);
    if (issue && entry.verifiedEnglish !== false) failures.push(`${entry.id} presents /en as verified English`);
    handled.add(`${entry.route}\t${entry.field}`);
  }
  if (policy.applyAuthorized) {
    for (const hit of policy.entries) {
      const key = `${hit.route}\t${hit.field}`;
      if (handled.has(key)) continue;
      const page = byRoute.get(hit.route);
      const emitted = page ? (extractPublicMeta(page.html)[hit.field] ?? "") : "";
      if (!page || emitted !== hit.newValue) failures.push(`override ${hit.route} ${hit.field} emitted != pinned newValue`);
      else handled.add(key);
    }
  }
  for (const entry of entries.filter((item) => item.kind === "m20-social")) {
    const page = byRoute.get(entry.route);
    const emitted = page ? (extractPublicMeta(page.html)[entry.field] ?? "") : "";
    if (!page || sha256(emitted) !== entry.valueSha256 || !tradChars(emitted).length) failures.push(`stale ${entry.id}: ${entry.route} ${entry.field} no longer matches the pinned og/twitter value`);
    handled.add(`${entry.route}\t${entry.field}`);
  }
  const allowKeys = new Set(loadMetadataAllowlist().entries.map((item) => `${item.path}\t${item.field}`));
  for (const page of pages) {
    if (!page.route.startsWith("/zh-hans/")) continue;
    const meta = extractPublicMeta(page.html);
    for (const field of ["title", "meta_desc", "og:title", "og:description", "twitter:title", "twitter:description"]) {
      const value = meta[field] || "";
      if (!value || !tradChars(value).length) continue;
      const key = `${page.route}\t${field}`;
      if (handled.has(key) || allowKeys.has(key)) continue;
      failures.push(`new zh-hans Traditional ${field} ${page.route}`);
    }
  }
  return failures;
}

export function checkMarkerInventory(observed, entries) {
  const failures = [];
  const inventory = entries.filter((entry) => entry.kind === "marker" && entry.httpClass === "2xx");
  const inv = new Map();
  for (const entry of inventory) {
    const key = markerKey(entry);
    if (inv.has(key)) failures.push(`duplicate marker baseline ${entry.id}`);
    inv.set(key, entry);
  }
  const seen = new Set();
  for (const row of observed) {
    if (row.httpClass && row.httpClass !== "2xx") continue;
    const key = markerKey(row);
    seen.add(key);
    if (!inv.has(key)) failures.push(`new marker ${row.route} ${row.location} ${row.marker}`);
  }
  for (const [key, entry] of inv) {
    if (!seen.has(key)) failures.push(`stale marker ${entry.id} ${entry.route} ${entry.location} ${entry.marker}`);
  }
  return failures;
}

export function checkRaw404Inventory(results, entries) {
  const failures = [];
  const inventory = entries.filter((entry) => entry.kind === "raw-404");
  const probed = new Set(results.map((result) => result.path));
  for (const expectedCase of LOCALE_404_CASES) {
    if (!probed.has(expectedCase.path)) failures.push(`404 probe missing ${expectedCase.path}`);
  }
  const byPath = new Map(inventory.map((entry) => [entry.path, entry]));
  for (const result of results) {
    const entry = byPath.get(result.path);
    if (!result.failures.length) {
      if (entry) failures.push(`resolved 404 still listed ${entry.id}`);
      continue;
    }
    if (!entry) {
      failures.push(`new 404 defect ${result.path}`);
      continue;
    }
    const got = JSON.stringify(result.failures);
    const want = JSON.stringify(entry.failures);
    if (got !== want) failures.push(`${entry.id} failures drifted: ${got} != ${want}`);
    if (result.status !== 404 && !result.failures.some((line) => line.startsWith("status "))) failures.push(`${entry.id} status mismatch was not asserted`);
  }
  for (const entry of inventory) if (!probed.has(entry.path)) failures.push(`stale 404 ${entry.id}`);
  return failures;
}

export function classifyMarker(row) {
  const marker = row.marker;
  const route = row.route;
  if (row.location === "main" && route === "/en/products/creativemax" && marker === "Pending confirmation") return fixed("MK-01", "Fiona", "D5/C4 HOLD");
  if (row.location === "main" && route === "/en/products/creativemax" && marker === "待確認") return fixed("MK-02", "Fiona", "D5/C4 HOLD");
  if (row.location === "main" && route === "/en/scan" && marker === "Unwired") return fixed("MK-03", "Fiona", "D6/C2 HOLD");
  if (row.location === "main" && route === "/zh-hant/cases" && marker.toLowerCase() === "t721u") return fixed("MK-04", "CP2", "CP2");
  if (row.location === "main" && route === "/zh-hant/cases" && marker.toLowerCase() === "t713s3446") return fixed("MK-05", "CP2", "CP2");
  if (row.location === "main" && route === "/zh-hant/products/creativemax" && marker === "待確認") return fixed("MK-06", "Fiona", "D5/C4 HOLD");
  if (route === "/zh-hant/cases" && marker === "DRAFT") return open("INS", "CP2", "CP2");
  if (row.location === "footer" && marker === "〔") return open("FTR", "CP2 C1", "CP2 C1");
  if ((row.location === "nav" || row.location === "header" || row.location === "footer") && (marker === "待確認" || marker === "待确认" || marker === "Pending confirmation")) {
    return open("CHR", "Fiona", "outside approved C1/C3; chrome-copy baseline only, not a waiver");
  }
  if (row.location === "id") return open("TID", "Fiona", "not in approved C1/C3; baseline only");
  if (marker === "OpenCC") return open("OCC", "Fiona", "tool name in public HTML; baseline only, not a waiver");
  if (marker === "未经批准" || marker === "未經批准") return open("NAP", "Fiona", "true limitation retained; baseline only, not a deletion");
  if (marker === "DRAFT" || marker === "Sophie" || marker === "legal check" || marker === "EN labels to match" || marker.includes("未取得肖像")) {
    return open("INS", "Fiona", "outside approved C1/C3; internal-instruction baseline only, not a waiver");
  }
  return null;
}

function fixed(id, owner, resolvingCp) {
  return { id, owner, resolvingCp, assign: "fixed" };
}

function open(prefix, owner, resolvingCp) {
  return { prefix, owner, resolvingCp, assign: "open" };
}

export function observationSummary(entries) {
  const counts = {};
  for (const entry of entries) {
    const prefix = entry.id.replace(/-?\d+$/, "") || entry.kind;
    counts[prefix] = (counts[prefix] || 0) + 1;
  }
  return counts;
}
