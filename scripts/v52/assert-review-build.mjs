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
if (Array.isArray(result)) {
  console.error(result.join("\n"));
  process.exit(2);
}
if (result.failures.length) {
  const shown = result.failures.slice(0, 20);
  console.error(`Review build indexability FAILED (${result.failures.length}):\n- ${shown.join("\n- ")}${result.failures.length > shown.length ? `\n- … ${result.failures.length - shown.length} more` : ""}`);
  process.exit(1);
}
console.log(`Review build is not indexable: robots disallow all crawling, X-Robots-Tag is set, ${result.pages} prerendered pages carry noindex.`);
