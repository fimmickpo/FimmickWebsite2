#!/usr/bin/env node
/**
 * R9 (catalog → components), solution detail pages: extract the v5.2 solution bodies from
 * content/v52/catalog.json into content/v52/pages/solutions.json, rendered by
 * components/v52/pages/ContentTree.tsx (via V52Screen).
 *
 *   node scripts/v52/extract-solutions.mjs           write content/v52/pages/solutions.json
 *   node scripts/v52/extract-solutions.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * Two solutions, three layouts (the "cp" solution page in en/zh-Hant and the management zh-Hans
 * override, with service cards and product tags; and the property zh-Hans "tess" override). Each body
 * becomes a content tree over the closed vocabulary below (rules in scripts/v52/content-tree.mjs).
 * tests/unit/r9-solutions.test.ts proves the component renders the same document as the catalog for
 * every page and locale.
 */
import { join } from "node:path";
import { makeTreeParser, runFamily } from "./content-tree.mjs";

const root = join(import.meta.dirname, "../..");

/** Element → allowed classes (null: no class) and allowed attributes. */
export const ALLOWED = {
  section: { classes: ["sec cp", "cp-sec", "cp-sec hub-sec", "final cp-cta", "sec", "final"], attrs: ["aria-labelledby"] },
  div: { classes: ["container", "cp-hero", "ph cp-visual", "sc-three", "sc-col", "svc-grid pk-grid", "ptags", "ctas", "sec-head", "tess-body"], attrs: ["role", "aria-label"] },
  article: { classes: ["svc-card"], attrs: ["id"] },
  h1: { classes: ["scan-h1"], attrs: [] },
  h2: { classes: [null], attrs: ["id"] },
  h3: { classes: [null], attrs: ["lang"] },
  p: { classes: ["cp-client", "pk-p", "scn-pl", "svc-name", "svc-desc", "note", null], attrs: ["lang"] },
  span: { classes: ["eyebrow", "scn-label", null], attrs: ["id", "style"] },
  ul: { classes: ["svc-bul", "bul"], attrs: ["lang"] },
  li: { classes: [null], attrs: [] },
  a: { classes: ["link-arrow", "ptag", "btn btn-primary btn-lg", "btn btn-secondary btn-ondark btn-lg"], attrs: ["href", "lang"] },
  strong: { classes: [null], attrs: [] },
};

export const parseSolution = makeTreeParser("solutions", ALLOWED);

if (import.meta.url === `file://${process.argv[1]}`) {
  await runFamily({ family: "solutions", prefix: "solutions", parse: parseSolution, outPath: join(root, "content/v52/pages/solutions.json"), catalogPath: join(root, "content/v52/catalog.json"), check: process.argv.includes("--check") });
}
