import type { CSSProperties } from "react";
import type { Locale } from "@/lib/i18n";
import table from "@/lib/v52/cv-heights.json";

/**
 * The product sections that skip rendering below the first screen (content-visibility: auto, v52-pages.css), in page order.
 * Each reserves its own measured content-box height per page, locale and width point: lib/v52/cv-heights.json, written by
 * `node scripts/v52/cv-heights.mjs` against a production build. A 0 marks a point where the section always renders
 * (#p-flow at every width, #p-sim from 1024 px), so the CSS never reads a value there.
 */
export const CV_SECTIONS = ["p-flow", "p-sim", "p-overview", "p-who", "p-problem", "p-how", "p-does", "p-value", "p-team", "p-screens", "p-context", "buyer-answers", "final"] as const;

type Heights = Partial<Record<(typeof CV_SECTIONS)[number], number[]>>;
const pages = table.pages as Record<string, Partial<Record<Locale, Heights>>>;

/**
 * The product wrapper's style: `--cv-p-<section>-<i>: <n>px` for the i-th width point (1-based), which v52-pages.css picks
 * by media query, falling back to the median of the twelve products. Simplified Chinese shares the Traditional values
 * unless the table holds its own. Undefined for a page the table does not cover (the medians apply).
 */
export function cvHeightStyle(slug: string, locale: Locale): CSSProperties | undefined {
  const byLocale = pages[slug];
  const heights = byLocale?.[locale] ?? (locale === "zh-hans" ? byLocale?.["zh-hant"] : undefined);
  if (!heights) return undefined;
  const style: Record<string, string> = {};
  for (const [section, values] of Object.entries(heights)) {
    values.forEach((v, i) => { if (v > 0) style[`--cv-p-${section.replace(/^(?:p-|buyer-)/, "")}-${i + 1}`] = `${v}px`; });
  }
  return style as CSSProperties;
}
