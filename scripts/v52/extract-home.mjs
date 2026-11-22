#!/usr/bin/env node
/**
 * R9 (catalog → components), the home page: extract the v5.2 home body (en, zh-Hant, zh-Hans) from
 * content/v52/catalog.json into content/v52/pages/home.json, rendered by ContentTree (via V52Screen).
 *
 *   node scripts/v52/extract-home.mjs           write content/v52/pages/home.json
 *   node scripts/v52/extract-home.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * The body goes through the public render pass and the home poster pass (lib/v52/public-pass.mjs, the
 * code the app runs), so the tree holds what is published. The locked C2 hero (canvas, circle, video,
 * copy, controls, ticks) is kept element for element: public/hero-c2.js drives it by id and class, and
 * the video keeps its muted / playsinline flags and data-poster-* / data-desktop / data-mobile sources.
 * Each body becomes a content tree over the closed vocabulary below (rules in scripts/v52/content-tree.mjs).
 * tests/unit/r9-home.test.ts proves the component renders the same document as the catalog per locale.
 */
import { join } from "node:path";
import { makeTreeParser, runFamily } from "./content-tree.mjs";
import { homePosterPass, publicPass } from "../../lib/v52/public-pass.mjs";

const root = join(import.meta.dirname, "../..");

/** Element → allowed classes (null: no class) and allowed attributes. */
export const ALLOWED = {
  a: { classes: ["btn btn-primary c2-call", "c2-scan", "card-title", "btn btn-secondary btn-sm", "who-card", "link-arrow", "link-arrow case-link", "btn btn-secondary btn-lg", "btn btn-primary btn-lg", "btn btn-secondary btn-ondark btn-lg", null], attrs: ["href", "id", "lang"] },
  article: { classes: ["job", "pcard", "pcard pcard-hub", "pcard pcard-concept", "ccard"], attrs: [] },
  b: { classes: [null], attrs: [] },
  br: { classes: [null], attrs: [] },
  button: { classes: ["c2-pause", "c2-skip"], attrs: ["type"] },
  canvas: { classes: [null], attrs: ["aria-hidden", "id"] },
  div: { classes: ["c2-copy", "c2-ctas", "c2-controls", "c2-ticks", "container", "sec-head", "jobs-grid", "cards c3", "pcard-top", "who-group", "who-grid who-grid-industry", "who-grid who-grid-team", "ccard-body", "case-top", "signoff", "partners-head", "sem-box", "sem-label", "ctas", null], attrs: ["aria-hidden", "aria-label", "hidden", "role"] },
  h1: { classes: [null], attrs: ["id"] },
  h2: { classes: [null], attrs: [] },
  h3: { classes: ["who-ghead", null], attrs: [] },
  i: { classes: [null], attrs: [] },
  p: { classes: ["c2-sub", "c2-disc", "c2-scene", "hub-label", "note", "partners-line", null], attrs: ["aria-hidden", "style"] },
  path: { classes: [null], attrs: ["d"] },
  section: { classes: ["hero c2-hero", "jobs", "industries", "partners", "seminar", "final", null], attrs: ["aria-labelledby", "data-lang", "id", "tabindex"] },
  span: { classes: ["c2-circle", "c2-rule", "c2-ai", "c2-scroll", "num", "eyebrow", "dd-icon", "who-t", "who-p", "meta", "basis", "tag tag-free", "ptag", null], attrs: ["aria-hidden", "id"] },
  svg: { classes: [null], attrs: ["viewBox", "fill", "stroke", "stroke-width", "aria-hidden"] },
  video: { classes: ["c2-video"], attrs: ["aria-hidden", "data-desktop", "data-mobile", "data-poster-desktop", "data-poster-mobile", "muted", "playsinline", "preload", "tabindex"] },
};

export const parseHome = makeTreeParser("home", ALLOWED);

if (import.meta.url === `file://${process.argv[1]}`) {
  await runFamily({ family: "home", ids: ["home"], parse: parseHome, pre: (html, locale) => homePosterPass(publicPass(html, locale)), outPath: join(root, "content/v52/pages/home.json"), catalogPath: join(root, "content/v52/catalog.json"), check: process.argv.includes("--check") });
}
