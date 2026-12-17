export const HEADERS: readonly string[];

export type RevenueRow = Record<string, string | number>;

export type RevenueMetrics = {
  formStarted: number;
  leadSubmitted: number;
  crmLeadsReceived: number;
  qualifiedLeads: number;
  completionRate: number;
  qualifiedRate: number;
};

export function parseRevenueCsv(text: string): { rows: RevenueRow[]; problems: string[] };

export function summariseRevenue(rows: RevenueRow[]): {
  months: string[];
  totals: RevenueMetrics;
  byFormLocale: RevenueRow[];
  byOrigin: RevenueRow[];
  byQualification: RevenueRow[];
};

export function renderReport(summary: ReturnType<typeof summariseRevenue>): string;
