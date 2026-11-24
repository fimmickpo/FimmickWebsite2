/**
 * Typed content for the v5.2 case detail pages (R9). content/v52/pages/cases.json is the source of truth: the
 * catalog bodies were retired, so copy changes are made there, in the shape the types below describe;
 * tests/unit/r9-golden.test.ts fingerprints the published output.
 */
import data from "@/content/v52/pages/cases.json";
import type { Locale } from "@/lib/i18n";

/** `book: true` is the booking form (/<locale>/contact#book); otherwise an on-site href. */
export type CaseCta = { label: string } & ({ book: true; href?: undefined } | { href: string; book?: undefined });

export type CaseBlock = { type: "p"; lead?: string; text: string } | { type: "ul"; items: string[] };

/** en / zh-Hant layout. */
export type CaseSourceContent = {
  layout: "source";
  source: string;
  title: string;
  note: string;
  sections: { heading: string; blocks: CaseBlock[] }[];
  cta: CaseCta;
  ctaNote?: string;
  back: { href: string; label: string };
};

/** zh-Hans override layout. */
export type CaseTessContent = {
  layout: "tess";
  title: string;
  sections: { heading: string; paragraphs: string[] }[];
  cta: CaseCta;
};

export type CaseDetailContent = CaseSourceContent | CaseTessContent;

const cases = data as unknown as Record<string, Partial<Record<Locale, CaseDetailContent>>>;

/** The migrated content for a catalog id such as "cases/property", or null when it is not migrated. */
export function caseDetail(id: string, locale: Locale): CaseDetailContent | null {
  if (!id.startsWith("cases/")) return null;
  return cases[id.slice("cases/".length)]?.[locale] ?? null;
}

export function migratedCaseSlugs(): string[] {
  return Object.keys(cases);
}
