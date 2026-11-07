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
  decodeEntities,
  extractPublicMeta,
  loadMetadataAllowlist,
  localeOf,
  repoRoot,
  tradChars,
} from "./cp1-lib.mjs";

export const baselinePath = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures/known-baseline.json");
export const expectedRoutesPath = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures/expected-routes.json");
export const metaOverridePath = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures/kh-meta-overrides.json");
export const khProvenancePath = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures/kh-fallback-provenance.json");
export const articleIndexPath = path.join(repoRoot, "content/legacy/article-index.json");

export const KH_NOTICE = "此文章没有简体中文版本";
export const CANONICAL_ORIGIN = "https://www.fimmick.com";
/** Fields an authorized override may name. Anything else is an unauthorized field. */
export const KH_OVERRIDE_FIELDS = ["title", "meta_desc", "og:title", "og:description", "twitter:title", "twitter:description"];
/** Shared copies checked even after a debt row is removed. 38 articles × these four fields = 152. */
export const KH_SHARED_FIELDS = ["og:title", "og:description", "twitter:title", "twitter:description"];
/**
 * Fallback titles with no Traditional-character debt row. They stay source-pinned.
 * This list is not an apply set and it does not add the 225 candidates.
 */
export const KH_TITLE_HOLDS = ["instagram-ban", "instagram-likes-tips", "generate-instagram-lead"];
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
    const selectors = new Set();
    const fields = new Set();
    for (const entry of entries) {
      const expectedCount = Number.isInteger(entry.expectedCount) ? entry.expectedCount : entry.count;
      const countAgrees = entry.count == null || entry.expectedCount == null || entry.count === entry.expectedCount;
      const pinned = entry.route && KH_OVERRIDE_FIELDS.includes(entry.field) && entry.selector && typeof entry.before === "string" && entry.oldHash && typeof entry.literal === "string" && entry.newHash && Number.isInteger(expectedCount) && expectedCount >= 1 && countAgrees;
      const key = `${entry.route}\t${entry.selector || ""}`;
      const fieldKey = `${entry.route}\t${entry.field || ""}`;
      if (!pinned || entry.route === "*" || String(entry.route).includes("*") || selectors.has(key) || fields.has(fieldKey)) {
        failures.push(`kh metadata override ${entry.route || "?"} ${entry.field || "?"} is not a unique route/selector/expectedCount/before/oldHash/literal/newHash`);
      }
      selectors.add(key);
      fields.add(fieldKey);
    }
  }
  return { applyAuthorized: doc.applyAuthorized === true, entries, failures };
}

