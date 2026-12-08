/**
 * CP1b exact-baseline checks. They read emitted HTML and the article index.
 * They do not change application copy, canonicals, or source records.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
import { KH_MANIFEST_SHA256, KH_PIN_COUNT, manifestBindingFailures } from "./kh-manifest-binding.mjs";

export { KH_MANIFEST_SHA256, KH_PIN_COUNT, manifestBindingFailures };

// fileURLToPath, not URL.pathname: the pathname is "/C:/…" on Windows, which path.join turns into "C:\C:\…".
const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");
export const baselinePath = path.join(fixturesDir, "known-baseline.json");
export const expectedRoutesPath = path.join(fixturesDir, "expected-routes.json");
export const metaOverridePath = path.join(fixturesDir, "kh-meta-overrides.json");
export const authorizedManifestPath = path.join(fixturesDir, "kh-authorized-manifest.json");
export const khProvenancePath = path.join(fixturesDir, "kh-fallback-provenance.json");
export const articleIndexPath = path.join(repoRoot, "content/legacy/article-index.json");

export const KH_NOTICE = "此文章没有简体中文版本";
export const CANONICAL_ORIGIN = "https://www.fimmick.com";
/** Fields an authorized override may name. Anything else is an unauthorized field. */
export const KH_OVERRIDE_FIELDS = ["title", "meta_desc", "og:title", "og:description", "twitter:title", "twitter:description"];
/** Shared copies checked even after a debt row is removed. 38 articles × these four fields = 152. */
export const KH_SHARED_FIELDS = ["og:title", "og:description", "twitter:title", "twitter:description"];
/**
 * Never-override title groups: slugs whose document title, og:title, and twitter:title
 * may not be pinned. It is an editorial no-write set, not an apply set, and it does not
 * add or remove selected candidates. It is empty: its one slug, the Reels article
 * (KHT-201/204/208), became three ordinary pins when the site owner decided on
 * 30 Nov 2026 to drop the count. The veto stays; a caller may pass options.titleHolds,
 * which is how the negative proofs keep it exercised.
 */
export const KH_TITLE_HOLDS = Object.freeze([]);
/**
 * Document titles with no Traditional-character debt row. They stay equal to the
 * article-index source until a complete authorized pin. A false or empty policy
 * does not loosen them. They are not title holds and they are not an apply set.
 */
export const KH_SOURCE_TITLE_SLUGS = ["instagram-ban", "instagram-likes-tips", "generate-instagram-lead"];
const BRAND_SUFFIX = " | FIMMICK";

// Fallbacks whose source was an "en" record with Chinese title and summary. Audit phase 7 relabelled
// those records zh-hant and gave them a zh-hant record with the same text, so the fallbacks now read
// that record and dataIssueFor() returns "" for them; the list only catches a regression to "en".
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
    failures.push("the Traditional-metadata allowlist was expanded or shrunk");
  }
  return failures;
}

export function loadBaseline(file = baselinePath) {
  const doc = JSON.parse(fs.readFileSync(file, "utf8"));
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  return { doc, entries, failures: baselineShapeFailures(entries) };
}

export function metaOverrideDocumentFailures(doc, options = {}) {
  const entries = Array.isArray(doc?.entries) ? doc.entries : [];
  const failures = [];
  if (typeof doc?.applyAuthorized !== "boolean") failures.push("kh metadata override applyAuthorized must be boolean");
  if (doc?.applyAuthorized === true) {
    if (doc.manifestSha256 !== KH_MANIFEST_SHA256) failures.push("kh metadata override manifest binding missing");
    if (entries.length !== KH_PIN_COUNT) failures.push(`kh metadata override count ${entries.length} != ${KH_PIN_COUNT}`);
    const selectors = new Set();
    const fields = new Set();
    for (const entry of entries) {
      const expectedCount = Number.isInteger(entry.expectedCount) ? entry.expectedCount : entry.count;
      const countAgrees = entry.count == null || entry.expectedCount == null || entry.count === entry.expectedCount;
      const hashes = typeof entry.before === "string" && typeof entry.literal === "string" && entry.oldHash === sha256(entry.before) && entry.newHash === sha256(entry.literal) && (entry.newValue == null || entry.newValue === entry.literal);
      const slug = String(entry.route || "").split("/").filter(Boolean).pop() || "";
      const pinned = entry.route && KH_OVERRIDE_FIELDS.includes(entry.field) && entry.selector && hashes && Number.isInteger(expectedCount) && expectedCount >= 1 && countAgrees && selectorForField(entry.field, entry.selector);
      const key = `${entry.route}\t${entry.selector || ""}`;
      const fieldKey = `${entry.route}\t${entry.field || ""}`;
      if (!pinned || entry.route === "*" || String(entry.route).includes("*") || selectors.has(key) || fields.has(fieldKey) || titleHoldField(slug, entry.field, options.titleHolds)) {
        failures.push(`kh metadata override ${entry.route || "?"} ${entry.field || "?"} is not a unique route/selector/expectedCount/before/oldHash/literal/newHash`);
      }
      selectors.add(key);
      fields.add(fieldKey);
    }
    const manifestFile = options.manifestPath || authorizedManifestPath;
    const manifestBytes = Object.prototype.hasOwnProperty.call(options, "manifestBytes")
      ? options.manifestBytes
      : fs.existsSync(manifestFile) ? fs.readFileSync(manifestFile) : null;
    failures.push(...manifestBindingFailures(doc, manifestBytes));
  }
  return { applyAuthorized: doc?.applyAuthorized === true, entries, failures };
}

