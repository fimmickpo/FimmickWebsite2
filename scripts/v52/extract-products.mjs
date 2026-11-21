#!/usr/bin/env node
/**
 * R9 (catalog → components), product detail pages: extract the v5.2 product bodies from
 * content/v52/catalog.json into content/v52/pages/products.json, rendered by
 * components/v52/pages/ProductDetail.tsx.
 *
 *   node scripts/v52/extract-products.mjs           write content/v52/pages/products.json
 *   node scripts/v52/extract-products.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * The six products have 17 distinct layouts across locales, so each body becomes a content tree over the
 * closed vocabulary below (scripts/v52/content-tree.mjs has the rules: strict parsing, FAQ blocks as
 * data, booking links as `book: true`). tests/unit/r9-products.test.ts proves the component renders the
 * same document as the catalog for every page and locale.
 */
import { join } from "node:path";
import { makeTreeParser, runFamily } from "./content-tree.mjs";

const root = join(import.meta.dirname, "../..");

/** Element → allowed classes (null: no class) and allowed attributes. */
export const ALLOWED = {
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

export const parseProduct = makeTreeParser("products", ALLOWED);

if (import.meta.url === `file://${process.argv[1]}`) {
  await runFamily({ family: "products", prefix: "products", parse: parseProduct, outPath: join(root, "content/v52/pages/products.json"), catalogPath: join(root, "content/v52/catalog.json"), check: process.argv.includes("--check") });
}