function normText(text) {
  return decodeEntities(String(text || "")).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function plainInline(text) {
  return normText(String(text || "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1"));
}

/** Selector match texts. null means the selector is not enforceable, so the caller fails closed. */
export function selectorTexts(html, selector) {
  const sel = String(selector || "").replace(/\s+/g, "").replace(/["']/g, "");
  if (!sel) return [];
  if (sel === "head>title" || sel === "title") return [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map((match) => normText(match[1]));
  if (sel === "h1") return [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) => normText(match[1].replace(/<[^>]+>/g, " ")));
  const meta = sel.match(/^meta\[(?:name|property)=([^[\]]+)\]$/);
  if (!meta) return null;
  const want = meta[1].toLowerCase();
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const found = [];
  for (const tag of tags) {
    const attr = tag.match(/\b(?:name|property)=["']?([^"'\s>]+)/i)?.[1]?.toLowerCase() || "";
    if (attr !== want) continue;
    found.push(normText(tag.match(/\bcontent=["']([^"']*)["']/i)?.[1] || ""));
  }
  return found;
}

function sourceProvenance(index, route, field) {
  const slug = String(route || "").split("/").filter(Boolean).pop() || "";
  const found = hansArticleSource(index, slug);
  if (!found?.meta) return { slug, missing: true };
  return { slug, found, value: expectedEmittedValue(found.meta, field) };
}

function titleHoldField(slug, field) {
  return KH_TITLE_HOLDS.includes(slug) && (field === "title" || String(field || "").endsWith("title"));
}

/** One authorized pin. Returns only the first target failure so a negative can name its reason. */
export function overridePinFailures(entry, page, sourceValue) {
  const id = `${entry.route || "?"} ${entry.field || "?"}`;
  const slug = String(entry.route || "").split("/").filter(Boolean).pop() || "";
  if (!KH_OVERRIDE_FIELDS.includes(entry.field)) return [`unauthorized field ${id}`];
  if (titleHoldField(slug, entry.field)) return [`title hold ${slug} ${entry.field}`];
  if (!entry.selector) return [`missing selector ${id}`];
  if (sourceValue == null) return [`old-value provenance unavailable ${id}`];
  const before = entry.before;
  if (before !== sourceValue || entry.oldHash !== sha256(sourceValue) || entry.oldHash !== sha256(String(before ?? ""))) return [`wrong oldHash ${id}`];
  const expectedCount = Number.isInteger(entry.expectedCount) ? entry.expectedCount : entry.count;
  if (!Number.isInteger(expectedCount) || expectedCount < 1) return [`missing expected count ${id}`];
  if (entry.count != null && entry.expectedCount != null && entry.count !== entry.expectedCount) return [`count ${entry.expectedCount} != ${entry.count} ${id}`];
  if (!page) return [`missing selector ${entry.route} ${entry.selector}`];
  const matches = selectorTexts(page.html, entry.selector);
  if (matches == null) return [`selector not enforceable ${entry.route} ${entry.selector}`];
  if (matches.length === 0) return [`missing selector ${entry.route} ${entry.selector}`];
  if (matches.length > expectedCount) return [`extra occurrence ${entry.route} ${entry.selector}`];
  if (matches.length !== expectedCount) return [`count ${expectedCount} != ${matches.length} ${id}`];
  if (typeof entry.literal !== "string" || entry.newHash !== sha256(entry.literal)) return [`literal candidate ${id}`];
  if (entry.newValue != null && entry.newValue !== entry.literal) return [`literal candidate != newValue ${id}`];
  if (matches.some((text) => text !== entry.literal)) return [`literal candidate != selector text ${id}`];
  return [];
}

export function khBodySha256(blocks) {
  return sha256(JSON.stringify(blocks));
}

export function visibleBodyStrings(blocks) {
  let body = Array.isArray(blocks) ? blocks.slice() : [];
  const heading = (block, text) => block?.t === "h" && String(block.x || "").trim() === text;
  if (body.length >= 4 && heading(body[body.length - 4], "About FIMMICK") && heading(body[body.length - 2], "Get Started")) body = body.slice(0, -4);
  const strings = [];
  for (let i = 0; i < body.length; i += 1) {
    const block = body[i];
    const next = body[i + 1];
    if (block?.t === "p" && /^explore further\s*[:：]?\s*$/i.test(String(block.x || "").trim()) && next && next.t !== "ul") {
      i += 1;
      const after = body[i + 1];
      if (after?.t === "p" && /^[?？]$/.test(String(after.x || "").trim())) i += 1;
      continue;
    }
    if (block?.t === "ul") strings.push(...(block.items || []).map(plainInline).filter((item) => item.length >= 12));
    else if (block?.x) {
      const text = plainInline(block.x);
      if (text.length >= 12) strings.push(text);
    }
  }
  return strings;
}

function readArticleBodies(locale) {
  const file = path.join(repoRoot, "content/legacy", `articles-${locale}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function pagePlain(html) {
  const prose = html.match(/<div\b[^>]*class="[^"]*\bprose\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  const source = prose ? prose[1] : html;
  return normText(source.replace(/<[^>]+>/g, " "));
}

/**
 * Body hash, notice, canonical, and the 152 shared targets.
 * Debt rows are not an input. Missing source provenance fails closed.
 */
export function checkKhSourceProtection(pages, index, options = {}) {
  const failures = [];
  const byRoute = new Map(pages.filter((page) => page.route?.startsWith("/zh-hans/")).map((page) => [page.route, page]));
  const articles = [];
  for (const item of index) {
    const found = hansArticleSource(index, item.slug);
    if (!found || found.hasZhHans) continue;
    if (!found.meta) {
      failures.push(`old-value provenance unavailable ${item.slug}`);
      continue;
    }
    articles.push({ slug: item.slug, found });
  }
  if (articles.length !== 38) failures.push(`fallback article count ${articles.length} != 38`);
  const pins = options.pins || (fs.existsSync(khProvenancePath) ? JSON.parse(fs.readFileSync(khProvenancePath, "utf8")) : null);
  if (!pins?.bodies) failures.push("body hash pin unavailable");
  const holds = pins?.titleHolds || [];
  if (holds.length !== KH_TITLE_HOLDS.length || KH_TITLE_HOLDS.some((slug) => !holds.includes(slug))) failures.push("title holds changed");
  const bodiesByLocale = new Map();
  const readBodies = options.readBodies || ((locale) => {
    if (!bodiesByLocale.has(locale)) bodiesByLocale.set(locale, readArticleBodies(locale));
    return bodiesByLocale.get(locale);
  });
  let shared = 0;
  for (const article of articles) {
    const route = `/zh-hans/knowledge-hub/${article.slug}`;
    const page = byRoute.get(route);
    const source = article.found.source;
    const stored = readBodies(source);
    const blocks = stored ? stored[article.slug] : null;
    const pin = pins?.bodies?.[article.slug];
    if (!stored || !Array.isArray(blocks)) failures.push(`body provenance unavailable ${article.slug}`);
    else if (!pin?.bodySha256) failures.push(`body hash pin unavailable ${article.slug}`);
    else if (pin.source !== source || pin.bodySha256 !== khBodySha256(blocks)) failures.push(`body hash ${article.slug}`);
    if (!page) {
      failures.push(`fallback page missing ${route}`);
      continue;
    }
    if (!pageNotice(page)) failures.push(`missing notice ${route}`);
    const meta = extractPublicMeta(page.html);
    const canonical = `${CANONICAL_ORIGIN}/${source}/knowledge-hub/${article.slug}`;
    if (meta.canonical !== canonical) failures.push(`canonical ${route} ${meta.canonical || "missing"} != ${canonical}`);
    if (Array.isArray(blocks)) {
      const plain = pagePlain(page.html);
      for (const text of visibleBodyStrings(blocks)) {
        if (!plain.includes(text)) {
          failures.push(`body text missing ${article.slug}`);
          break;
        }
      }
    }
    for (const field of KH_SHARED_FIELDS) {
      shared += 1;
      const value = expectedEmittedValue(article.found.meta, field);
      if (typeof value !== "string" || !value) {
        failures.push(`old-value provenance unavailable ${route} ${field}`);
        continue;
      }
      const hit = options.overrides?.applyAuthorized ? (options.overrides.entries || []).find((entry) => entry.route === route && entry.field === field) : null;
      if (hit && titleHoldField(article.slug, field)) {
        failures.push(`title hold ${article.slug} ${field}`);
        if ((meta[field] || "") !== value) failures.push(`shared target ${route} ${field}`);
        continue;
      }
      if (hit) {
        const pinFailures = overridePinFailures(hit, page, value);
        if (pinFailures.length) {
          failures.push(...pinFailures);
          continue;
        }
        if ((meta[field] || "") !== hit.literal) failures.push(`shared target ${route} ${field}`);
        continue;
      }
      if ((meta[field] || "") !== value) failures.push(`shared target ${route} ${field}`);
    }
  }
  if (shared !== 152) failures.push(`shared target count ${shared} != 152`);
  return failures;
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
  const overrideByKey = new Map();
  if (policy.applyAuthorized) {
    const selectors = new Set();
    const fields = new Set();
    for (const hit of policy.entries || []) {
      const selectorKey = `${hit.route}\t${hit.selector || ""}`;
      const fieldKey = `${hit.route}\t${hit.field || ""}`;
      if (selectors.has(selectorKey) || fields.has(fieldKey)) failures.push(`duplicate route/selector ${hit.route} ${hit.selector || hit.field}`);
      selectors.add(selectorKey);
      fields.add(fieldKey);
      const source = sourceProvenance(index, hit.route, hit.field);
      const pinFailures = overridePinFailures(hit, byRoute.get(hit.route), source.missing ? null : source.value);
      failures.push(...pinFailures);
      overrideByKey.set(fieldKey, { hit, pinFailures });
      if (!pinFailures.length) handled.add(fieldKey);
    }
  }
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
    const key = `${entry.route}\t${entry.field}`;
    const override = policy.applyAuthorized ? overrideByKey.get(key) : null;
    if (!override) {
      const expected = expectedEmittedValue(found.meta, entry.field);
      if (emitted !== expected) failures.push(`${entry.id} meta != source field`);
      if (sha256(emitted) !== entry.valueSha256) failures.push(`${entry.id} value hash drifted`);
    } else if (!override.pinFailures.length) {
      if (emitted !== override.hit.literal) failures.push(`${entry.id} literal candidate != emitted`);
      if (sha256(emitted) !== override.hit.newHash) failures.push(`${entry.id} newHash != emitted`);
    }
    if (meta.canonical !== entry.canonical) failures.push(`${entry.id} canonical ${meta.canonical || "missing"} != ${entry.canonical}`);
    const sourceRecord = sourceRecordId(slug, found.source, entry.field);
    if (entry.sourceRecord !== sourceRecord) failures.push(`${entry.id} source record ${entry.sourceRecord} != ${sourceRecord}`);
    const issue = dataIssueFor(slug, found.source);
    if (Boolean(entry.dataIssue) !== Boolean(issue)) failures.push(`${entry.id} data-issue annotation drifted`);
    if (issue && entry.verifiedEnglish !== false) failures.push(`${entry.id} presents /en as verified English`);
    handled.add(key);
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
