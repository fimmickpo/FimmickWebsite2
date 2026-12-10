#!/usr/bin/env node
/**
 * Phase 12: send each page's inlined CSS once instead of twice.
 *
 * With experimental.inlineCss (next.config.ts) Next renders every CSS chunk as a server-component
 * <style precedence="next" href="….css">. React writes them into <head> as one
 * <style data-precedence="next" data-href="a.css b.css …">, and the same text also travels in the inline
 * Flight data (self.__next_f.push([1,"…"]) scripts at the end of <body>), one `T` row per chunk that the
 * `style` element names as its children ("$<id>"). Next's own inlineCss doc says so ("Styles are duplicated
 * during initial page load"). At hydration React matches the hoisted <style> by its href against the
 * style[data-href~=…] already in <head>, so it never reads that text: this step empties those rows
 * (`<id>:T<hexlen>,<css>` becomes `<id>:T0,`). Hydration, styles and screenshots were identical before and
 * after in Chromium, Firefox and WebKit (Phase 12 discovery, Q1).
 *
 * Measured on the Phase 12 discovery build (HTML as built, KB; saving = the CSS rows emptied, like for like):
 *   /en                    505 raw / 90.1 gzip   saving 170 raw / 31.5 gzip / 2.1 brotli-11
 *   /en/products/geo       509 raw / 91.9 gzip   saving 192 raw / 34.7 gzip / 2.5 brotli-11
 *   /zh-hant/products/geo  562 raw / 113.1 gzip  saving 192 raw / 34.5 gzip / 2.5 brotli-11
 *   /en/knowledge-hub      317 raw / 61.0 gzip   saving  89 raw / 18.8 gzip
 * gzip's 32 KB window cannot reach a copy 170 KB back, so with gzip the repeat costs nearly its whole
 * compressed size. Median of 7 interleaved phone-profile runs on /en/products/geo: HTML done 1,406 → 687 ms,
 * DOMContentLoaded 1,430 → 854 ms; LCP unchanged (the <style> in <head> is untouched).
 *
 * Left alone on purpose:
 * - .rsc and .segments files: a soft navigation needs the text of sheets the current page lacks.
 * - the zh `noto-faces` <style> (a dangerouslySetInnerHTML prop, not a T row; not tested without it).
 *
 * The rows are text inside JS string literals: each push is decoded with JSON.parse, the decoded stream
 * edited, and only the pushes that changed are written back with Next's encoder (JSON.stringify, then
 * <, >, &, U+2028, U+2029 as \u escapes). Every push stays where it was (an emptied one stays as
 * push([1,""])), so the other inline scripts and their order do not move. `T` lengths are UTF-8 byte counts
 * in hex, and a row may span several pushes, so the stream is edited as bytes.
 *
 * This edits Next's private Flight format. --check (CI) fails if any page's Flight data still carries the
 * text of its head <style>, or no longer decodes row by row with the lengths it declares (the guard against a
 * Next or React upgrade changing the format). It changes inline scripts, so it runs BEFORE csp-meta.mjs,
 * which hashes them (csp-meta --check catches a wrong order).
 *
 * Files come from the shared resolver (locale-html-artifacts.mjs): .next/server/app locally (including Next's
 * own _not-found.html), or the deployment adapter's .next/output files on Vercel. Every copy of a page gets
 * the same edit.
 *
 *   node scripts/v52/flight-css.mjs           empty the CSS rows (idempotent)
 *   node scripts/v52/flight-css.mjs --check   exit 1 unless no page repeats its inlined CSS and every page decodes
 */
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { resolveHtmlArtifacts } from "./locale-html-artifacts.mjs";

