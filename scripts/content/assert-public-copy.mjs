#!/usr/bin/env node
/**
 * Release gate: does any published page show an internal working marker? Reads the prerendered HTML in
 * .next/server/app (run after `next build`), strips scripts, styles and tags, and fails on the markers the
 * content workflow uses for unfinished copy: "待確認" / "待确认", TBC, TBD, TODO, FIXME, "image TBD",
 * "Pending confirmation", lorem ipsum, "INTERNAL DRAFT", ledger message ids and reviewer hand-offs.
 * Draft pages (lib/draft-paths.mjs) are noindex review pages and are skipped. Public statements such as
 * "No performance figures that have not been verified" are policy, not markers, and do not match.
 *
 *   npx next build && node scripts/content/assert-public-copy.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DRAFT_PATHS } from "../../lib/draft-paths.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const app = path.join(root, ".next", "server", "app");
if (!fs.existsSync(app)) {
  console.error("No build found in .next/server/app: run `npx next build` first.");
  process.exit(2);
}

export const MARKERS = [
  /待確認|待确认|待核實|待核实|待補充|待补充/,
  /\b(?:TBC|TBD|TODO|FIXME)\b/,
  /\bimage TBD\b/i,
  /\bpending confirmation\b/i,
  /lorem ipsum/i,
  /\bINTERNAL DRAFT\b|\bNot Approved?\b/,
  /\bmsg-id\b|\bvia Fiona\b|\bQC PASS\b/,
  /〔[^〕]*〕/,
];

const exempt = /(^|\/)(_not-found|_global-error|404|500)$/;
const visibleText = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
const metaText = (html) => [...html.matchAll(/<(?:title)>([^<]*)<\/title>|<meta (?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)" content="([^"]*)"/g)].map((m) => m[1] ?? m[2]).join(" ");

const failures = [];
let pages = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".html")) {
      const rel = path.relative(app, full).split(path.sep).join("/").replace(/\.html$/, "");
      if (exempt.test(rel)) continue;
      if (DRAFT_PATHS.some((p) => ["en", "zh-hant", "zh-hans"].some((l) => rel === `${l}${p}`))) continue;
      pages++;
      const html = fs.readFileSync(full, "utf8");
      const text = `${metaText(html)} ${visibleText(html)}`;
      for (const marker of MARKERS) {
        const hit = text.match(marker);
        if (hit) failures.push(`/${rel}: "${text.slice(Math.max(0, hit.index - 50), hit.index + 50).trim()}"`);
      }
    }
  }
};
walk(app);

if (failures.length) {
  const shown = failures.slice(0, 25);
  console.error(`Public copy check FAILED (${failures.length}):\n- ${shown.join("\n- ")}${failures.length > shown.length ? `\n- … ${failures.length - shown.length} more` : ""}`);
  process.exit(1);
}
console.log(`Public copy check passed: no internal working markers in ${pages} prerendered pages.`);
