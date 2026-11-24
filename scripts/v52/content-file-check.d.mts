export type Locale = "en" | "zh-hant" | "zh-hans";
export type Status = "exact" | "case" | "partial" | "missing" | "not-checked";

export interface Slot {
  locale: Locale;
  text: string;
  line: number;
}
export interface BannedTerm {
  text: string;
  line: number;
}
export interface Section {
  slug: string;
  title: string;
  strings: Slot[];
  banned: BannedTerm[];
}
export interface MapEntry {
  /** "present", "absent" or "skip" */
  check: string;
  pages: string[];
  chrome?: boolean;
}
export interface ContentFileMap {
  note?: string;
  sections: Record<string, MapEntry>;
}
export interface CatalogPage {
  title?: string;
  description?: string;
  main?: string;
}
/** The published site in the catalog's shape: each page's published HTML as `main` (siteFromBuild). */
export interface Catalog {
  pages: Record<string, { route?: string; en?: CatalogPage; "zh-hant"?: CatalogPage }>;
  hans?: Record<string, CatalogPage & Record<string, unknown>>;
  chrome: Record<Locale, string>;
}
export interface Row extends Slot {
  status: Status;
}
export interface BannedHit extends BannedTerm {
  locale: Locale;
  context: string;
}
export interface SectionResult {
  slug: string;
  unmapped?: boolean;
  check?: "present" | "absent";
  pages?: string[];
  chrome?: boolean;
  rows?: Row[];
  strings?: number;
  terms?: number;
  hits?: BannedHit[];
}
export interface VersionDiff {
  slug: string;
  added: Slot[];
  removed: Slot[];
  newSection: boolean;
  droppedSection: boolean;
}

export function columnLocale(header: string): Locale | null;
export function scriptOf(s: string): "en" | "zh";
export function cleanSlot(raw: string): string[];
export function sentences(text: string): string[];
export function parseContentFile(md: string): Section[];
export function htmlText(html: string): string;
export function normalise(s: string): string;
export function sectionText(catalog: Catalog, entry: Partial<MapEntry>): { text: Record<Locale, string>; hansChecked: boolean };
export function statusOf(text: string, haystack: string): Exclude<Status, "not-checked">;
export function checkContentFile(md: string, catalog: Catalog, map: ContentFileMap): { results: SectionResult[]; unused: string[] };
export function diffVersions(newMd: string, oldMd: string): VersionDiff[];
export function renderReport(result: { results: SectionResult[]; unused: string[] }, source: string): string;
export function renderDiff(diff: VersionDiff[], newSource: string, oldSource: string): string;
export function siteFromBuild(dir?: string): Catalog;
