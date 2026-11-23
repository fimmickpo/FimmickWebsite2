export const PAGES: string[];
export const KEEPS: string[];
export function siteRobotoHints(html: string): string[];
export function withoutSiteRobotoHint(html: string): string;
export function homeFontHints(cwd: string, options?: { check?: boolean }): { problems: string[]; done: string[] };
