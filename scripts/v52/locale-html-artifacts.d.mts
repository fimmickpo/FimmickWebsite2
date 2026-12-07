export class ArtifactError extends Error {
  constructor(message: string);
}

export const CHECKED_PAGES: readonly (readonly [string, string])[];

export type HtmlArtifactRecord = {
  pathname: string;
  role: "locale" | "error" | "other";
  file: string;
  files: string[];
};

export function resolveHtmlArtifacts(cwd: string): {
  mode: "legacy" | "adapter";
  localeCount: number;
  records: HtmlArtifactRecord[];
};

export function assertUnstampedLocaleNav(cwd: string): string[];

export function stampLocaleHrefs(cwd: string): {
  changed: number;
  localeCount: number;
  classified: number;
};

/** The language link for one locale on a locale-neutral path (rest), as the stamped nav writes it. */
export function switchHref(code: "en" | "zh-hant" | "zh-hans", rest: string): string;
