#!/usr/bin/env node
/**
 * Review-build indexability assertion.
 *
 * A review build (SITE_ENV unset) must be noindex: robots.txt disallows /,
 * the header manifest sends X-Robots-Tag, and prerendered pages carry a
 * noindex robots meta. This is the opposite of
 * scripts/award-2/assert-production-build.mjs, which must keep failing on
 * this output. Do not point a production release check at this script.
 */
import { checkReviewIndexability } from "./cp1-lib.mjs";

const result = checkReviewIndexability();
if (result.failures.length || !result.pages) {
  const lines = result.failures.length ? result.failures : ["review build covered 0 pages"];
  console.error(`Review build indexability FAILED (${lines.length}):`);
  for (const line of lines) console.error(`- ${line}`);
  process.exit(1);
}
console.log(`Review build is not indexable: robots disallow all crawling, X-Robots-Tag is set, ${result.pages} prerendered pages carry noindex.`);
