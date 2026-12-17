import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HEADERS, parseRevenueCsv, renderReport, summariseRevenue } from "../../scripts/monitoring/revenue-report.mjs";

const row = (overrides: Record<string, string> = {}) => ({
  month: "2026-12",
  form: "call",
  locale: "en",
  origin_cta: "book",
  origin_placement: "hero",
  origin_path: "/en/products/geo",
  source: "search",
  company_size: "51-200",
  timeline: "within-3-months",
  form_started: "40",
  lead_submitted: "10",
  crm_leads_received: "9",
  qualified_leads: "4",
  ...overrides,
});

const csv = (...rows: Record<string, string>[]) =>
  [HEADERS.join(","), ...rows.map((entry) => HEADERS.map((header) => `"${entry[header].replace(/"/g, '""')}"`).join(","))].join("\n");

describe("monthly revenue report", () => {
  it("keeps the CSV template aligned with the parser", () => {
    expect(readFileSync("docs/track-2/monthly-revenue-template.csv", "utf8").trim()).toBe(HEADERS.join(","));
  });

  it("summarises form starts, submitted leads and CRM qualification by origin", () => {
    const { rows, problems } = parseRevenueCsv(
      csv(
        row(),
        row({
          form: "scan",
          origin_cta: "scan",
          origin_placement: "page",
          origin_path: "/en/scan",
          company_size: "201-1000",
          timeline: "within-6-months",
          form_started: "20",
          lead_submitted: "5",
          crm_leads_received: "6",
          qualified_leads: "2",
        }),
      ),
    );
    expect(problems).toEqual([]);
    const summary = summariseRevenue(rows);
    expect(summary.totals).toEqual({
      formStarted: 60,
      leadSubmitted: 15,
      crmLeadsReceived: 15,
      qualifiedLeads: 6,
      completionRate: 25,
      qualifiedRate: 40,
    });
    expect(summary.byFormLocale).toHaveLength(2);
    expect(summary.byOrigin.find((entry) => entry.origin_path === "/en/products/geo")).toMatchObject({
      form: "call",
      formStarted: 40,
      leadSubmitted: 10,
      completionRate: 25,
    });
    const report = renderReport(summary);
    expect(report).toContain("| 2026-12 | call | en | book | hero | /en/products/geo | 40 | 10 | 9 | 4 |");
    expect(report).toContain("Submitted leads (GA4): 15 (25% of starts)");
    expect(report).toContain("Qualified leads (CRM): 6 (40% of CRM leads received)");
  });

  it("rejects malformed rows and qualification counts above received leads", () => {
    const { problems } = parseRevenueCsv(
      csv(
        row({
          month: "2026-13",
          form: "email",
          locale: "fr",
          origin_cta: "other",
          origin_placement: "Hero!",
          origin_path: "/en/scan?utm_source=x",
          source: "tiktok",
          company_size: "999",
          timeline: "next week",
          form_started: "-1",
          qualified_leads: "12",
        }),
      ),
    );
    const joined = problems.join("\n");
    for (const expected of [
      "month must be YYYY-MM",
      "form must be call or scan",
      "locale must be en",
      "origin_cta must be",
      "origin_placement must be an ID",
      "origin_path must be a site path",
      "unknown source",
      "unknown company_size",
      "unknown timeline",
      "form_started must be a non-negative integer",
      "qualified_leads cannot exceed crm_leads_received",
    ]) {
      expect(joined).toContain(expected);
    }
  });

  it("rejects duplicate segments", () => {
    expect(parseRevenueCsv(csv(row(), row())).problems.join("\n")).toMatch(/duplicate segment/);
  });
});
