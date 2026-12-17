import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Noto Sans SC's @font-face rules (public/fonts/noto-sans-sc.css, written by scripts/build-noto-sc-subset.mjs),
 * read at build time and inlined in the head of the zh-Hans pages, comments and line breaks removed.
 */
export const notoScFaces = readFileSync(join(process.cwd(), "public/fonts/noto-sans-sc.css"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s*\n\s*/g, "");

/**
 * The "core" subsets (the Simplified characters of the home page and the chrome), read from the face rules
 * above so a re-subset keeps the paths in step. Not preloaded: the phase-5 audit recorded that preloading
 * Noto on zh-Hans competed with the hero and raised home LCP, so zh-Hans fetches these as the page draws.
 */
export const notoScCore = [...notoScFaces.matchAll(/url\("(\/fonts\/noto-sc\/noto-sans-sc-core-[0-9a-f]+\.woff2)"\)/g)].map((m) => m[1]);
