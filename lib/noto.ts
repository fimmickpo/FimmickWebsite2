import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Noto Sans TC's @font-face rules (public/fonts/noto-sans-tc.css, written by scripts/build-noto-subset.mjs),
 * read at build time and inlined in the head of the Chinese pages, comments and line breaks removed
 * (about 25 KB, 8 KB gzipped).
 */
export const notoFaces = readFileSync(join(process.cwd(), "public/fonts/noto-sans-tc.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "");

/**
 * The two "core" subsets (the most common Traditional characters), preloaded on the zh-Hant home page. Phase 5 audit
 * (8 Dec 2026): without a preload the browser only asks for them after its first style pass, they
 * arrived at about 1.45 s on a slow phone, and the swap then re-laid out the whole page in one
 * 600–650 ms frame. With the preload, zh-Hant home TBT fell from 441 to 88 ms (5-run lab medians).
 * The paths come from the face rules above, so a re-subset keeps them in step.
 */
export const notoCore = [...notoFaces.matchAll(/url\("(\/fonts\/noto-site\/noto-sans-tc-core-[0-9a-f]+\.woff2)"\)/g)].map((m) => m[1]);
