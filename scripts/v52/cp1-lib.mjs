/**
 * CP1 build-output checks. These read emitted HTML. They do not render pages
 * and they do not change application copy, CSS, or configuration.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as OpenCC from "opencc-js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "..", "..");
export const notesAllowlistPath = path.join(here, "fixtures/public-notes-allowlist.json");
export const metadataAllowlistPath = path.join(here, "fixtures/zh-hans-metadata-allowlist.json");

export const NOTE_OCCURRENCES = 179;
export const HANS_META_PAGES = 20;
export const HANS_META_FIELDS = 39;

const LOCALES = ["en", "zh-hant", "zh-hans"];
const HTML_LANG = { en: "en", "zh-hant": "zh-Hant-HK", "zh-hans": "zh-Hans" };
const LINK_LANG = { en: "en", "zh-hant": "zh-Hant", "zh-hans": "zh-Hans" };
const LINK_TEXT = { en: "EN", "zh-hant": "繁", "zh-hans": "简" };

/** Same paths as tests/e2e/craft.spec.ts "1.1 locale 404", plus the prefix-less /x probe. */
export const LOCALE_404_CASES = [
  { path: "/zh-hant/platform/nope", lang: "zh-Hant-HK", heading: "找不到此頁面" },
  { path: "/zh-hant/knowledge-hub/nope", lang: "zh-Hant-HK", heading: "找不到此頁面" },
  { path: "/zh-hans/nope", lang: "zh-Hans", heading: "找不到此页面" },
  { path: "/en/nope", lang: "en", heading: "couldn’t find that page" },
  { path: "/en/services/not-a-service", lang: "en", heading: "couldn’t find that page" },
  { path: "/totally-unknown", lang: "en", heading: "找不到此頁面" },
  { path: "/x", lang: "en", heading: "" },
];

const EXEMPT_HTML = /(^|[\\/])(_not-found|_global-error|404|500)\.html$/;
const SKIP_TAGS = new Set(["script", "style", "noscript", "svg"]);
const AMBIGUOUS = new Set("台群准秘伙床里吃岩佣才面干后发余松致云冲谷注周游志制系于御采丑卷");
const convertHans = OpenCC.Converter({ from: "hk", to: "cn" });

/**
 * Marker for a public internal note that is not already one of the 179
 * allowlisted strings. 待确认問題 / 待確認問題 is ordinary prose ("questions
 * still to be confirmed"), so it is not treated as a note.
 */
const NOTE_MARKER = /(?:\bt\d{3,4}[us]\d*\b|via Fiona|\bTODO\b|\bFIXME\b|\bTBD\b|Unwired|Pending confirmation|待確認(?!問題)|待确认(?!问题)|〔)/gi;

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
    href: `/${code}${rest}`,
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

/** Desktop nav.lang and mobile nav.mm-lang, each with EN / 繁 / 简 same-route links. */
export function checkRouteLocaleNav(html, route) {
  const failures = [];
  const locale = localeOf(route);
  if (!locale) return failures;
  const lang = html.match(/<html\b[^>]*\blang="([^"]*)"/)?.[1] ?? "";
  if (lang !== HTML_LANG[locale]) failures.push(`${route} html lang ${lang || "missing"} != ${HTML_LANG[locale]}`);
  const expected = sameRouteTargets(route);
  for (const className of ["lang", "mm-lang"]) {
    const blocks = navBlocks(html, className);
    if (blocks.length !== 1) {
      failures.push(`${route} ${className} count ${blocks.length} != 1`);
      continue;
    }
    const links = anchors(blocks[0]);
    const got = links.map((link) => `${link.text}|${link.lang}|${link.href}`).join(" ");
    const want = expected.map((link) => `${link.text}|${link.lang}|${link.href}`).join(" ");
    if (got !== want) failures.push(`${route} ${className}: ${got || "missing"} != ${want}`);
  }
  return failures;
}

