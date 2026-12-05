/**
 * CP1 build-output checks. These read emitted HTML. They do not render pages
 * and they do not change application copy, CSS, or configuration.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as OpenCC from "opencc-js";
import { switchHref } from "./locale-html-artifacts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "..", "..");
export const notesAllowlistPath = path.join(here, "fixtures/public-notes-allowlist.json");
export const metadataAllowlistPath = path.join(here, "fixtures/zh-hans-metadata-allowlist.json");

export const NOTE_OCCURRENCES = 14;
// wave_a: the remaining 8 pages now emit fully Simplified metadata.
export const HANS_META_PAGES = 0;
export const HANS_META_FIELDS = 0;

const LOCALES = ["en", "zh-hant", "zh-hans"];
const HTML_LANG = { en: "en", "zh-hant": "zh-Hant-HK", "zh-hans": "zh-Hans" };
const LINK_LANG = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
const LINK_TEXT = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };

/** h1 of app/global-not-found.tsx and the English branch of LocaleNotFound. */
export const GLOBAL_404_H1 = "We couldn’t find that page";

/** Same paths as tests/e2e/craft.spec.ts "1.1 locale 404", plus the prefix-less /x probe. */
export const LOCALE_404_CASES = [
  { path: "/zh-hant/platform/nope", lang: "zh-Hant-HK", heading: "找不到此頁面" },
  { path: "/zh-hant/knowledge-hub/nope", lang: "zh-Hant-HK", heading: "找不到此頁面" },
  { path: "/zh-hans/nope", lang: "zh-Hans", heading: "找不到此页面" },
  { path: "/en/nope", lang: "en", heading: GLOBAL_404_H1 },
  { path: "/en/services/not-a-service", lang: "en", heading: GLOBAL_404_H1 },
  // Prefix-less URLs render app/global-not-found.tsx. The h1 is the English sentence.
  // 找不到此頁面 is the lead, not the h1. /x is the same global page.
  { path: "/totally-unknown", lang: "en", heading: GLOBAL_404_H1 },
  { path: "/x", lang: "en", heading: GLOBAL_404_H1 },
];

const EXEMPT_HTML = /(^|[\\/])(_not-found|_global-error|404|500)\.html$/;
const SKIP_TAGS = new Set(["script", "style", "noscript", "svg"]);
const AMBIGUOUS = new Set("台群准秘伙床里吃岩佣才面干后发余松致云冲谷注周游志制系于御采丑卷");
const convertHans = OpenCC.Converter({ from: "hk", to: "cn" });

/**
 * Markers for a public internal note that is not already one of the allowlisted
 * allowlisted strings. 待确认問題 / 待確認問題 is ordinary prose ("questions
 * still to be confirmed"), so it is not treated as a note.
 * DRAFT is case-sensitive so ordinary English "draft" stays prose.
 * A standalone t-id (`t721`) counts as well as `t721u` / `t713s3446`.
 * Internal-instruction phrases are detected, not deleted.
 */
const MARKER_I = /(?:\bt\d{3,4}(?:[us]\d*)?\b|via Fiona|\bTODO\b|\bFIXME\b|\bTBD\b|Unwired|Pending confirmation)/gi;
const MARKER_S = /待確認(?!問題)|待确认(?!问题)|〔|\bDRAFT\b|legal check|未取得肖像授權不得使用真人照片|\bSophie\b|EN labels to match|未经批准|未經批准|\bOpenCC\b/g;

/**
 * What the marker scan covers. It is not a browser DOM and it is not unlimited.
 * Text split across elements, and text in the skipped trees, is not a hit.
 */
export const DOM_SCAN_LIMITS = [
  "text nodes in header, nav, the mobile menu, footer, main, and other visible body elements",
  "id attributes outside script, style, noscript, and svg",
  "a locale page with no <main> element fails on its own",
  "not script, style, noscript, or svg text",
  "not attributes other than id",
  "not a marker split across elements",
];

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const body = arg.slice(2);
    const eq = body.indexOf("=");
    if (eq >= 0) out[body.slice(0, eq)] = body.slice(eq + 1);
    else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      i += 1;
      out[body] = argv[i];
    } else out[body] = true;
  }
  return out;
}

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (all, body) => {
    if (body[0] !== "#") return NAMED_ENTITIES[body] ?? all;
    const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
    return Number.isFinite(code) ? String.fromCodePoint(code) : all;
  });
}

