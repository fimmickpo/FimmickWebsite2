#!/usr/bin/env node
/**
 * R9 (catalog → components), hub pages: extract the v5.2 products, services, cases, solutions, about,
 * partners, seminars and ai-transformation hubs from content/v52/catalog.json into
 * content/v52/pages/hubs.json, rendered by components/v52/pages/ContentTree.tsx (via V52Screen).
 *
 *   node scripts/v52/extract-hubs.mjs           write content/v52/pages/hubs.json
 *   node scripts/v52/extract-hubs.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * Unlike the detail families, the hubs carry markup the public render pass removes (status pills, hold
 * chips, sample sections, overview feature lists, the Concept group label), so each body goes through
 * that pass first (lib/v52/public-pass.mjs, the same code the app runs) and the tree holds only what is
 * published. The scan and contact hubs are not here: their forms are wired at render time
 * (lib/v52/scan-form.ts, lib/v52/booking.ts) and become form components separately.
 *
 * Each body becomes a content tree over the closed vocabulary below (rules in scripts/v52/content-tree.mjs).
 * tests/unit/r9-hubs.test.ts proves the component renders the same document as the catalog for every
 * page and locale.
 */
import { join } from "node:path";
import { makeTreeParser, runFamily } from "./content-tree.mjs";
import { publicPass } from "../../lib/v52/public-pass.mjs";

const root = join(import.meta.dirname, "../..");
export const HUB_IDS = ["products", "services", "cases", "solutions", "about", "partners", "seminars", "ai-transformation"];

/** Element → allowed classes (null: no class) and allowed attributes. */
export const ALLOWED = {
  a: { classes: ["btn btn-primary", "btn btn-primary btn-lg", "btn btn-secondary", "btn btn-secondary btn-lg", "btn btn-secondary btn-ondark btn-lg", "btn btn-secondary btn-sm", "card-title", "link-arrow", "link-arrow case-link", "link-arrow scenario-expansion-link", "ptag", null], attrs: ["aria-label", "href", "id", "lang"] },
  article: { classes: ["ccard", "ccard scn-card", "pcard", "pcard pcard-concept", "pcard pcard-hub", "scenario-public", "svc-card", null], attrs: ["id"] },
  b: { classes: [null], attrs: [] },
  button: { classes: ["fchip"], attrs: ["aria-pressed", "disabled", "type"] },
  div: { classes: ["ads-support", "cards c3", "cards c3 product-job-grid", "cards c3 scn-grid scn-grid-industry", "cards c3 scn-grid scn-grid-team", "case-top", "ccard-body", "container", "container hero-grid", "ctas", "detail-wrap", "filter", "filters", "hero-ctas", "lead", "pcard-top", "ph hero-visual", "ph scn-ph", "prod-group", "ptags", "scenario-expansions-t789u", "scn-group", "sec-head", "service-cta", "signoff", "stripe", "svc-grid", "tess-body", null], attrs: ["aria-hidden", "aria-label", "id", "role"] },
  h1: { classes: ["scan-h1", null], attrs: [] },
  h2: { classes: ["who-ghead", null], attrs: ["id", "lang"] },
  h3: { classes: [null], attrs: ["lang"] },
  li: { classes: [null], attrs: [] },
  p: { classes: ["brandline-hero", "eyebrow", "hub-label", "lede", "note", "scenario-scope", "scn-pl", "service-scope-note", "sl-correction-pending", "svc-contact", "svc-desc", "svc-gen", "svc-name", "workspace-boundary", null], attrs: ["lang"] },
  section: { classes: ["final", "hero", "prod-sec", "scenario-expansion", "sec", "svc-group"], attrs: ["data-scenario", "id"] },
  span: { classes: ["basis", "dd-icon", "eyebrow", "flbl", "meta", "ptag", "svc-num", null], attrs: ["aria-hidden"] },
  strong: { classes: [null], attrs: [] },
  ul: { classes: ["bul", "case-list", "svc-bul", null], attrs: ["lang"] },
};

export const parseHub = makeTreeParser("hubs", ALLOWED, { hrefs: [/^tel:\+85236225388$/, /^#scenario-copy-[a-z]+$/] });

if (import.meta.url === `file://${process.argv[1]}`) {
  await runFamily({ family: "hubs", ids: HUB_IDS, parse: parseHub, pre: publicPass, outPath: join(root, "content/v52/pages/hubs.json"), catalogPath: join(root, "content/v52/catalog.json"), check: process.argv.includes("--check") });
}
