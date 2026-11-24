/**
 * Typed content for the v5.2 chrome: the header (with the mobile menu and sticky bar) and the
 * footer, per locale (R9). content/v52/pages/chrome.json is the source of truth: the catalog
 * bodies were retired, so copy changes are made there. Each page is a content tree (lib/v52/pages/tree.ts);
 * tests/unit/r9-vocabulary.test.ts keeps it inside its closed vocabulary (lib/v52/pages/vocabulary.mjs)
 * and tests/unit/r9-golden.test.ts fingerprints the published output.
 * The header has two slots, `lang` and `mm-lang`, for LocaleNav.
 */
import data from "@/content/v52/pages/chrome.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const chrome = data as unknown as Record<Locale, { header: TreeNode[]; footer: TreeNode[] }>;

export function chromeContent(locale: Locale): { header: TreeNode[]; footer: TreeNode[] } {
  return chrome[locale];
}
