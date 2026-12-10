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
 * Next or React upgrade changing the format). So that a format change cannot make it pass by reading nothing, it
 * also fails when a self.__next_f.push( call is in a script it cannot read, when the Flight data names precedence
 * styles but no <style data-precedence> is found in <head>, when any inline script holds a 200-character run of a
 * head style (as is or push-encoded, whatever the row format), and when a page with inlined CSS shows no emptied
 * CSS row (positive evidence the edit happened). It changes inline scripts, so it runs BEFORE csp-meta.mjs,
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

// Inline scripts are matched whatever their attributes (nonce, async, id...); a Flight push is one whose whole body
// is a self.__next_f.push(...) call. --check also counts the calls, so a push written some other way is not missed.
const INLINE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const PUSH_CALL = "self.__next_f.push(";
const STYLE_ELEMENT = /\["\$","style",(?:"[^"]*"|null),\{(?:"nonce":"[^"]*",)?"precedence":"next","href":"[^"]+\.css(?:\?[^"]*)?","children":"\$([0-9a-f]+)"\}\]/g;
// The styles React hoisted into <head> (Next's inlined CSS): any <style> with a data-precedence attribute, in any order.
const HEAD_STYLE = /<style\b([^>]*)>([\s\S]*?)<\/style>/g;
// React's Flight client (processBinaryChunk): rows with these tags carry a hex byte length; all others end at "\n".
const LENGTH_TAGS = new Set("TAOobUSsLlGgMmV");
// <, >, & and the two JS line terminators U+2028, U+2029 (built from char codes to keep this file plain ASCII).
const ESCAPES = new RegExp(`[&><${String.fromCharCode(0x2028, 0x2029)}]`, "g");
const encodePush = (text) => escapeForScript(JSON.stringify([1, text]));

/** The inline Flight pushes of an HTML page: [{ start, end, type, text }] (start/end: the push argument in the HTML). */
export function flightPushes(html) {
  const pushes = [];
  for (const match of html.matchAll(INLINE_SCRIPT)) {
    const [, attributes, body] = match;
    if (/\bsrc=/.test(attributes) || !body.startsWith(PUSH_CALL) || !body.endsWith(")")) continue;
    const argument = body.slice(PUSH_CALL.length, -1);
    const start = match.index + "<script".length + attributes.length + 1 + PUSH_CALL.length;
    const value = JSON.parse(argument);
    if (!Array.isArray(value)) throw new Error(`unexpected Flight push ${argument.slice(0, 40)}`);
    if (value[0] === 0) continue; // a bootstrap push([0])
    pushes.push({ start, end: start + argument.length, type: value[0], text: value[1] });
  }
  return pushes;
}

/** The text of the styles React hoisted into <head> with a data-precedence (Next's inlined CSS). */
export function headInlinedStyles(html) {
  const end = html.indexOf("</head>");
  const head = end < 0 ? html : html.slice(0, end);
  return [...head.matchAll(HEAD_STYLE)].filter((m) => /(?:^|\s)data-precedence=/.test(m[1])).map((m) => m[2]);
}

/** The bodies of the page's inline scripts (no src), as written in the HTML. */
const inlineScripts = (html) => [...html.matchAll(INLINE_SCRIPT)].filter((m) => !/\bsrc=/.test(m[1])).map((m) => m[2]);
const escapeForScript = (text) => text.replace(ESCAPES, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

/**
 * Whether any inline script carries a run of a head style's text, as is or as Next encodes it in a push (a JSON
 * string, then <, >, &, U+2028, U+2029 escaped). It samples 16 windows of 200 characters across each style, so it
 * does not depend on the Flight row format at all.
 */
export function stylesRepeatedInScripts(html) {
  const scripts = inlineScripts(html).join("\n");
  for (const css of headInlinedStyles(html)) {
    if (css.length < 200) continue;
    const step = Math.max(200, Math.floor((css.length - 200) / 15));
    for (let at = 0; at + 200 <= css.length; at += step) {
      const sample = css.slice(at, at + 200);
      if (scripts.includes(sample) || scripts.includes(escapeForScript(JSON.stringify(sample).slice(1, -1)))) return true;
    }
  }
  return false;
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
    // Every push call must be one this step reads: a push in a form it does not know would otherwise pass unseen.
    const calls = html.split(PUSH_CALL).length - 1;
    const read = inlineScripts(html).filter((body) => body.startsWith(PUSH_CALL) && body.endsWith(")")).length;
    if (calls !== read) throw new Error(`has ${calls} self.__next_f.push( calls but only ${read} push scripts this step can read`);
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
  const styles = headInlinedStyles(html).filter(Boolean);
  if (!styles.length) {
    // A page with no CSS at all (Next's _global-error) has neither; Flight data naming a precedence style with no
    // matching head <style> means the head markup changed and this check would be blind.
    return stream.includes('"precedence":') ? "has Flight data with precedence styles but no inlined <style data-precedence> found in its head" : null;
  }
  const ids = new Set(inlinedCssRowIds(pushes.map((p) => p.text).join("")));
  const repeated = rows.filter(
    (row) => row.tag === "T" && row.text && (ids.has(row.id) || (row.text.length >= 32 && styles.some((css) => css.includes(row.text)))),
  );
  // The direct guard, independent of the Flight format: no run of a head style's text in any inline script.
  if (repeated.length || stylesRepeatedInScripts(html)) {
    const which = repeated.map((row) => `${row.id} (${Buffer.byteLength(row.text)} B)`).join(", ");
    return `still carries the text of its inlined <style> in its Flight data${which ? `: rows ${which}` : ""}`;
  }
  // Positive evidence that the edit happened: the style elements still name their T rows, now empty.
  if (!rows.some((row) => row.tag === "T" && ids.has(row.id) && row.end === row.textStart)) {
    return "names no emptied CSS row in its Flight data (the step did nothing, or the style element format changed)";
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
