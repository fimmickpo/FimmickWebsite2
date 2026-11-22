/**
 * Typed content for the v5.2 home page (R9), en, zh-Hant and zh-Hans. The data is
 * content/v52/pages/home.json, extracted from the approved catalog (after the public render pass and
 * the home poster pass) by scripts/v52/extract-home.mjs, and kept in step with it by `--check` in the
 * unit tests until the catalog entry is retired. It is a content tree (lib/v52/pages/tree.ts); the
 * locked C2 hero is kept element for element for public/hero-c2.js. The hero is now React-rendered, so
 * it must hydrate before the script changes it: ChromeBehavior injects hero-c2.js from a useEffect,
 * which runs only after hydration commits (the e2e console-error check on /en and /zh-hant would
 * report a hydration mismatch).
 */
import data from "@/content/v52/pages/home.json";
import type { Locale } from "@/lib/i18n";
import type { TreeNode } from "@/lib/v52/pages/tree";

const home = data as unknown as Record<string, Partial<Record<Locale, TreeNode[]>>>;

export function homeDetail(id: string, locale: Locale): TreeNode[] | null {
  return id === "home" ? (home.home[locale] ?? null) : null;
}