const PUSH = /<script(?: nonce="[^"]*")?>self\.__next_f\.push\(([\s\S]*?)\)<\/script>/g;
const STYLE_ELEMENT = /\["\$","style",(?:"[^"]*"|null),\{(?:"nonce":"[^"]*",)?"precedence":"next","href":"[^"]+\.css(?:\?[^"]*)?","children":"\$([0-9a-f]+)"\}\]/g;
const HEAD_STYLE = /<style\b[^>]*\bdata-precedence="next"[^>]*>([\s\S]*?)<\/style>/g;
// React's Flight client (processBinaryChunk): rows with these tags carry a hex byte length; all others end at "\n".
const LENGTH_TAGS = new Set("TAOobUSsLlGgMmV");
// <, >, & and the two JS line terminators U+2028, U+2029 (built from char codes to keep this file plain ASCII).
const ESCAPES = new RegExp(`[&><${String.fromCharCode(0x2028, 0x2029)}]`, "g");
const encodePush = (text) => JSON.stringify([1, text]).replace(ESCAPES, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

/** The inline Flight pushes of an HTML page: [{ start, end, type, text }] (start/end: the push argument in the HTML). */
export function flightPushes(html) {
  const pushes = [];
  for (const match of html.matchAll(PUSH)) {
    const start = match.index + match[0].indexOf("(") + 1;
    const value = JSON.parse(match[1]);
    if (!Array.isArray(value)) throw new Error(`unexpected Flight push ${match[1].slice(0, 40)}`);
    if (value[0] === 0) continue; // the bootstrap push([0])
    pushes.push({ start, end: start + match[1].length, type: value[0], text: value[1] });
  }
  return pushes;
}

/** The ids of the T rows that next-precedence `style` elements name as their children, in order. */
export function inlinedCssRowIds(flightText) {
  return [...new Set([...flightText.matchAll(STYLE_ELEMENT)].map((m) => m[1]))];
}

/**
 * Parses a Flight stream (string or UTF-8 bytes) into rows, as React's client does. Throws "does not decode"
 * for an id that is not hex, a length past the end, or a row without its newline.
 * Row offsets are bytes: start, lengthStart (the hex digits, length rows only), textStart, end.
 */
export function decodeFlight(stream) {
  const buf = typeof stream === "string" ? Buffer.from(stream, "utf8") : stream;
  const rows = [];
  const fail = (at, why) => {
    throw new Error(`Flight data does not decode at byte ${at}: ${why}`);
  };
  let i = 0;
  while (i < buf.length) {
    const colon = buf.indexOf(0x3a, i);
    if (colon < 0) fail(i, "row without an id");
    const id = buf.subarray(i, colon).toString("latin1");
    if (!/^[0-9a-f]*$/.test(id)) fail(i, `row id ${JSON.stringify(id.slice(0, 20))} is not hex`);
    if (colon + 1 >= buf.length) fail(colon, "row without a tag");
    const tag = String.fromCharCode(buf[colon + 1]);
    if (LENGTH_TAGS.has(tag)) {
      const comma = buf.indexOf(0x2c, colon + 2);
      const hex = comma < 0 ? "" : buf.subarray(colon + 2, comma).toString("latin1");
      if (!/^[0-9a-f]+$/.test(hex)) fail(colon, `row ${id}:${tag} has no hex length`);
      const end = comma + 1 + parseInt(hex, 16);
      if (end > buf.length) fail(colon, `row ${id}:${tag} declares ${parseInt(hex, 16)} bytes, ${buf.length - comma - 1} left`);
      rows.push({ id, tag, start: i, lengthStart: colon + 2, textStart: comma + 1, end, text: buf.subarray(comma + 1, end).toString("utf8") });
      i = end;
    } else {
      const newline = buf.indexOf(0x0a, colon + 1);
      if (newline < 0) fail(i, `row ${id || "(hint)"} has no newline`);
      rows.push({ id, tag, start: i, textStart: colon + 1, end: newline + 1 });
      i = newline + 1;
    }
  }
  return rows;
}

function streamBytes(pushes) {
  const parts = pushes.map((push) => {
    if (push.type !== 1 || typeof push.text !== "string") throw new Error(`has a type ${push.type} Flight push this step cannot read`);
    const bytes = Buffer.from(push.text, "utf8");
    if (bytes.toString("utf8") !== push.text) throw new Error("has a Flight push that is not valid UTF-8 text");
    return bytes;
  });
  return { parts, stream: Buffer.concat(parts) };
}

/** Empties the CSS T rows in the inline Flight scripts; returns the HTML unchanged when there are none. */
export function withoutInlinedCss(html) {
  const pushes = flightPushes(html);
  if (!pushes.length) return html;
  const { parts, stream } = streamBytes(pushes);
  const ids = new Set(inlinedCssRowIds(pushes.map((p) => p.text).join("")));
  if (!ids.size) return html;
  const edits = decodeFlight(stream)
    .filter((row) => row.tag === "T" && ids.has(row.id) && row.end > row.textStart)
    .map((row) => ({ start: row.lengthStart, end: row.end, insert: Buffer.from("0,") }));
  if (!edits.length) return html;
  // Apply the byte edits push by push: an edit deletes its bytes from every push it overlaps and inserts
  // its replacement in the push where it starts.
  let offset = 0;
  const texts = parts.map((part) => {
    const from = offset;
    const to = from + part.length;
    offset = to;
    const out = [];
    let at = from;
    for (const edit of edits) {
      if (edit.end <= from || edit.start >= to) continue;
      const cut = Math.max(edit.start, from);
      out.push(part.subarray(at - from, cut - from));
      if (edit.start >= from) out.push(edit.insert);
      at = Math.min(edit.end, to);
    }
    if (at === from && !out.length) return null; // untouched
    out.push(part.subarray(at - from));
    return Buffer.concat(out).toString("utf8");
  });
  let result = html;
  for (let k = pushes.length - 1; k >= 0; k--) {
    if (texts[k] === null) continue;
    result = result.slice(0, pushes[k].start) + encodePush(texts[k]) + result.slice(pushes[k].end);
  }
  return result;
}

/** What is wrong with one page's inline Flight data, or null: it must decode and not repeat its head <style>. */
export function flightCssProblem(html) {
  let pushes;
  let stream;
  try {
    pushes = flightPushes(html);
    ({ stream } = streamBytes(pushes));
  } catch (error) {
    return error.message;
  }
  let rows;
  try {
    rows = decodeFlight(stream);
  } catch (error) {
    return error.message;
  }
  const head = html.slice(0, html.indexOf("</head>") + 1 || html.length);
  const styles = [...head.matchAll(HEAD_STYLE)].map((m) => m[1]).filter(Boolean);
  if (!styles.length) return null;
  const ids = new Set(inlinedCssRowIds(pushes.map((p) => p.text).join("")));
  const repeated = rows.filter(
    (row) => row.tag === "T" && row.text && ((ids.has(row.id)) || (row.text.length >= 32 && styles.some((css) => css.includes(row.text)))),
  );
  // In case a new format carries the CSS some other way than a T row: the start of each <style>, as is or JSON-escaped.
  const text = stream.toString("utf8");
  const prefixes = styles.map((css) => css.slice(0, 200)).filter((p) => p.length >= 32);
  const inline = prefixes.some((p) => text.includes(p) || text.includes(JSON.stringify(p).slice(1, -1)));
  if (repeated.length || inline) {
    const which = repeated.map((row) => `${row.id} (${Buffer.byteLength(row.text)} B)`).join(", ");
    return `still carries the text of its inlined <style> in its Flight data${which ? `: rows ${which}` : ""}`;
  }
  return null;
}

/** Applies (or, with check, verifies) the edit on every built HTML copy; returns the problems found. Never throws for a page. */
export function flightCss(cwd, { check = false } = {}) {
  const problems = [];
  const done = [];
  let records;
  try {
    ({ records } = resolveHtmlArtifacts(cwd));
  } catch (error) {
    return { problems: [error.message], done };
  }
  for (const record of records) {
    for (const file of record.files) {
      const name = `${record.pathname} (${relative(cwd, file).replaceAll("\\", "/")})`;
      const html = readFileSync(file, "utf8");
      if (!html.includes("self.__next_f.push(")) continue;
      if (check) {
        const problem = flightCssProblem(html);
        if (problem) problems.push(`${name} ${problem}`);
        else done.push(name);
        continue;
      }
      let out;
      try {
        out = withoutInlinedCss(html);
      } catch (error) {
        problems.push(`${name} ${error.message}`);
        continue;
      }
      // Never write a page that would not decode or still repeats its CSS.
      const problem = flightCssProblem(out);
      if (problem) {
        problems.push(`${name} ${problem}${out === html ? "" : " after the edit (left as built)"}`);
        continue;
      }
      if (out !== html) writeFileSync(file, out);
      done.push(name);
    }
  }
  if (!problems.length && !done.length) problems.push("no built page carries inline Flight data");
  return { problems, done };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes("--check");
  const { problems, done } = flightCss(process.cwd(), { check });
  if (done.length) console.log(`flight-css${check ? " --check" : ""}: ${check ? "no repeated inlined CSS, Flight data decodes, in" : "inlined CSS sent once in"} ${done.length} HTML files`);
  if (problems.length) {
    // The write step never fails a deploy (a page it cannot edit keeps both copies, as built); CI's --check is the gate.
    console.error(`flight-css${check ? " --check" : ""}:\n- ${problems.join("\n- ")}`);
    if (check) process.exit(1);
  }
}