export function loadMetaOverrides(file = metaOverridePath) {
  if (!fs.existsSync(file)) return { applyAuthorized: false, entries: [], failures: ["kh metadata override file is missing"] };
  return metaOverrideDocumentFailures(JSON.parse(fs.readFileSync(file, "utf8")));
}

function normText(text) {
  return decodeEntities(String(text || "")).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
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

function titleHoldField(slug, field, holds = KH_TITLE_HOLDS) {
  return (holds ?? KH_TITLE_HOLDS).includes(slug) && (field === "title" || String(field || "").endsWith("title"));
}

/**
 * The selector has to name the public field. Document title is the title element.
 * Description and social fields are that field's name or property meta, not a neighbour.
 */
const FIELD_SELECTORS = {
  title: ["head>title", "title"],
  meta_desc: ["meta[name=description]"],
  "og:title": ["meta[property=og:title]"],
  "og:description": ["meta[property=og:description]"],
  "twitter:title": ["meta[name=twitter:title]", "meta[property=twitter:title]"],
  "twitter:description": ["meta[name=twitter:description]", "meta[property=twitter:description]"],
};

function normalizeSelector(selector) {
  return String(selector || "").replace(/\s+/g, "").replace(/["']/g, "").toLowerCase();
}

function selectorForField(field, selector) {
  return (FIELD_SELECTORS[field] || []).includes(normalizeSelector(selector));
}

/** One authorized pin. Returns only the first target failure so a negative can name its reason. */
export function overridePinFailures(entry, page, sourceValue, options = {}) {
  const id = `${entry.route || "?"} ${entry.field || "?"}`;
  const slug = String(entry.route || "").split("/").filter(Boolean).pop() || "";
  if (!KH_OVERRIDE_FIELDS.includes(entry.field)) return [`unauthorized field ${id}`];
  if (titleHoldField(slug, entry.field, options.titleHolds)) return [`title hold ${slug} ${entry.field}`];
  if (!entry.selector) return [`missing selector ${id}`];
  if (sourceValue == null) return [`old-value provenance unavailable ${id}`];
  const before = entry.before;
  if (before !== sourceValue || entry.oldHash !== sha256(sourceValue) || entry.oldHash !== sha256(String(before ?? ""))) return [`wrong oldHash ${id}`];
  const expectedCount = Number.isInteger(entry.expectedCount) ? entry.expectedCount : entry.count;
  if (!Number.isInteger(expectedCount) || expectedCount < 1) return [`missing expected count ${id}`];
  if (entry.count != null && entry.expectedCount != null && entry.count !== entry.expectedCount) return [`count ${entry.expectedCount} != ${entry.count} ${id}`];
  if (!selectorForField(entry.field, entry.selector)) return [`selector field mismatch ${id}`];
  if (!page) return [`missing selector ${entry.route} ${entry.selector}`];
  const matches = selectorTexts(page.html, entry.selector);
  if (matches == null) return [`selector not enforceable ${entry.route} ${entry.selector}`];
  if (matches.length === 0) return [`missing selector ${entry.route} ${entry.selector}`];
  if (matches.length > expectedCount) return [`extra occurrence ${entry.route} ${entry.selector}`];
  if (matches.length !== expectedCount) return [`count ${expectedCount} != ${matches.length} ${id}`];
  if (typeof entry.literal !== "string" || entry.newHash !== sha256(entry.literal)) return [`literal candidate ${id}`];
  if (entry.newValue != null && entry.newValue !== entry.literal) return [`literal candidate != newValue ${id}`];
  const named = extractPublicMeta(page.html)[entry.field] ?? "";
  if (named !== entry.literal) return [`literal candidate != named field ${id}`];
  if (sha256(named) !== entry.newHash) return [`newHash != named field ${id}`];
  if (matches.some((text) => text !== entry.literal)) return [`literal candidate != selector text ${id}`];
  return [];
}

export function khBodySha256(blocks) {
  return sha256(JSON.stringify(blocks));
}

function readArticleBodies(locale) {
  const file = path.join(repoRoot, "content/legacy", `articles-${locale}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function escapeHtmlText(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

let cachedMoves = null;
function localeMoves() {
  if (cachedMoves) return cachedMoves;
  const text = fs.readFileSync(path.join(repoRoot, "lib/redirects.ts"), "utf8");
  const start = text.indexOf("export const localeMoves");
  const end = text.indexOf("];", start);
  const body = text.slice(start, end);
  const moves = [];
  const re = /from:\s*"([^"]+)",\s*to:\s*"([^"]+)"/g;
  let match;
  while ((match = re.exec(body))) {
    const window = body.slice(match.index, body.indexOf("}", match.index));
    moves.push({ from: match[1], to: match[2], subpaths: /subpaths:\s*true/.test(window) });
  }
  cachedMoves = moves;
  return moves;
}

function resolveMove(value) {
  const clean = value.replace(/\/+$/, "") || "/";
  const moves = localeMoves();
  const exact = moves.find((item) => item.from === clean);
  if (exact) return exact.to;
  const nested = moves.find((item) => item.subpaths && clean.startsWith(`${item.from}/`));
  return nested ? nested.to : clean;
}

/** Same single-hop rewrite as lib/redirects.ts resolveLegacyHref. */
function resolveLegacyHref(raw, locale) {
  let value = String(raw || "").trim();
  const origin = value.match(/^https?:\/\/(www\.)?fimmick\.com(\/.*)?$/i);
  if (origin) value = origin[2] || "/";
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (!value.startsWith("/")) return value;
  const [pathOnly, hash = ""] = value.split("#");
  const localeMatch = pathOnly.match(/^\/(en|zh-hant|zh-hans|zh-hk|zh-cn)(?=\/|$)(.*)$/);
  let target = locale;
  let rest = pathOnly;
  if (localeMatch) {
    const seg = localeMatch[1];
    target = seg === "zh-hk" ? "zh-hant" : seg === "zh-cn" ? "zh-hans" : seg;
    rest = localeMatch[2] || "/";
  }
  const moved = resolveMove(rest);
  const suffix = moved === "/" ? "" : moved;
  return `/${target}${suffix}${hash ? `#${hash}` : ""}`;
}

function renderRich(text, locale) {
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let out = "";
  let match;
  while ((match = pattern.exec(String(text || "")))) {
    if (match.index > last) out += escapeHtmlText(text.slice(last, match.index));
    if (match[1]) out += `<strong>${escapeHtmlText(match[1])}</strong>`;
    else {
      const target = resolveLegacyHref(match[3], locale);
      const href = escapeHtmlText(target).replace(/"/g, "&quot;");
      const label = escapeHtmlText(match[2]);
      out += /^https?:/i.test(target)
        ? `<a href="${href}" rel="noopener noreferrer" target="_blank">${label}</a>`
        : `<a href="${href}">${label}</a>`;
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) out += escapeHtmlText(text.slice(last));
  return out;
}

function looseKey(value) {
  return String(value || "").toLowerCase().replace(/&amp;|&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function relatedSlug(index, text, self) {
  const keys = [];
  for (const article of index || []) {
    keys.push([looseKey(article.slug), article.slug]);
    for (const meta of Object.values(article.locales || {})) {
      if (meta?.title) keys.push([looseKey(meta.title), article.slug]);
    }
  }
  const key = looseKey(text);
  if (key.length < 4) return null;
  const hit = keys.find(([item]) => item === key) ?? keys.find(([item]) => key.length > 12 && item.includes(key)) ?? keys.find(([item]) => item.length > 12 && key.includes(item));
  return hit && hit[1] !== self ? hit[1] : null;
}

const HTML_LANG = { en: "en", "zh-hant": "zh-Hant-HK", "zh-hans": "zh-Hans" };
const LANGUAGE_NAME = {
  en: { en: "English", "zh-hant": "Traditional Chinese", "zh-hans": "Simplified Chinese" },
  "zh-hant": { en: "英文", "zh-hant": "繁體中文", "zh-hans": "簡體中文" },
  "zh-hans": { en: "英文", "zh-hant": "繁体中文", "zh-hans": "简体中文" },
};

/**
 * The article body ArticleView emits inside div.prose, and nothing around it.
 * Headings, paragraphs, lists, and related-reading cards keep source order.
 */
export function renderArticleBodyHtml(blocks, options = {}) {
  const locale = options.locale || "zh-hans";
  const source = options.source || locale;
  const index = options.index || [];
  let body = Array.isArray(blocks) ? blocks.slice() : [];
  const heading = (block, text) => block?.t === "h" && String(block.x || "").trim() === text;
  if (body.length >= 4 && heading(body[body.length - 4], "About FIMMICK") && heading(body[body.length - 2], "Get Started")) body = body.slice(0, -4);
  let html = "";
  for (let i = 0; i < body.length; i += 1) {
    const block = body[i];
    const next = body[i + 1];
    if (block?.t === "p" && /^explore further\s*[:：]?\s*$/i.test(String(block.x || "").trim()) && next && next.t !== "ul") {
      const target = relatedSlug(index, next.x, options.slug || "");
      if (target) {
        const entry = index.find((item) => item.slug === target);
        const titleLocale = entry?.locales?.[source] ? source : entry?.locales?.en ? "en" : Object.keys(entry?.locales || {})[0];
        const title = entry?.locales?.[titleLocale]?.title || "";
        const label = source === "en" ? "Related reading" : source === "zh-hans" ? "延伸阅读" : "延伸閱讀";
        const note = titleLocale && titleLocale !== source ? ` · ${LANGUAGE_NAME[source]?.[titleLocale] || ""}` : "";
        const href = `/${locale}/knowledge-hub/${target}`;
        html += `<p class="article-rel"><span>${escapeHtmlText(label)}${escapeHtmlText(note)}</span><a href="${href}" lang="${HTML_LANG[titleLocale] || "en"}">${escapeHtmlText(title)} <span aria-hidden="true">→</span></a></p>`;
      }
      i += 1;
      const after = body[i + 1];
      if (after?.t === "p" && /^[?？]$/.test(String(after.x || "").trim())) i += 1;
      continue;
    }
    if (block?.t === "h") html += `<h2>${escapeHtmlText(block.x)}</h2>`;
    else if (block?.t === "ul") html += `<ul>${(block.items || []).map((item) => `<li>${renderRich(item, locale)}</li>`).join("")}</ul>`;
    else if (block?.t === "p") html += `<p>${renderRich(block.x, locale)}</p>`;
  }
  return html;
}

/**
 * Inner HTML of the one article prose node. Missing or ambiguous prose fails closed.
 * React's empty text separator (exactly `<!-- -->`) is dropped: it carries no content, and where React
 * writes one depends on where the page's server data happens to split, which moves whenever anything
 * else on the page (the header, say) changes size. Every other byte of the prose is still compared.
 */
export function extractProseHtml(html) {
  const prose = extractRawProseHtml(html);
  return prose == null ? null : prose.split("<!-- -->").join("");
}

function extractRawProseHtml(html) {
  const re = /<div\b[^>]*\bclass="([^"]*)"[^>]*>/gi;
  const hits = [];
  let match;
  while ((match = re.exec(String(html || "")))) {
    if (!match[1].split(/\s+/).includes("prose")) continue;
    const start = re.lastIndex;
    const end = String(html).indexOf("</div>", start);
    if (end < 0) return null;
    hits.push(String(html).slice(start, end));
  }
  return hits.length === 1 ? hits[0] : null;
}

/**
 * Body hash, rendered prose hash, notice, canonical, and the 152 shared targets.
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
  const titleHolds = options.titleHolds ?? KH_TITLE_HOLDS;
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
      if (!pin?.renderedBodySha256) failures.push(`rendered body pin unavailable ${article.slug}`);
      else if (pin.renderedBodySha256 !== sha256(renderArticleBodyHtml(blocks, { slug: article.slug, source, locale: "zh-hans", index }))) {
        failures.push(`rendered body pin ${article.slug}`);
      } else {
        const prose = extractProseHtml(page.html);
        if (prose == null) failures.push(`rendered body unavailable ${article.slug}`);
        else if (sha256(prose) !== pin.renderedBodySha256) failures.push(`rendered body ${article.slug}`);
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
      if (hit && titleHoldField(article.slug, field, titleHolds)) {
        failures.push(`title hold ${article.slug} ${field}`);
        if ((meta[field] || "") !== value) failures.push(`shared target ${route} ${field}`);
        continue;
      }
      if (hit) {
        const pinFailures = overridePinFailures(hit, page, value, { titleHolds });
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
  failures.push(...heldDocumentTitleFailures(pages, index, { requirePage: true, titleHolds }));
  failures.push(...sourceDocumentTitleFailures(pages, index, options.overrides || null, { requirePage: true, titleHolds }));
  return failures;
}

function authorizedTitleHit(policy, route, field) {
  if (!policy || policy.applyAuthorized !== true) return null;
  return (policy.entries || []).find((entry) => entry.route === route && entry.field === field) || null;
}

/**
 * Document titles of the never-override holds (KH_TITLE_HOLDS, or options.titleHolds).
 * og:title and twitter:title of the same slug stay in KH_SHARED_FIELDS and are refused
 * by titleHoldField. A pin does not waive the source title. The full fallback gate
 * requires the page.
 */
export function heldDocumentTitleFailures(pages, index, options = {}) {
  const failures = [];
  const byRoute = new Map(pages.map((page) => [page.route, page]));
  for (const slug of options.titleHolds ?? KH_TITLE_HOLDS) {
    const route = `/zh-hans/knowledge-hub/${slug}`;
    const page = byRoute.get(route);
    if (!page) {
      if (options.requirePage) failures.push(`title hold ${slug} page missing`);
      continue;
    }
    const found = hansArticleSource(index, slug);
    if (!found?.meta) {
      failures.push(`old-value provenance unavailable ${slug} title`);
      continue;
    }
    const expected = expectedEmittedValue(found.meta, "title");
    if ((extractPublicMeta(page.html).title || "") !== expected) failures.push(`title hold ${slug} title`);
  }
  return failures;
}

/**
 * Document titles that have no debt row. Source equality holds until a complete
 * pin. False, empty, and absent policies ignore entries. Not a never-override list.
 */
export function sourceDocumentTitleFailures(pages, index, policy = null, options = {}) {
  const failures = [];
  const byRoute = new Map(pages.map((page) => [page.route, page]));
  for (const slug of KH_SOURCE_TITLE_SLUGS) {
    const route = `/zh-hans/knowledge-hub/${slug}`;
    const page = byRoute.get(route);
    if (!page) {
      if (options.requirePage) failures.push(`source title missing ${slug}`);
      continue;
    }
    const found = hansArticleSource(index, slug);
    if (!found?.meta) {
      failures.push(`old-value provenance unavailable ${slug} title`);
      continue;
    }
    const expected = expectedEmittedValue(found.meta, "title");
    const emitted = extractPublicMeta(page.html).title || "";
    const hit = authorizedTitleHit(policy, route, "title");
    if (hit) {
      const pinFailures = overridePinFailures(hit, page, expected, { titleHolds: options.titleHolds });
      if (pinFailures.length) {
        failures.push(...pinFailures);
        if (emitted !== expected) failures.push(`source title ${route} title`);
      } else if (emitted !== hit.literal) failures.push(`source title ${route} title`);
      continue;
    }
    if (emitted !== expected) failures.push(`source title ${route} title`);
  }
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

/** options.titleHolds replaces KH_TITLE_HOLDS for the title veto (negative proofs only). */
export function checkPinnedMeta(pages, entries, index, overrides = null, options = {}) {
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
      const pinFailures = overridePinFailures(hit, byRoute.get(hit.route), source.missing ? null : source.value, { titleHolds: options.titleHolds });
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
  failures.push(...heldDocumentTitleFailures(pages, index, { titleHolds: options.titleHolds }));
  failures.push(...sourceDocumentTitleFailures(pages, index, policy, { titleHolds: options.titleHolds }));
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
