/**
 * Typed content for the v5.2 home page, en, zh-Hant and zh-Hans (R9). content/v52/pages/home.json is the source of truth: the catalog
 * bodies were retired, so copy changes are made there. Each page is a content tree (lib/v52/pages/tree.ts);
 * tests/unit/r9-vocabulary.test.ts keeps it inside its closed vocabulary (lib/v52/pages/vocabulary.mjs)
 * and tests/unit/r9-golden.test.ts fingerprints the published output.
 * The locked C2 hero is kept element for element for public/hero-c2.js. The hero is React-rendered, so it
 * must hydrate before the script changes it: ChromeBehavior injects hero-c2.js from a useEffect, which
 * runs only after hydration commits.
 */
import data from "@/content/v52/pages/home.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const home = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

export function homeDetail(id: string, locale: Locale): TreeNode[] | null {
  return id === "home" ? (home.home[locale] ?? null) : null;
}