export function listPageHtml(appDir) {
  const files = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html") && !EXEMPT_HTML.test(full)) files.push(full);
    }
  };
  walk(appDir);
  return files;
}

export function normalizePath(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function routeFromHtml(appDir, file) {
  let rel = path.relative(appDir, file).replace(/\\/g, "/");
  if (rel.endsWith("/index.html")) rel = rel.slice(0, -"/index.html".length);
  else rel = rel.slice(0, -".html".length);
  if (rel === "index") return "/";
  return normalizePath(`/${rel}`);
}

export function localeOf(route) {
  const match = route.match(/^\/(en|zh-hant|zh-hans)(?=\/|$)/);
  return match ? match[1] : null;
}

export function sameRouteTargets(route) {
  const locale = localeOf(route);
  const rest = locale ? route.slice(locale.length + 1) : "";
  return LOCALES.map((code) => ({
    code,
    // Same route, except EN on a Chinese-only Knowledge Hub article, which goes to the English hub
    // (its /en URL only redirects back to zh-hant; decided 5 Dec 2026).
    href: switchHref(code, rest || "/"),
    lang: LINK_LANG[code],
    text: LINK_TEXT[code],
  }));
}

function navBlocks(html, className) {
  const re = new RegExp(`<nav\\s+class="${className}"(?![\\w-])[^>]*>[\\s\\S]*?</nav>`, "g");
  return [...html.matchAll(re)].map((match) => match[0]);
}

function anchors(block) {
  return [...block.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((match) => {
    const attrs = match[1];
    const href = attrs.match(/\bhref="([^"]*)"/)?.[1] ?? "";
    return {
      href: normalizePath(href),
      lang: attrs.match(/\blang="([^"]*)"/)?.[1] ?? "",
      text: decodeEntities(match[2].replace(/<[^>]+>/g, "")).trim(),
    };
  });
}

/** Desktop nav.lang and mobile nav.mm-lang must each equal these EN / 繁 / 简 links. */
export function localeNavFailures(html, routeLabel, expected) {
  const failures = [];
  for (const className of ["lang", "mm-lang"]) {
    const blocks = navBlocks(html, className);
    if (blocks.length !== 1) {
      failures.push(`${routeLabel} ${className} count ${blocks.length} != 1`);
      continue;
    }
    const links = anchors(blocks[0]).filter((link) => link.text === "EN" || link.text === "繁" || link.text === "简");
    if (!links.length) {
      failures.push(`${routeLabel} ${className} locale nav is empty`);
      continue;
    }
    const got = links.map((link) => `${link.text}|${link.lang}|${link.href}`).join(" ");
    const want = expected.map((link) => `${link.text}|${link.lang}|${link.href}`).join(" ");
    if (got !== want) failures.push(`${routeLabel} ${className}: ${got || "missing"} != ${want}`);
  }
  return failures;
}

/** Desktop nav.lang and mobile nav.mm-lang, each with EN / 繁 / 简 same-route links (sameRouteTargets has the one exception). */
export function checkRouteLocaleNav(html, route) {
  const failures = [];
  const locale = localeOf(route);
  if (!locale) return failures;
  const lang = html.match(/<html\b[^>]*\blang="([^"]*)"/)?.[1] ?? "";
  if (lang !== HTML_LANG[locale]) failures.push(`${route} html lang ${lang || "missing"} != ${HTML_LANG[locale]}`);
  failures.push(...localeNavFailures(html, route, sameRouteTargets(route)));
  return failures;
}

/** Prefix-less 404 pages still need both locale navs, pointed at the three locale homes. */
export function prefixlessLocaleNavFailures(html, routeLabel) {
  const expected = LOCALES.map((code) => ({ text: LINK_TEXT[code], lang: LINK_LANG[code], href: `/${code}` }));
  return localeNavFailures(html, routeLabel, expected);
}

/**
 * Visible text inside <main>, excluding nested nav / script / style / noscript / svg.
 * This is the region the 169 public-note rows were counted in.
 */
