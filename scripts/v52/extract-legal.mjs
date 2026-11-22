#!/usr/bin/env node
/**
 * R9 (catalog → components), legal pages: extract the v5.2 privacy, terms, cookies and data-deletion
 * bodies from content/v52/catalog.json into content/v52/pages/legal.json, rendered by
 * components/v52/pages/ContentTree.tsx (via V52Screen).
 *
 *   node scripts/v52/extract-legal.mjs           write content/v52/pages/legal.json
 *   node scripts/v52/extract-legal.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * Scope: en and zh-Hant for all four, plus the catalog's zh-Hans data-deletion override. The zh-Hans
 * privacy, terms and cookies pages are not catalog pages (app/[locale]/[legal] renders them from
 * content/legal.ts) and are left as they are.
 *
 * Each body becomes a content tree over the closed vocabulary below (rules in scripts/v52/content-tree.mjs).
 * Besides on-site links, legal text may link to the privacy mailbox and to aboutcookies.org, and nothing
 * else. tests/unit/r9-legal.test.ts proves the component renders the same document as the catalog for
 * every page and locale.
 */
import { join } from "node:path";
import { makeTreeParser, runFamily } from "./content-tree.mjs";

const root = join(import.meta.dirname, "../..");
export const LEGAL_IDS = ["privacy", "terms", "cookies", "data-deletion"];

/** Element → allowed classes (null: no class) and allowed attributes. */
export const ALLOWED = {
  div: { classes: ["legal-wrap", null], attrs: [] },
  article: { classes: [null], attrs: ["id", "lang", "data-source-file"] },
  section: { classes: [null], attrs: [] },
  h1: { classes: [null], attrs: ["lang"] },
  h2: { classes: [null], attrs: [] },
  p: { classes: [null], attrs: ["lang"] },
  ul: { classes: [null], attrs: [] },
  li: { classes: [null], attrs: [] },
  a: { classes: [null], attrs: ["href"] },
  strong: { classes: [null], attrs: [] },
};

export const parseLegal = makeTreeParser("legal", ALLOWED, { hrefs: [/^mailto:info@fimmick\.com$/, /^https:\/\/www\.aboutcookies\.org$/] });

if (import.meta.url === `file://${process.argv[1]}`) {
  await runFamily({ family: "legal", ids: LEGAL_IDS, parse: parseLegal, outPath: join(root, "content/v52/pages/legal.json"), catalogPath: join(root, "content/v52/catalog.json"), check: process.argv.includes("--check") });
}
