#!/usr/bin/env node
/**
 * R12: drop next/font's site-Roboto preload from the English and Traditional home pages.
 *
 * On the home pages the LCP element is the C2 hero H1 (font-display: block), drawn by the hero's own
 * preloaded faces, and the site Roboto preload only competes with them. It is still used (header, footer,
 * the sections below the hero), so it still loads, from the inline CSS, about 0.4 s later.
 * app/fonts.ts is a protected file, so this runs after `next build`. It also edits the inline
 * self.__next_f scripts, so it runs BEFORE csp-meta.mjs, which hashes them.
 *
 * The hint also travels in the RSC Flight data as an `:HL[...]` row (inline scripts, .rsc and .segments/*.rsc);
 * React re-inserts the preload from it at hydration, so the whole row goes too (WebKit and Firefox otherwise
 * fetch the font twice and warn it was preloaded but not used).
 *
 * Lighthouse 13.5 mobile, DevTools throttling, medians of 5 alternating runs, LCP with → without:
 *   /en       1,857 → 1,778 ms   (every run better)
 *   /zh-hant  1,263 → 1,156 ms   (every run better)
 *   /zh-hans  2,745 → 3,088 ms   (every run worse: the late Roboto competes with the preloaded bold
 *                                 C2TC face the Simplified H1 waits for), so /zh-hans keeps it.
 * CLS stayed 0 in every run.
 *
 * Files come from the shared resolver (locale-html-artifacts.mjs): .next/server/app locally, or the
 * deployment adapter's .next/output files on Vercel, where .next/server/app holds no HTML. Every copy of
 * a page (prerender fallback and static copies) gets the same edit.
 *
 *   node scripts/v52/home-font-hints.mjs           remove the hint (idempotent)
 *   node scripts/v52/home-font-hints.mjs --check   exit 1 unless the hint is gone from those pages only
 */
import { pathToFileURL } from "node:url";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { resolveHtmlArtifacts } from "./locale-html-artifacts.mjs";

export const PAGES = ["/en", "/zh-hant"];
export const KEEPS = ["/zh-hans"];
// The href varies by build: locally /_next/static/media/…; on Vercel the adapter serves Next's assets
// from /_next/static/immutable/media/… (seen in the deployed HTML), and skew protection can append
// ?dpl=<deployment id> (next/dist/server/app-render/get-asset-query-string.js).
const HINT = /<link rel="preload" href="\/_next\/static\/(?:immutable\/)?media\/roboto_[^"?]*\.woff2(?:\?[^"]*)?" as="font"[^>]*\/>/g;

export const siteRobotoHints = (html) => html.match(HINT) ?? [];
export const withoutSiteRobotoHint = (html) => html.replace(HINT, "");

// The same hint also travels in the RSC Flight data as a hint row, :HL["<href>","font",{...}] (no row id), up
// to its newline. React inserts a fresh <link rel=preload> for it at hydration, after the stylesheet has asked
// for the font, so WebKit and Firefox fetch the file twice and warn it was preloaded but not used. The row is in
// the .rsc files as written, and in the inline self.__next_f.push([1,"..."]) scripts of the HTML as text inside a
// JS string literal (quotes written \", the newline written as the two characters \n). Hint rows are not
// referenced by other rows, so the whole row can go; the row before keeps its own newline.
const FLIGHT_ROW = /(?<=^|\n)[0-9a-f]*:HL\["\/_next\/static\/(?:immutable\/)?media\/roboto_[^"]*"[^\]]*\]\n/g;
const FLIGHT_ROW_IN_SCRIPT = /(?<=\\n|\[1,")[0-9a-f]*:HL\[\\"\/_next\/static\/(?:immutable\/)?media\/roboto_[^"]*\\"[^\]]*\]\\n/g;

export const siteRobotoFlightRows = (text) => [...(text.match(FLIGHT_ROW) ?? []), ...(text.match(FLIGHT_ROW_IN_SCRIPT) ?? [])];
export const withoutSiteRobotoFlightRow = (text) => text.replace(FLIGHT_ROW, "").replace(FLIGHT_ROW_IN_SCRIPT, "");


/** The .rsc files that belong to one built HTML copy: <page>.rsc and everything under <page>.segments. */
export function flightFiles(htmlFile) {
  const found = new Set();
  const stems = [htmlFile.replace(/\.html$/, "")];
  stems.push(stems[0].replace(/\.prerender-fallback$/, ""));
  for (const stem of new Set(stems)) {
    if (existsSync(`${stem}.rsc`)) found.add(`${stem}.rsc`);
    const dir = `${stem}.segments`;
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".rsc")) found.add(join(entry.parentPath, entry.name));
    }
  }
  return [...found];
}

/** Applies (or, with check, verifies) the edit; returns the problems found. Never throws for a page. */
export function homeFontHints(cwd, { check = false } = {}) {
  const problems = [];
  const done = [];
  let records;
  try {
    ({ records } = resolveHtmlArtifacts(cwd));
  } catch (error) {
    return { problems: [error.message], done };
  }
  const byPath = new Map(records.map((record) => [record.pathname, record]));
  for (const pathname of [...PAGES, ...KEEPS]) {
    const record = byPath.get(pathname);
    if (!record) {
      problems.push(`${pathname}: no built HTML`);
      continue;
    }
    for (const file of record.files) {
      const name = `${pathname} (${relative(cwd, file).replaceAll("\\", "/")})`;
      const html = readFileSync(file, "utf8");
      const hints = siteRobotoHints(html).length;
      const rows = siteRobotoFlightRows(html).length;
      if (KEEPS.includes(pathname)) {
        if (hints !== 1) problems.push(`${name} should keep one site Roboto preload, has ${hints}`);
      } else if (check) {
        if (hints) problems.push(`${name} still preloads the site Roboto`);
        else if (rows) problems.push(`${name} still carries the site Roboto hint row in its inline Flight data`);
        else done.push(name);
      } else if (hints || rows) {
        writeFileSync(file, withoutSiteRobotoFlightRow(withoutSiteRobotoHint(html)));
        done.push(name);
      } else problems.push(`${name} had no site Roboto preload to remove`);
    }
    if (KEEPS.includes(pathname)) continue;
    // The Flight payloads of the page: the .rsc file and its .segments/*.rsc, next to each HTML copy.
    for (const file of record.files.flatMap(flightFiles)) {
      const name = `${pathname} (${relative(cwd, file).replaceAll("\\", "/")})`;
      const flight = readFileSync(file, "utf8");
      if (!siteRobotoFlightRows(flight).length) continue;
      if (check) problems.push(`${name} still carries the site Roboto hint row`);
      else {
        writeFileSync(file, withoutSiteRobotoFlightRow(flight));
        done.push(name);
      }
    }
  }
  return { problems, done };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes("--check");
  const { problems, done } = homeFontHints(process.cwd(), { check });
  if (done.length) console.log(`home-font-hints${check ? " --check" : ""}: ${check ? "no site Roboto preload in" : "removed the site Roboto preload from"} ${done.join(", ")}`);
  if (problems.length) {
    // The write step never fails a deploy: a hint left in place only costs the old load order. CI's --check
    // step is the gate that catches drift.
    console.error(`home-font-hints${check ? " --check" : ""}:\n- ${problems.join("\n- ")}`);
    if (check) process.exit(1);
  }
}