export function mainText(html) {
  const parts = [];
  let i = 0;
  let skip = 0;
  let main = 0;
  let nav = 0;
  while (i < html.length) {
    if (html.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end < 0 ? html.length : end + 3;
      continue;
    }
    if (html[i] === "<") {
      const end = html.indexOf(">", i + 1);
      if (end < 0) break;
      const raw = html.slice(i + 1, end).trim();
      i = end + 1;
      const closing = raw.startsWith("/");
      const selfClosing = raw.endsWith("/");
      const name = (closing ? raw.slice(1) : raw).match(/^([a-zA-Z0-9:-]+)/)?.[1]?.toLowerCase();
      if (!name || selfClosing) continue;
      if (closing) {
        if (SKIP_TAGS.has(name) && skip) skip -= 1;
        else if (name === "main" && main) main -= 1;
        else if (name === "nav" && nav) nav -= 1;
      } else if (SKIP_TAGS.has(name)) skip += 1;
      else if (name === "main") main += 1;
      else if (name === "nav") nav += 1;
      continue;
    }
    const next = html.indexOf("<", i);
    const chunk = html.slice(i, next < 0 ? html.length : next);
    i = next < 0 ? html.length : next;
    if (skip || !main || nav) continue;
    if (chunk) parts.push(decodeEntities(chunk));
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

export function countExact(text, needles) {
  const sorted = [...new Set(needles)].filter(Boolean).sort((a, b) => b.length - a.length);
  const counts = new Map(sorted.map((needle) => [needle, 0]));
  let i = 0;
  while (i < text.length) {
    let hit = "";
    for (const needle of sorted) {
      if (text.startsWith(needle, i)) {
        hit = needle;
        break;
      }
    }
    if (hit) {
      counts.set(hit, counts.get(hit) + 1);
      i += hit.length;
    } else i += 1;
  }
  return counts;
}

export function stripExact(text, needles) {
  let out = text;
  for (const needle of [...new Set(needles)].filter(Boolean).sort((a, b) => b.length - a.length)) out = out.split(needle).join(" ");
  return out;
}

export function markerHits(text) {
  const hits = [];
  MARKER_I.lastIndex = 0;
  MARKER_S.lastIndex = 0;
  for (const match of text.matchAll(MARKER_I)) hits.push(match[0]);
  for (const match of text.matchAll(MARKER_S)) hits.push(match[0]);
  return hits;
}

const VOID_TAGS = new Set(["meta", "link", "img", "br", "hr", "input", "source", "wbr", "base", "col", "embed"]);

/**
 * Text nodes of the public page, including header, footer, and nav.
 * script, style, noscript, and svg are skipped. `ids` are id attributes
 * outside those skipped trees (standalone t-ids live there too).
 */
export function textSegments(html) {
  const segments = [];
  const ids = [];
  let i = 0;
  let skip = 0;
  const stack = [];
  const chrome = [];
  const location = () => {
    if (stack.includes("nav") || chrome.includes("nav")) return "nav";
    if (stack.includes("footer") || chrome.includes("footer")) return "footer";
    if (stack.includes("header") || chrome.includes("header")) return "header";
    if (stack.includes("main")) return "main";
    if (stack.includes("head")) return "head";
    return "body";
  };
  const chromeKind = (raw) => {
    if (/\b(?:class|id)="[^"]*\b(?:mobile-menu|mm-lang|mm-body|mm-top)\b/.test(raw)) return "nav";
    if (/\bclass="[^"]*\b(?:site-footer|v52-footer)\b/.test(raw)) return "footer";
    if (/\bclass="[^"]*\bsite-header\b/.test(raw)) return "header";
    return "";
  };
  while (i < html.length) {
    if (html.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end < 0 ? html.length : end + 3;
      continue;
    }
    if (html[i] === "<") {
      const end = html.indexOf(">", i + 1);
      if (end < 0) break;
      const raw = html.slice(i + 1, end).trim();
      i = end + 1;
      const closing = raw.startsWith("/");
      const name = (closing ? raw.slice(1) : raw).match(/^([a-zA-Z0-9:-]+)/)?.[1]?.toLowerCase();
      if (!name) continue;
      const selfClosing = !closing && (raw.endsWith("/") || VOID_TAGS.has(name));
      if (!closing && !skip) {
        const id = raw.match(/\bid="([^"]*)"/i)?.[1];
        if (id) ids.push(decodeEntities(id));
      }
      if (selfClosing) continue;
      if (closing) {
        if (SKIP_TAGS.has(name) && skip) skip -= 1;
        else if (!skip) {
          const at = stack.lastIndexOf(name);
          if (at >= 0) {
            stack.splice(at, 1);
            chrome.splice(at, 1);
          }
        }
      } else if (SKIP_TAGS.has(name)) skip += 1;
      else if (!skip) {
        stack.push(name);
        chrome.push(chromeKind(raw));
      }
      continue;
    }
    const next = html.indexOf("<", i);
    const chunk = html.slice(i, next < 0 ? html.length : next);
    i = next < 0 ? html.length : next;
    if (skip) continue;
    const text = decodeEntities(chunk).replace(/\s+/g, " ").trim();
    if (text) segments.push({ location: location(), text });
  }
  return { segments, ids };
}

