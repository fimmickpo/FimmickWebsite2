#!/usr/bin/env node
/**
 * R9 pilot (catalog → components): extract the v5.2 service detail pages from content/v52/catalog.json
 * into typed content, content/v52/pages/services.json, rendered by components/v52/pages/ServiceDetail.tsx.
 *
 *   node scripts/v52/extract-services.mjs           write content/v52/pages/services.json
 *   node scripts/v52/extract-services.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * The parser is strict: every service body must have exactly the approved layout (eyebrow, scope
 * note, H1, intro, headed sections of paragraphs or one list, the CTA block, the back link). Any
 * other element or attribute stops the run instead of being guessed at. Text is stored decoded
 * (React escapes it again); no sentence is changed. tests/unit/r9-services.test.ts proves the
 * component renders the same document as the catalog for every page and locale.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const catalogPath = join(root, "content/v52/catalog.json");
const outPath = join(root, "content/v52/pages/services.json");
const check = process.argv.includes("--check");

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const fail = (where, message) => {
  throw new Error(`extract-services ${where}: ${message}`);
};
const plain = (where, html) => {
  if (/<[^>]+>/.test(html)) fail(where, `unexpected markup inside text: ${html.slice(0, 80)}`);
  return decode(html);
};

/** One service body → structured content. */
export function parseService(where, html) {
  let rest = html.replace(/>\s+</g, "><").trim();
  const take = (re, what) => {
    const m = rest.match(re);
    if (!m || m.index !== 0) fail(where, `expected ${what} at: ${rest.slice(0, 100)}`);
    rest = rest.slice(m[0].length);
    return m;
  };
  take(/^<div class="detail-wrap">/, "detail-wrap");
  const eyebrow = take(/^<p class="eyebrow"( lang="([a-zA-Z-]+)")?>([\s\S]*?)<\/p>/, "eyebrow");
  take(/^<article id="service-body">/, "article");
  const scope = take(/^<p class="service-scope-note">([\s\S]*?)<\/p>/, "scope note");
  const h1 = take(/^<h1>([\s\S]*?)<\/h1>/, "h1");
  const intro = [];
  while (/^<p>/.test(rest)) intro.push(plain(where, take(/^<p>([\s\S]*?)<\/p>/, "intro paragraph")[1]));
  const sections = [];
  while (/^<h2>/.test(rest)) {
    const heading = plain(where, take(/^<h2>([\s\S]*?)<\/h2>/, "section heading")[1]);
    const blocks = [];
    for (;;) {
      if (/^<p>/.test(rest)) blocks.push({ type: "p", text: plain(where, take(/^<p>([\s\S]*?)<\/p>/, "paragraph")[1]) });
      else if (/^<ul>/.test(rest)) {
        const list = take(/^<ul>([\s\S]*?)<\/ul>/, "list")[1];
        const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => plain(where, m[1]));
        if (list.replace(/<li>[\s\S]*?<\/li>/g, "").trim()) fail(where, "list holds something other than <li>");
        blocks.push({ type: "ul", items });
      } else break;
    }
    if (!blocks.length) fail(where, `section "${heading}" is empty`);
    sections.push({ heading, blocks });
  }
  const cta = take(/^<div class="service-cta"><h2>([\s\S]*?)<\/h2><p>([\s\S]*?)<\/p><a class="btn btn-primary" data-static="true" href="([^"]+)">([\s\S]*?)<\/a><\/div>/, "CTA block");
  take(/^<\/article>/, "end of article");
  const back = take(/^<p><a class="link-arrow" href="([^"]+)">([\s\S]*?)<\/a><\/p>/, "back link");
  take(/^<\/div>/, "end of detail-wrap");
  if (rest) fail(where, `unexpected trailing markup: ${rest.slice(0, 80)}`);
  if (cta[3] !== "mailto:business@fimmick.com") fail(where, `CTA href changed: ${cta[3]}`);
  return {
    eyebrow: plain(where, eyebrow[3]),
    ...(eyebrow[2] ? { eyebrowLang: eyebrow[2] } : {}),
    scopeNote: plain(where, scope[1]),
    title: plain(where, h1[1]),
    intro,
    sections,
    cta: { heading: plain(where, cta[1]), body: plain(where, cta[2]), label: plain(where, cta[4]) },
    back: { href: back[1], label: plain(where, back[2]) },
  };
}

export function extractAll(catalog) {
  const out = {};
  for (const [id, page] of Object.entries(catalog.pages)) {
    if (!id.startsWith("services/")) continue;
    const slug = id.slice("services/".length);
    out[slug] = {};
    for (const locale of ["en", "zh-hant"]) out[slug][locale] = parseService(`${id} ${locale}`, page[locale].main);
    if (catalog.hans[id]) out[slug]["zh-hans"] = parseService(`${id} zh-hans`, catalog.hans[id].main);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = extractAll(JSON.parse(readFileSync(catalogPath, "utf8")));
  const text = `${JSON.stringify(data, null, 2)}\n`;
  if (check) {
    let current = "";
    try {
      current = readFileSync(outPath, "utf8");
    } catch {}
    if (current !== text) {
      console.error("extract-services: content/v52/pages/services.json is out of date with the catalog. Run: node scripts/v52/extract-services.mjs");
      process.exit(1);
    }
    console.log(`extract-services: ${Object.keys(data).length} services current`);
  } else {
    mkdirSync(join(root, "content/v52/pages"), { recursive: true });
    writeFileSync(outPath, text);
    console.log(`extract-services: wrote ${Object.keys(data).length} services`);
  }
}
