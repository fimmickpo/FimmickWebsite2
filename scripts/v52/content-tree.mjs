/**
 * R9 shared extractor for page families too varied for one fixed schema (products, solutions): a strict
 * HTML → content-tree parser over a closed vocabulary. Each family passes its own vocabulary:
 *   { element: { classes: [allowed class strings, or null for none], attrs: [allowed attributes] } }
 * Anything outside it stops the run. Attribute names are stored as: class → cls, aria-label → label,
 * aria-labelledby → labelledby, data-source-file → sourceFile; id, role, lang and style keep their names; any
 * other allowed attribute is kept verbatim in node.attrs. data-static (meaningless) is dropped.
 * Two parts are lifted into typed data:
 *   - FAQ blocks (<div class="faq"> of <details class="faq-item"><summary/><p/></details>) → { faq: [{ q, a }] };
 *   - booking links (the business mailto with the booking label) → { book: true }: the public render pass
 *     already sends them to the booking form (audit fix 2), and the component links there directly.
 * Text is stored decoded and unchanged (React escapes it again). Rendered by
 * components/v52/pages/ContentTree.tsx; types in lib/v52/pages/tree.ts.
 */
const MAILTO = "mailto:business@fimmick.com";
const BOOKING_LABELS = new Set(["Book a 20-minute call", "預約 20 分鐘諮詢", "预约 20 分钟咨询"]);
const ATTR_KEY = { class: "cls", "aria-label": "label", "aria-labelledby": "labelledby", "data-source-file": "sourceFile" };
/** Attributes stored as their own node keys; any other allowed attribute goes in node.attrs, verbatim. */
const NAMED = new Set(["id", "role", "lang", "style"]);
/** Links every family accepts: on-site paths and the business mailto. Families may allow more (options.hrefs). */
const VOID = new Set(["input", "br", "img", "hr"]);
const SVG_SHAPES = new Set(["path", "circle", "rect", "line"]);
const DEFAULT_HREFS = [/^\//, /^mailto:business@fimmick\.com$/];

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

/**
 * options.hrefs: extra allowed href patterns (RegExp[]) on top of DEFAULT_HREFS.
 * options.slots: slot names a pre-pass may mark with <div data-slot="name"></div>; each becomes { slot }.
 * options.drop: attributes deliberately not carried over (the chrome's inline onclick handlers).
 */
export function makeTreeParser(family, allowed, options = {}) {
  const hrefs = [...DEFAULT_HREFS, ...(options.hrefs ?? [])];
  const fail = (where, message) => {
    throw new Error(`extract-${family} ${where}: ${message}`);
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
      const m = part.match(/^<([a-z0-9]+)((?:\s+[a-zA-Z-]+(?:="[^"]*"|=[A-Za-z0-9_-]+)?)*)\s*(\/?)>$/);
      if (!m) fail(where, `unexpected tag ${part.slice(0, 80)}`);
      // Quoted attributes, simple unquoted ones (class=ptag), and bare boolean ones (muted, playsinline,
      // hidden) stored as "".
      const attrs = Object.fromEntries([...m[2].matchAll(/([a-zA-Z-]+)(?:="([^"]*)"|=([A-Za-z0-9_-]+))?/g)].map(([, k, q, u]) => [k, q !== undefined ? decode(q) : (u ?? "")]));
      const node = { el: m[1], attrs, c: [] };
      stack.at(-1).c.push(node);
      if (VOID.has(m[1])) continue; // <input/>, <br/>: no children, no closing tag
      if (m[3] && SVG_SHAPES.has(m[1])) continue; // <path .../> inside an inline SVG
      if (m[3]) fail(where, `self-closing <${m[1]}/> is not a void element`);
      stack.push(node);
    }
    if (stack.length !== 1) fail(where, `unclosed <${stack.at(-1).el}>`);
    return rootNode.c;
  }

  /** All text under the nodes, markup ignored (as rewriteBookingLinks reads a link's label). */
  const deepText = (nodes) => nodes.map((n) => (typeof n === "string" ? n : deepText(n.c))).join("");
  const textOf = (where, nodes) => nodes.map((n) => (typeof n === "string" ? n : fail(where, `unexpected <${n.el}> where plain text is required`))).join("");

  function toContent(where, raw) {
    if (typeof raw === "string") return raw;
    const { el, attrs } = raw;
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
    // A slot marker (inserted by a family's pre-pass where a component renders instead) → { slot }.
    if (el === "div" && attrs["data-slot"] !== undefined) {
      if (!(options.slots ?? []).includes(attrs["data-slot"]) || Object.keys(attrs).length !== 1 || raw.c.length) fail(where, `unexpected slot ${attrs["data-slot"]}`);
      return { slot: attrs["data-slot"] };
    }
    const rule = allowed[el];
    if (!rule) fail(where, `element <${el}> is not in the vocabulary`);
    const node = { el };
    const cls = attrs.class ?? null;
    if (!rule.classes.includes(cls)) fail(where, `<${el} class="${cls}"> is not in the vocabulary`);
    if (cls) node.cls = cls;
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class" || k === "data-static" || (options.drop ?? []).includes(k)) continue;
      if (!rule.attrs.includes(k)) fail(where, `attribute ${k} on <${el}> is not in the vocabulary`);
      if (el === "a" && k === "href") {
        const label = deepText(raw.c).replace(/\s+/g, " ").trim();
        if (v === MAILTO && BOOKING_LABELS.has(label)) node.book = true;
        else if (hrefs.some((re) => re.test(v))) node.href = v;
        else fail(where, `unexpected link ${v}`);
      } else if (k in ATTR_KEY || NAMED.has(k)) node[ATTR_KEY[k] ?? k] = v;
      else (node.attrs ??= {})[k] = v;
    }
    // A link with no destination is accepted only when it is explicitly disabled (aria-disabled="true").
    if (el === "a" && !node.book && !node.href && attrs["aria-disabled"] !== "true") fail(where, "link without href");
    if (raw.c.length) node.c = raw.c.map((child) => toContent(where, child));
    return node;
  }

  return (where, html) => parseTree(where, html).map((n) => toContent(where, n));
}

/**
 * Shared CLI: extract every `${prefix}/*` page, or the listed top-level `ids`, in en, zh-Hant and the
 * zh-Hans override when the catalog has one; then write the JSON or --check it. `pre(html, locale)` runs
 * on each body first (the hubs pass it the public render pass, lib/v52/public-pass.mjs).
 */
export async function runFamily({ family, prefix, ids, parse, pre = (html) => html, outPath, catalogPath, check }) {
  const { readFileSync, writeFileSync, mkdirSync } = await import("node:fs");
  const { dirname } = await import("node:path");
  const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
  const data = {};
  const entries = ids ? ids.map((id) => [id, catalog.pages[id] ?? fail(id)]) : Object.entries(catalog.pages).filter(([id]) => id.startsWith(`${prefix}/`));
  function fail(id) {
    throw new Error(`extract-${family}: ${id} is not in the catalog`);
  }
  for (const [id, page] of entries) {
    const slug = ids ? id : id.slice(prefix.length + 1);
    data[slug] = {};
    for (const locale of ["en", "zh-hant"]) data[slug][locale] = parse(`${id} ${locale}`, pre(page[locale].main, locale));
    if (catalog.hans[id]) data[slug]["zh-hans"] = parse(`${id} zh-hans`, pre(catalog.hans[id].main, "zh-hans"));
  }
  const text = `${JSON.stringify(data, null, 2)}\n`;
  const rel = outPath.slice(outPath.indexOf("content/"));
  if (check) {
    let current = "";
    try {
      current = readFileSync(outPath, "utf8");
    } catch {}
    if (current !== text) {
      console.error(`extract-${family}: ${rel} is out of date with the catalog. Run: node scripts/v52/extract-${family}.mjs`);
      process.exit(1);
    }
    console.log(`extract-${family}: ${Object.keys(data).length} pages current`);
  } else {
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, text);
    console.log(`extract-${family}: wrote ${Object.keys(data).length} pages`);
  }
}