export function loadNotesAllowlist(file = notesAllowlistPath) {
  const doc = readJson(file);
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  const failures = [];
  if (doc.provenance?.occurrences !== NOTE_OCCURRENCES) failures.push(`notes allowlist provenance occurrences != ${NOTE_OCCURRENCES}`);
  const total = entries.reduce((sum, entry) => sum + Number(entry.count || 0), 0);
  if (total !== NOTE_OCCURRENCES) failures.push(`notes allowlist sums to ${total} != ${NOTE_OCCURRENCES}`);
  for (const entry of entries) {
    if (!entry.route || !entry.text || !Number.isInteger(entry.count) || entry.count < 1) failures.push(`notes allowlist entry is not an exact route/text/count: ${entry.route || "?"}`);
    if (entry.route === "*" || entry.text === "*" || entry.route.includes("*")) failures.push(`notes allowlist has a blanket entry: ${entry.route}`);
  }
  return { doc, entries, failures };
}

export function mainPresenceFailures(pages) {
  const failures = [];
  for (const page of pages) {
    if (!localeOf(page.route)) continue;
    if (!/<main\b/i.test(page.html)) failures.push(`${page.route} has no <main>`);
  }
  return failures;
}

export function checkPublicNotes(pages, entries) {
  const byRoute = new Map();
  for (const entry of entries) {
    if (!byRoute.has(entry.route)) byRoute.set(entry.route, []);
    byRoute.get(entry.route).push(entry);
  }
  const inventory = [];
  const markers = [];
  const seen = new Set();
  for (const page of pages) {
    if (!localeOf(page.route)) continue;
    const text = page.mainText ?? mainText(page.html);
    const routeEntries = byRoute.get(page.route) || [];
    seen.add(page.route);
    const counts = countExact(text, routeEntries.map((entry) => entry.text));
    for (const entry of routeEntries) {
      const got = counts.get(entry.text) || 0;
      if (got !== entry.count) inventory.push(`${page.route} ×${got} != allowlisted ×${entry.count}: ${entry.text.slice(0, 80)}`);
    }
    const needles = routeEntries.map((entry) => entry.text);
    const { segments, ids } = textSegments(page.html);
    const grouped = new Map();
    const consider = (location, raw) => {
      const scanned = location === "main" ? stripExact(raw, needles) : raw;
      const value = scanned.replace(/\s+/g, " ").trim();
      if (!value) return;
      for (const marker of markerHits(scanned)) {
        const key = `${location}\t${marker}\t${value}`;
        const row = grouped.get(key) || { route: page.route, location, marker, value, file: page.file, count: 0, httpClass: "2xx" };
        row.count += 1;
        grouped.set(key, row);
      }
    };
    for (const segment of segments) consider(segment.location, segment.text);
    for (const id of ids) consider("id", id);
    markers.push(...grouped.values());
  }
  for (const route of byRoute.keys()) {
    if (!seen.has(route)) inventory.push(`${route} was not in the emitted HTML, so its allowlisted notes could not be checked`);
  }
  return { inventory, markers };
}

export function tradChars(text) {
  const found = [];
  const seen = new Set();
  for (const ch of text) {
    if (!/[\u4e00-\u9fff]/.test(ch) || AMBIGUOUS.has(ch) || seen.has(ch)) continue;
    if (convertHans(ch) !== ch) {
      seen.add(ch);
      found.push(ch);
    }
  }
  return found;
}

export function extractTitle(html) {
  const match = html.match(/<title>([\s\S]*?)<\/title>/i);
  return match ? decodeEntities(match[1]).replace(/\s+/g, " ").trim() : "";
}

