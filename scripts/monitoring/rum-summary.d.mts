export const THRESHOLDS: Record<"lcp" | "inp" | "cls" | "fcp" | "ttfb", [number, number]>;
export function p75(values: number[]): number | undefined;
export function rating(metric: keyof typeof THRESHOLDS, value: number | undefined): string;
export function readReports(text: string): Record<string, unknown>[];
export function summarise(reports: Record<string, unknown>[], min?: number): { rows: Record<string, unknown>[]; errors: { error: string; count: number; pages: string[] }[] };
