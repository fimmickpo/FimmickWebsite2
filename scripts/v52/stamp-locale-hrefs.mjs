/**
 * Repeats the server-rendered language links on the HTML the build will serve.
 * A completed Vercel adapter build is stamped at `.next/output`, using the
 * public pathname from build metadata. A plain Next build stays on
 * `.next/server/app`. Changed files are read back and checked.
 * The browser does not replace the header. It only updates the existing anchors when a query, hash, or client navigation changes the URL.
 */
import { ArtifactError, stampLocaleHrefs } from "./locale-html-artifacts.mjs";

try {
  const result = stampLocaleHrefs(process.cwd());
  console.log(`stamped language links in ${result.changed} of ${result.localeCount} locale html files`);
  if (result.classified) console.log(`classified ${result.classified} non-locale html files`);
} catch (error) {
  console.error(error instanceof ArtifactError ? error.message : error);
  process.exit(1);
}
