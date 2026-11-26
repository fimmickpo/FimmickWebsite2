export const PLACEHOLDER: RegExp;
export const RETIRED: RegExp;
export function cjkShare(text: string): number;
export function structure(html: string): { rule: string; detail: string }[];
export function brokenLinks(html: string, known: Set<string>): string[];
