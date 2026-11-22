#!/usr/bin/env node
/**
 * R10: enforce a script policy without 'unsafe-inline' on prerendered pages. Nonces need dynamic
 * rendering (a new value per response), and every page here is static, so after `next build` this writes
 * into each page's <head>, first, a
 *   <meta http-equiv="Content-Security-Policy" content="script-src 'self' 'sha256-…' … blob: <Google hosts>">
 * listing the SHA-256 of each inline script the page carries (Next's bootstrap and page-data scripts, the
 * js-class and Noto loader lines) and, when the page loads Tag Manager, of the two GTM snippets that
 * next/script creates in the browser (lib/analytics/gtm-snippets.mjs). The header policy in
 * next.config.ts still enforces the directives a meta policy cannot carry (frame-ancestors, …); browsers
 * enforce both. The policy itself is lib/csp.mjs.
 *
 *   node scripts/v52/csp-meta.mjs           write the meta into every built page (idempotent)
 *   node scripts/v52/csp-meta.mjs --check   exit 1 unless every built page has a policy matching its scripts
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scriptSrc } from "../../lib/csp.mjs";
import { gtmSnippets } from "../../lib/analytics/gtm-snippets.mjs";

const root = join(import.meta.dirname, "../..");
const JS_TYPES = new Set(["", "text/javascript", "application/javascript", "module"]);
const META = /<meta http-equiv="Content-Security-Policy" content="[^"]*"\/>/;

export const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("base64");

/** The text of every inline script a browser would execute (data blocks such as JSON-LD are not run). */
export function inlineScripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/\ssrc=/.test(attrs)) continue;
    const type = (attrs.match(/\stype="([^"]*)"/)?.[1] ?? "").toLowerCase();
    if (!JS_TYPES.has(type)) continue;
    out.push(m[2]);
  }
  return out;
}

/** The hashes a page's policy must list: its inline scripts, plus the GTM snippets if it loads GTM. */
export function pageHashes(html) {
  const hashes = inlineScripts(html).map(sha256);
  const gtm = html.match(/'dataLayer','(GTM-[A-Z0-9]+)'/)?.[1];
  if (gtm) for (const text of Object.values(gtmSnippets(gtm))) hashes.push(sha256(text));
  return hashes;
}

export const policyFor = (html) => scriptSrc(pageHashes(html.replace(META, "")));

/** The page with its policy as the first element of <head> (replacing an earlier one). */
export function withCspMeta(html) {
  const clean = html.replace(META, "");
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policyFor(clean)}"/>`;
  const head = clean.match(/<head[^>]*>/);
  if (!head) throw new Error("csp-meta: page has no <head>");
  return clean.replace(head[0], head[0] + meta);
}

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* htmlFiles(path);
    else if (name.endsWith(".html")) yield path;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const check = process.argv.includes("--check");
  const dir = join(root, ".next/server/app");
  let pages = 0;
  const bad = [];
  for (const file of htmlFiles(dir)) {
    const html = readFileSync(file, "utf8");
    pages += 1;
    if (check) {
      const meta = html.match(META)?.[0];
      const head = html.match(/<head[^>]*>/)?.[0];
      if (!meta || !html.includes(head + meta) || meta !== `<meta http-equiv="Content-Security-Policy" content="${policyFor(html)}"/>`) bad.push(file.slice(dir.length + 1));
    } else writeFileSync(file, withCspMeta(html));
  }
  if (check) {
    if (bad.length) {
      console.error(`csp-meta --check: ${bad.length} of ${pages} pages lack a current script policy, e.g. ${bad.slice(0, 5).join(", ")}`);
      process.exit(1);
    }
    console.log(`csp-meta --check: all ${pages} pages carry a script policy matching their inline scripts`);
  } else console.log(`csp-meta: wrote a script policy into ${pages} pages`);
}
