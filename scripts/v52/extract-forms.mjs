#!/usr/bin/env node
/**
 * R9 (catalog → components), the hubs with forms: extract the v5.2 scan and contact pages from
 * content/v52/catalog.json into content/v52/pages/forms.json, rendered by ContentTree with the form
 * components (components/v52/forms/ScanLeadForm.tsx, BookingForm.tsx) in their slots.
 *
 *   node scripts/v52/extract-forms.mjs           write content/v52/pages/forms.json
 *   node scripts/v52/extract-forms.mjs --check   exit 1 unless the committed file matches the catalog
 *
 * Each body goes through the public render pass (lib/v52/public-pass.mjs), then the approved static
 * draft is replaced by a slot: on /scan the draft call-request form (`scan-form`), on /contact the
 * approved "Book a 20-minute call" button pair (`booking-form`). The approved draft's exact labels are
 * still guarded: wireScanForm / wireContactForm (lib/v52) throw if they change, and
 * tests/unit/r9-forms.test.ts compares the component page with their output for every locale.
 */
import { join } from "node:path";
import { makeTreeParser, runFamily } from "./content-tree.mjs";
import { publicPass } from "../../lib/v52/public-pass.mjs";

const root = join(import.meta.dirname, "../..");
export const FORM_IDS = ["scan", "contact"];

const DRAFTS = [
  ["scan-form", /<form class="wl-form" data-static="true" onsubmit="return false">[\s\S]*?<\/form>/g],
  ["booking-form", /<section class="prod-sec" data-static="true" id="call">[\s\S]*?<\/section>/g],
];

/** Public pass, then each approved draft (exactly once per page that has it) → a slot marker. */
export function preForms(html, locale) {
  let out = publicPass(html, locale);
  let slots = 0;
  for (const [name, re] of DRAFTS) {
    const n = (out.match(re) ?? []).length;
    if (n > 1) throw new Error(`extract-forms: ${name} draft found ${n} times`);
    slots += n;
    out = out.replace(re, `<div data-slot="${name}"></div>`);
  }
  if (slots !== 1) throw new Error(`extract-forms: expected one form draft, found ${slots}`);
  return out;
}

/** Element → allowed classes (null: no class) and allowed attributes. */
export const ALLOWED = {
  a: { classes: ["btn btn-primary btn-lg", "btn btn-secondary", "link-arrow"], attrs: ["aria-disabled", "href", "role", "tabindex"] },
  b: { classes: [null], attrs: [] },
  button: { classes: ["btn btn-primary btn-lg"], attrs: ["disabled", "id", "type"] },
  div: { classes: ["contact-intents", "container", "field", "lead", "lead scan-widget", "sec-head", "source-copy", "tess-body", null], attrs: ["data-source", "id"] },
  h1: { classes: ["scan-h1"], attrs: [] },
  h2: { classes: [null], attrs: [] },
  input: { classes: [null], attrs: ["id", "placeholder", "type"] },
  label: { classes: [null], attrs: ["for"] },
  li: { classes: [null], attrs: [] },
  p: { classes: ["hint", "note", null], attrs: [] },
  section: { classes: ["final", "prod-sec", "sec"], attrs: [] },
  span: { classes: ["eyebrow"], attrs: [] },
  strong: { classes: [null], attrs: [] },
  ul: { classes: ["bul"], attrs: [] },
};

export const parseForms = makeTreeParser("forms", ALLOWED, { hrefs: [/^tel:\+85236225388$/], slots: ["scan-form", "booking-form"] });

if (import.meta.url === `file://${process.argv[1]}`) {
  await runFamily({ family: "forms", ids: FORM_IDS, parse: parseForms, pre: preForms, outPath: join(root, "content/v52/pages/forms.json"), catalogPath: join(root, "content/v52/catalog.json"), check: process.argv.includes("--check") });
}