export function extractMetaContent(html, key) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const want = key.toLowerCase();
  for (const tag of tags) {
    const attr = tag.match(/\b(?:name|property)="([^"]*)"/i)?.[1]?.toLowerCase() || "";
    if (attr !== want) continue;
    const content = tag.match(/\bcontent="([^"]*)"/);
    return content ? decodeEntities(content[1]).replace(/\s+/g, " ").trim() : "";
  }
  return "";
}

export function extractDescription(html) {
  return extractMetaContent(html, "description");
}

export function extractCanonical(html) {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if (!/\brel="canonical"/.test(tag)) continue;
    return tag.match(/\bhref="([^"]*)"/)?.[1] || "";
  }
  return "";
}

/** title, meta description, and the og/twitter fields. Each is separate. */
export function extractPublicMeta(html) {
  return {
    title: extractTitle(html),
    meta_desc: extractDescription(html),
    "og:title": extractMetaContent(html, "og:title"),
    "og:description": extractMetaContent(html, "og:description"),
    "twitter:title": extractMetaContent(html, "twitter:title"),
    "twitter:description": extractMetaContent(html, "twitter:description"),
    canonical: extractCanonical(html),
  };
}

export function loadMetadataAllowlist(file = metadataAllowlistPath) {
  const doc = readJson(file);
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  const paths = [...new Set(entries.map((entry) => entry.path))];
  const failures = [];
  if (doc.provenance?.pages !== HANS_META_PAGES) failures.push(`metadata allowlist provenance pages != ${HANS_META_PAGES}`);
  if (doc.provenance?.fields !== HANS_META_FIELDS) failures.push(`metadata allowlist provenance fields != ${HANS_META_FIELDS}`);
  if (entries.length !== HANS_META_FIELDS) failures.push(`metadata allowlist has ${entries.length} fields != ${HANS_META_FIELDS}`);
  if (paths.length !== HANS_META_PAGES) failures.push(`metadata allowlist has ${paths.length} pages != ${HANS_META_PAGES}`);
  for (const entry of entries) {
    if (!entry.path || !entry.field || typeof entry.value !== "string") failures.push("metadata allowlist entry is not an exact path/field/value");
    if (entry.path === "*" || entry.path.includes("*")) failures.push(`metadata allowlist has a blanket path: ${entry.path}`);
  }
  return { doc, entries, failures };
}

export function checkHansMetadata(pages, entries, options = {}) {
  const failures = [];
  const allowed = new Map(entries.map((entry) => [`${entry.path}\t${entry.field}`, entry]));
  const skipKeys = options.skipKeys instanceof Set ? options.skipKeys : new Set(options.skipKeys || []);
  const handled = new Set();
  for (const page of pages) {
    if (!page.route.startsWith("/zh-hans")) continue;
    const fields = { title: extractTitle(page.html), meta_desc: extractDescription(page.html) };
    for (const field of ["title", "meta_desc"]) {
      const value = fields[field];
      const key = `${page.route}\t${field}`;
      const entry = allowed.get(key);
      const trad = tradChars(value);
      if (entry) {
        handled.add(key);
        if (entry.value !== value) failures.push(`allowlisted zh-hans metadata changed ${page.route} ${field}`);
        else if (!trad.length) failures.push(`allowlisted Traditional metadata is no longer present at ${page.route} ${field}; shrink the Traditional-metadata allowlist in the same change`);
      } else if (trad.length && !skipKeys.has(key)) failures.push(`new zh-hans Traditional metadata ${page.route} ${field}: ${trad.join("")}`);
    }
  }
  for (const entry of entries) {
    if (!handled.has(`${entry.path}\t${entry.field}`)) failures.push(`allowlisted page was not emitted: ${entry.path} ${entry.field}`);
  }
  return failures;
}

export function loadPages(appDir) {
  return listPageHtml(appDir).map((file) => {
    const html = fs.readFileSync(file, "utf8");
    const route = routeFromHtml(appDir, file);
    return { file, route, html };
  });
}

const REVIEW_X_ROBOTS = "noindex, nofollow";

