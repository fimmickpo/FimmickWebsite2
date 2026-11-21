#!/usr/bin/env node
/**
 * R9 (catalog → components), product detail pages: extract the v5.2 product bodies from
 * content/v52/catalog.json into typed content, content/v52/pages/products.json, rendered by
 * components/v52/pages/ProductDetail.tsx.
 *
 *   node scripts/v52/extract-products.mjs           write content/v52/pages/products.json
 *   node scripts/v52/extract-products.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * The six products have 17 distinct layouts across locales (one per page, nearly), so they are not
 * forced into one fixed schema. Each body becomes a tree of content nodes from a closed vocabulary:
 * only the elements, classes and attributes in ALLOWED are accepted, and anything else stops the run.
 * Two parts are lifted into typed data:
 *   - FAQ blocks (<div class="faq"> of <details class="faq-item">) become { faq: [{ q, a }] }, so the
 *     FAQPage JSON-LD comes from data rather than from parsing HTML;
 *   - booking links (the business mailto with the booking label) become { book: true }: the public
 *     render pass already sends them to the booking form (audit fix 2), and the component links there.
 * Text is stored decoded and unchanged (React escapes it again). The meaningless data-static attribute
 * is dropped. tests/unit/r9-products.test.ts proves the component renders the same document as the
 * catalog for every page and locale.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const catalogPath = join(root, "content/v52/catalog.json");
const outPath = join(root, "content/v52/pages/products.json");
const check = process.argv.includes("--check");
const MAILTO = "mailto:business@fimmick.com";
const BOOKING_LABELS = new Set(["Book a 20-minute call", "預約 20 分鐘諮詢", "预约 20 分钟咨询"]);

/** Element → allowed classes (null: no class allowed; "*": no check) and allowed attributes. */
const ALLOWED = {
  section: { classes: ["sec", "prod-sec", "final"], attrs: ["id"] },
  div: { classes: ["container", "sec-head", "hero-ctas", "ctas", "lead", "tess-body", "sl-correction-wrap", "sl-generic-panel", "sl-generic-label"], attrs: ["role", "aria-label"] },
  article: { classes: ["sl-correction-public"], attrs: [] },
  h1: { classes: ["scan-h1", null], attrs: [] },
  h2: { classes: [null], attrs: ["id"] },
  p: { classes: ["note", "hub-label", null], attrs: ["id"] },
  span: { classes: ["eyebrow", null], attrs: ["id"] },
  ul: { classes: ["bul", null], attrs: [] },
  ol: { classes: ["steps"], attrs: [] },
  li: { classes: ["step", null], attrs: [] },
  a: { classes: ["btn btn-primary btn-lg", "btn btn-secondary btn-lg", "btn btn-secondary btn-ondark btn-lg", "btn btn-secondary btn-sm", "btn btn-primary", "link-arrow", null], attrs: ["href", "id"] },
  b: { classes: [null], attrs: [] },
  strong: { classes: [null], attrs: [] },
  em: { classes: [null], attrs: [] },
};

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const fail = (where, message) => {
  throw new Error(`extract-products ${where}: ${message}`);
};

/** HTML → a raw element tree, strictly (balanced tags, quoted attributes, no comments or scripts). */
function parseTree(where, html) {
  const src = html.replace(/>\s+</g, "><").trim();
  const rootNode = { el: "#root", attrs: {}, c: [] };
  const stack = [rootNode];
  for (const part of src.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (!part.startsWith("<")) {
      if (/[<>]/.test(part)) fail(where, `stray angle bracket in text: ${part.slice(0, 60)}`);
      stack.at(-1).c.push(decode(part));
      continue;
    }
    const close = part.match(/^<\/([a-z0-9]+)>$/);
    if (close) {
      const open = stack.pop();
      if (!open || open.el !== close[1]) fail(where, `unbalanced </${close[1]}>`);
      continue;
    }
    const m = part.match(/^<([a-z0-9]+)((?:\s+[a-z-]+="[^"]*")*)\s*>$/);
    if (!m) fail(where, `unexpected tag ${part.slice(0, 80)}`);
    const attrs = Object.fromEntries([...m[2].matchAll(/([a-z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, decode(v)]));
    const node = { el: m[1], attrs, c: [] };
    stack.at(-1).c.push(node);
    stack.push(node);
  }
  if (stack.length !== 1) fail(where, `unclosed <${stack.at(-1).el}>`);
  return rootNode.c;
}

const textOf = (where, nodes) =>
  nodes.map((n) => (typeof n === "string" ? n : fail(where, `unexpected <${n.el}> where plain text is required`))).join("");

/** Raw element → content node (closed vocabulary). */
function toContent(where, raw) {
  if (typeof raw === "string") return raw;
  const { el, attrs } = raw;
  // FAQ block → data.
  if (el === "div" && attrs.class === "faq") {
    if (Object.keys(attrs).length !== 1) fail(where, "faq block with extra attributes");
    return {
      faq: raw.c.map((d) => {
        if (typeof d === "string" || d.el !== "details" || d.attrs.class !== "faq-item" || Object.keys(d.attrs).length !== 1) fail(where, "faq block holds something other than details.faq-item");
        const [summary, answer, ...extra] = d.c;
        if (extra.length || summary?.el !== "summary" || Object.keys(summary.attrs).length || answer?.el !== "p" || Object.keys(answer.attrs).length) fail(where, "faq item is not summary + p");
        return { q: textOf(where, summary.c), a: textOf(where, answer.c) };
      }),
    };
  }
  const rule = ALLOWED[el];
  if (!rule) fail(where, `element <${el}> is not in the vocabulary`);
  const node = { el };
  const cls = attrs.class ?? null;
  if (!rule.classes.includes(cls)) fail(where, `<${el} class="${cls}"> is not in the vocabulary`);
  if (cls) node.cls = cls;
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class" || k === "data-static") continue;
    if (!rule.attrs.includes(k)) fail(where, `attribute ${k} on <${el}> is not in the vocabulary`);
    if (el === "a" && k === "href") {
      const label = textOf(where, raw.c).replace(/\s+/g, " ").trim();
      if (v === MAILTO && BOOKING_LABELS.has(label)) node.book = true;
      else if (v.startsWith("/") || v === MAILTO) node.href = v;
      else fail(where, `unexpected link ${v}`);
    } else node[k === "aria-label" ? "label" : k] = v;
  }
  if (el === "a" && !node.book && !node.href) fail(where, "link without href");
  if (raw.c.length) node.c = raw.c.map((child) => toContent(where, child));
  return node;
}

export function parseProduct(where, html) {
  return parseTree(where, html).map((n) => toContent(where, n));
}

export function extractAll(catalog) {
  const out = {};
  for (const [id, page] of Object.entries(catalog.pages)) {
    if (!id.startsWith("products/")) continue;
    const slug = id.slice("products/".length);
    out[slug] = {};
    for (const locale of ["en", "zh-hant"]) out[slug][locale] = parseProduct(`${id} ${locale}`, page[locale].main);
    if (catalog.hans[id]) out[slug]["zh-hans"] = parseProduct(`${id} zh-hans`, catalog.hans[id].main);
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
      console.error("extract-products: content/v52/pages/products.json is out of date with the catalog. Run: node scripts/v52/extract-products.mjs");
      process.exit(1);
    }
    console.log(`extract-products: ${Object.keys(data).length} products current`);
  } else {
    mkdirSync(join(root, "content/v52/pages"), { recursive: true });
    writeFileSync(outPath, text);
    console.log(`extract-products: wrote ${Object.keys(data).length} products`);
  }
}