/**
 * Visible text inside <main>, excluding nested nav / script / style / noscript / svg.
 * This is the region the 179 public-note rows were counted in.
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
  return [...text.matchAll(NOTE_MARKER)].map((match) => match[0]);
}

export function loadNotesAllowlist(file = notesAllowlistPath) {
  const doc = readJson(file);
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  const failures = [];
  if (doc.provenance?.occurrences !== NOTE_OCCURRENCES) failures.push("notes allowlist provenance occurrences != 179");
  const total = entries.reduce((sum, entry) => sum + Number(entry.count || 0), 0);
  if (total !== NOTE_OCCURRENCES) failures.push(`notes allowlist sums to ${total} != ${NOTE_OCCURRENCES}`);
  for (const entry of entries) {
    if (!entry.route || !entry.text || !Number.isInteger(entry.count) || entry.count < 1) failures.push(`notes allowlist entry is not an exact route/text/count: ${entry.route || "?"}`);
    if (entry.route === "*" || entry.text === "*" || entry.route.includes("*")) failures.push(`notes allowlist has a blanket entry: ${entry.route}`);
  }
  return { doc, entries, failures };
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
    const leftovers = markerHits(stripExact(text, routeEntries.map((entry) => entry.text)));
    for (const hit of leftovers) markers.push({ route: page.route, marker: hit, file: page.file });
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

export function extractDescription(html) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if (!/\bname="description"/.test(tag)) continue;
    const content = tag.match(/\bcontent="([^"]*)"/);
    return content ? decodeEntities(content[1]).replace(/\s+/g, " ").trim() : "";
  }
  return "";
}

export function loadMetadataAllowlist(file = metadataAllowlistPath) {
  const doc = readJson(file);
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  const paths = [...new Set(entries.map((entry) => entry.path))];
  const failures = [];
  if (doc.provenance?.pages !== HANS_META_PAGES) failures.push("metadata allowlist provenance pages != 20");
  if (doc.provenance?.fields !== HANS_META_FIELDS) failures.push("metadata allowlist provenance fields != 39");
  if (entries.length !== HANS_META_FIELDS) failures.push(`metadata allowlist has ${entries.length} fields != ${HANS_META_FIELDS}`);
  if (paths.length !== HANS_META_PAGES) failures.push(`metadata allowlist has ${paths.length} pages != ${HANS_META_PAGES}`);
  for (const entry of entries) {
    if (!entry.path || !entry.field || typeof entry.value !== "string") failures.push("metadata allowlist entry is not an exact path/field/value");
    if (entry.path === "*" || entry.path.includes("*")) failures.push(`metadata allowlist has a blanket path: ${entry.path}`);
  }
  return { doc, entries, failures };
}

export function checkHansMetadata(pages, entries) {
  const failures = [];
  const allowed = new Map(entries.map((entry) => [`${entry.path}\t${entry.field}`, entry]));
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
        else if (!trad.length) failures.push(`allowlisted Traditional metadata is no longer present at ${page.route} ${field}; shrink the 20-page allowlist in the same change`);
      } else if (trad.length) failures.push(`new zh-hans Traditional metadata ${page.route} ${field}: ${trad.join("")}`);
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

export function checkReviewIndexability(root = repoRoot) {
  const failures = [];
  const app = path.join(root, ".next", "server", "app");
  const robotsFile = path.join(app, "robots.txt.body");
  const manifestFile = path.join(root, ".next", "routes-manifest.json");
  if (!fs.existsSync(app)) return ["No review build in .next/server/app."];
  const robots = fs.existsSync(robotsFile) ? fs.readFileSync(robotsFile, "utf8") : "";
  if (!/^User-Agent: \*\nDisallow: \/$/m.test(robots)) failures.push("review robots.txt does not disallow all crawling");
  if (/^Allow: \/$/m.test(robots)) failures.push("review robots.txt allows crawling; this is the production indexability assertion, not the review one");
  const manifest = fs.existsSync(manifestFile) ? fs.readFileSync(manifestFile, "utf8") : "";
  if (!/X-Robots-Tag/i.test(manifest)) failures.push("review build has no X-Robots-Tag header rule");
  let pages = 0;
  for (const file of listPageHtml(app)) {
    pages += 1;
    const html = fs.readFileSync(file, "utf8");
    const meta = html.match(/<meta\b[^>]*name="robots"[^>]*>/i)?.[0] || "";
    if (!/noindex/i.test(meta)) failures.push(`review page is indexable: ${path.relative(app, file)}`);
  }
  return { failures, pages, robotsDisallow: /^Disallow: \/$/m.test(robots) };
}

export function assess404({ status, html, xRobots, expected }) {
  const failures = [];
  if (status !== 404) failures.push(`status ${status} != 404`);
  const lang = html.match(/<html\b[^>]*\blang="([^"]*)"/)?.[1] ?? "";
  if (lang !== expected.lang) failures.push(`lang ${lang || "missing"} != ${expected.lang}`);
  if (!html.includes('class="site-header"')) failures.push("raw HTML has no site-header");
  if (!html.includes('<nav class="lang"')) failures.push("raw HTML has no desktop locale nav");
  if (!html.includes('<nav class="mm-lang"')) failures.push("raw HTML has no mobile locale nav");
  const meta = html.match(/<meta\b[^>]*name="robots"[^>]*>/i)?.[0] || "";
  if (!/noindex/i.test(meta) && !/noindex/i.test(xRobots || "")) failures.push("raw response has no noindex");
  return {
    failures,
    headingPresent: expected.heading ? html.includes(expected.heading) : null,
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
