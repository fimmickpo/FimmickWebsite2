/**
 * Reads the deployable prerendered HTML before stamp-locale-hrefs.mjs runs.
 * Adapter builds are checked at their final fallback files. Plain builds keep
 * `.next/server/app`. Each desktop and mobile language nav must already
 * contain EN, 繁 and 简 pointing at the same route.
 */
import { ArtifactError, assertUnstampedLocaleNav } from "./locale-html-artifacts.mjs";

try {
  const failures = assertUnstampedLocaleNav(process.cwd());
  if (failures.length) {
    console.error("unstamped locale nav failed");
    for (const line of failures) console.error(line);
    process.exit(1);
  }
  console.log("unstamped locale nav passed for 12 pages (before stamp-locale-hrefs.mjs)");
} catch (error) {
  console.error(error instanceof ArtifactError ? error.message : error);
  process.exit(1);
}