/** Header values whose key is exactly X-Robots-Tag. A substring in the file does not count. */
export function xRobotsHeaderValues(manifestText) {
  let json;
  try {
    json = JSON.parse(manifestText);
  } catch {
    return { error: "routes-manifest.json is not JSON", values: [] };
  }
  const values = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (typeof node.key === "string" && node.key.toLowerCase() === "x-robots-tag") values.push(String(node.value ?? ""));
    for (const value of Object.values(node)) if (value && typeof value === "object") visit(value);
  };
  visit(json);
  return { values };
}

export function checkReviewIndexability(root = repoRoot) {
  const failures = [];
  const app = path.join(root, ".next", "server", "app");
  const robotsFile = path.join(app, "robots.txt.body");
  const manifestFile = path.join(root, ".next", "routes-manifest.json");
  if (!fs.existsSync(app)) return { failures: ["No review build in .next/server/app."], pages: 0, robotsDisallow: false };
  const robots = fs.existsSync(robotsFile) ? fs.readFileSync(robotsFile, "utf8") : "";
  if (!/^User-Agent: \*\nDisallow: \/$/m.test(robots)) failures.push("review robots.txt does not disallow all crawling");
  if (/^Allow: \/$/m.test(robots)) failures.push("review robots.txt allows crawling; this is the production indexability assertion, not the review one");
  const manifest = fs.existsSync(manifestFile) ? fs.readFileSync(manifestFile, "utf8") : "";
  const headers = manifest ? xRobotsHeaderValues(manifest) : { error: "review build has no routes-manifest.json", values: [] };
  if (headers.error) failures.push(headers.error);
  if (!headers.values.length) failures.push(`review build has no X-Robots-Tag header equal to ${REVIEW_X_ROBOTS}`);
  for (const value of headers.values) {
    if (value !== REVIEW_X_ROBOTS) failures.push(`review X-Robots-Tag ${JSON.stringify(value)} != ${JSON.stringify(REVIEW_X_ROBOTS)}`);
  }
  let pages = 0;
  for (const file of listPageHtml(app)) {
    pages += 1;
    const html = fs.readFileSync(file, "utf8");
    const meta = html.match(/<meta\b[^>]*name="robots"[^>]*>/i)?.[0] || "";
    if (!/noindex/i.test(meta)) failures.push(`review page is indexable: ${path.relative(app, file)}`);
  }
  if (!pages) failures.push("review build covered 0 pages");
  return { failures, pages, robotsDisallow: /^Disallow: \/$/m.test(robots) };
}

function h1Text(html) {
  const match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  return match ? decodeEntities(match[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim() : "";
}

/** Drop inert regions before a 404 probe. A header that exists only inside one of these is absent. */
export function visible404Html(html) {
  return String(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, "");
}

export function assess404({ status, html, xRobots, expected }) {
  const failures = [];
  html = visible404Html(html);
  if (status !== 404) failures.push(`status ${status} != 404`);
  const lang = html.match(/<html\b[^>]*\blang="([^"]*)"/)?.[1] ?? "";
  if (lang !== expected.lang) failures.push(`lang ${lang || "missing"} != ${expected.lang}`);
  const heading = h1Text(html);
  const prefixed = Boolean(localeOf(expected.path || ""));
  if (!heading) failures.push("heading missing");
  else if (expected.heading && heading !== expected.heading) failures.push(`heading ${JSON.stringify(heading)} != ${JSON.stringify(expected.heading)}`);
  if (!html.includes('class="site-header"')) failures.push("raw HTML has no site-header");
  const navFailures = prefixed
    ? localeNavFailures(html, expected.path, sameRouteTargets(expected.path))
    : prefixlessLocaleNavFailures(html, expected.path || "/");
  failures.push(...navFailures);
  const meta = html.match(/<meta\b[^>]*name="robots"[^>]*>/i)?.[0] || "";
  if (!/noindex/i.test(meta) && !/noindex/i.test(xRobots || "")) failures.push("raw response has no noindex");
  return {
    failures,
    headingPresent: Boolean(heading) && (expected.heading ? html.includes(expected.heading) : true),
  };
}

export function characteristicPathsIn(specSource) {
  const block = specSource.match(/test\.describe\("1\.1 locale 404"[\s\S]*?\n\}\);/);
  if (!block) return [];
  return [...block[0].matchAll(/"(\/[^"]+)"/g)].map((match) => match[1]).filter((item) => item.startsWith("/"));
}

export function navSnippet(html, className) {
  return navBlocks(html, className)[0] || "";
}
