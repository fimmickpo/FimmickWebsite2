#!/usr/bin/env node
/**
 * R9 (catalog → components), case detail pages: extract the v5.2 case bodies from content/v52/catalog.json
 * into typed content, content/v52/pages/cases.json, rendered by components/v52/pages/CaseDetail.tsx.
 *
 *   node scripts/v52/extract-cases.mjs           write content/v52/pages/cases.json
 *   node scripts/v52/extract-cases.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * Two approved layouts exist:
 *   - "source" (en, zh-Hant): H1, anonymisation note, headed sections of paragraphs (optionally led by an
 *     <em> label) or one list, one CTA, an optional note under it, the back link;
 *   - "tess" (the zh-Hans overrides): H1 section, headed sections of paragraphs (some empty), the final
 *     CTA section.
 * The parser is strict: any other element or attribute stops the run instead of being guessed at. Text is
 * stored decoded and unchanged (React escapes it again). A CTA that was the business mailto is stored as
 * `book: true`: the public render pass already sends it to the booking form (audit fix 2), and the
 * component links there directly. tests/unit/r9-cases.test.ts proves the component renders the same
 * document as the catalog for every page and locale.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const catalogPath = join(root, "content/v52/catalog.json");
const outPath = join(root, "content/v52/pages/cases.json");
const check = process.argv.includes("--check");
const MAILTO = "mailto:business@fimmick.com";

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const fail = (where, message) => {
  throw new Error(`extract-cases ${where}: ${message}`);
};
const plain = (where, html) => {
  if (/<[^>]+>/.test(html)) fail(where, `unexpected markup inside text: ${html.slice(0, 80)}`);
  return decode(html);
};

function reader(where, html) {
  let rest = html.replace(/>\s+</g, "><").trim();
  return {
    take(re, what) {
      const m = rest.match(re);
      if (!m || m.index !== 0) fail(where, `expected ${what} at: ${rest.slice(0, 100)}`);
      rest = rest.slice(m[0].length);
      return m;
    },
    at: (re) => re.test(rest),
    end() {
      if (rest) fail(where, `unexpected trailing markup: ${rest.slice(0, 80)}`);
    },
  };
}

const cta = (where, href, label) => (href === MAILTO ? { book: true, label: plain(where, label) } : href.startsWith("/") ? { href, label: plain(where, label) } : fail(where, `unexpected CTA href ${href}`));

function parseParagraph(where, inner) {
  const em = inner.match(/^<em>([^<]*)<\/em>([\s\S]*)$/);
  return em ? { type: "p", lead: plain(where, em[1]), text: plain(where, em[2]) } : { type: "p", text: plain(where, inner) };
}

/** An en / zh-Hant case body ("source" layout). */
function parseSource(where, html) {
  const r = reader(where, html);
  r.take(/^<section class="sec">/, "section");
  const container = r.take(/^<div class="container" data-source="([^"]+)">/, "container with data-source");
  const h1 = r.take(/^<div class="sec-head"><h1 class="scan-h1">([\s\S]*?)<\/h1><\/div>/, "H1");
  r.take(/^<div class="source-copy">/, "source-copy");
  const note = r.take(/^<p class="note">([\s\S]*?)<\/p>/, "anonymisation note");
  const sections = [];
  while (r.at(/^<section class="prod-sec">/)) {
    r.take(/^<section class="prod-sec">/, "section");
    const heading = plain(where, r.take(/^<h2>([\s\S]*?)<\/h2>/, "section heading")[1]);
    const blocks = [];
    for (;;) {
      if (r.at(/^<p>/)) blocks.push(parseParagraph(where, r.take(/^<p>([\s\S]*?)<\/p>/, "paragraph")[1]));
      else if (r.at(/^<ul class="bul">/)) {
        const list = r.take(/^<ul class="bul">([\s\S]*?)<\/ul>/, "list")[1];
        if (list.replace(/<li>[\s\S]*?<\/li>/g, "")) fail(where, "list holds something other than <li>");
        blocks.push({ type: "ul", items: [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => plain(where, m[1])) });
      } else break;
    }
    r.take(/^<\/section>/, "end of section");
    if (!blocks.length) fail(where, `section "${heading}" is empty`);
    sections.push({ heading, blocks });
  }
  const button = r.take(/^<div class="ctas"><a class="btn btn-primary"(?: data-static="true")? href="([^"]+)">([\s\S]*?)<\/a><\/div>/, "CTA");
  const after = r.at(/^<p class="note">/) ? plain(where, r.take(/^<p class="note">([\s\S]*?)<\/p>/, "note under the CTA")[1]) : undefined;
  const back = r.take(/^<p><a class="link-arrow" href="([^"]+)">([\s\S]*?)<\/a><\/p>/, "back link");
  r.take(/^<\/div><\/div><\/section>/, "end of page");
  r.end();
  return {
    layout: "source",
    source: container[1],
    title: plain(where, h1[1]),
    note: plain(where, note[1]),
    sections,
    cta: cta(where, button[1], button[2]),
    ...(after !== undefined ? { ctaNote: after } : {}),
    back: { href: back[1], label: plain(where, back[2]) },
  };
}

/** A zh-Hans override ("tess" layout). */
function parseTess(where, html) {
  const r = reader(where, html);
  r.take(/^<div class="tess-body">/, "tess-body");
  const h1 = r.take(/^<section class="sec"><div class="container"><div class="sec-head"><h1 class="scan-h1">([\s\S]*?)<\/h1><\/div><\/div><\/section>/, "H1 section");
  const sections = [];
  while (r.at(/^<section class="sec">/)) {
    const heading = plain(where, r.take(/^<section class="sec"><div class="container"><div class="sec-head"><h2>([\s\S]*?)<\/h2><\/div>/, "section heading")[1]);
    const paragraphs = [];
    while (r.at(/^<p>/)) paragraphs.push(plain(where, r.take(/^<p>([\s\S]*?)<\/p>/, "paragraph")[1]));
    r.take(/^<\/div><\/section>/, "end of section");
    sections.push({ heading, paragraphs });
  }
  const button = r.take(/^<section class="final"><div class="container"><a class="btn btn-primary btn-lg" href="([^"]+)">([\s\S]*?)<\/a><\/div><\/section>/, "final CTA");
  r.take(/^<\/div>/, "end of tess-body");
  r.end();
  return { layout: "tess", title: plain(where, h1[1]), sections, cta: cta(where, button[1], button[2]) };
}

export function parseCase(where, html) {
  return /^\s*<div class="tess-body">/.test(html) ? parseTess(where, html) : parseSource(where, html);
}

export function extractAll(catalog) {
  const out = {};
  for (const [id, page] of Object.entries(catalog.pages)) {
    if (!id.startsWith("cases/")) continue;
    const slug = id.slice("cases/".length);
    out[slug] = {};
    for (const locale of ["en", "zh-hant"]) out[slug][locale] = parseCase(`${id} ${locale}`, page[locale].main);
    if (catalog.hans[id]) out[slug]["zh-hans"] = parseCase(`${id} zh-hans`, catalog.hans[id].main);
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
      console.error("extract-cases: content/v52/pages/cases.json is out of date with the catalog. Run: node scripts/v52/extract-cases.mjs");
      process.exit(1);
    }
    console.log(`extract-cases: ${Object.keys(data).length} cases current`);
  } else {
    mkdirSync(join(root, "content/v52/pages"), { recursive: true });
    writeFileSync(outPath, text);
    console.log(`extract-cases: wrote ${Object.keys(data).length} cases`);
  }
}
