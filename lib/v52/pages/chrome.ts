/**
 * Typed content for the v5.2 chrome (R9): the header (with the mobile menu and sticky bar) and the
 * footer, per locale. The data is content/v52/pages/chrome.json, extracted from the catalog `chrome` by
 * scripts/v52/extract-chrome.mjs (kept in step by `--check` in the unit tests). Both are content trees
 * (lib/v52/pages/tree.ts); the header has two slots, `lang` and `mm-lang`, for LocaleNav.
 */
import data from "@/content/v52/pages/chrome.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const chrome = data as unknown as Record<Locale, { header: TreeNode[]; footer: TreeNode[] }>;

export function chromeContent(locale: Locale): { header: TreeNode[]; footer: TreeNode[] } {
  return chrome[locale];
}
