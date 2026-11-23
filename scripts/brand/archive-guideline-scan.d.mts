export const SECTIONS: string[];
export function mainText(html: string): string;
export function isListing(pathname: string): boolean;
export function scanText(text: string, lang: "en" | "zh"): { rule: string; label: string; severity: "fix" | "review"; count: number; examples: string[]; fix: string }[];
