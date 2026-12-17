export const HEADERS: readonly string[];
export function parseCsv(text: string): string[][];
export function parseSamples(text: string): { samples: Record<string, string>[]; problems: string[] };
export function summariseVisibility(samples: Record<string, string>[]): {
  total: number;
  prompts: number;
  mentioned: number;
  cited: number;
  mentionRate: number;
  citationRate: number;
  byEngine: { value: string; samples: number; mentioned: number; cited: number; mentionRate: number; citationRate: number }[];
  byLocale: { value: string; samples: number; mentioned: number; cited: number; mentionRate: number; citationRate: number }[];
  topUrls: { value: string; count: number }[];
  topCompetitors: { value: string; count: number }[];
};
export function renderSummary(summary: ReturnType<typeof summariseVisibility>): string;
