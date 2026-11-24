/**
 * Meaningful interaction events. Properties are IDs only — never names,
 * emails, phone numbers or free text. Sample-example activity is marked as
 * such so it is never counted as a lead.
 */
export type AnalyticsEvent =
  | "example_opened"
  | "example_exported"
  | "video_started"
  | "video_completed"
  // Post-launch measurement (docs/analytics.md): links that leave the site (the email click is the
  // conversion), calls to action that open the contact page, language changes, dead ends.
  | "cta_clicked"
  | "locale_switched"
  | "outbound_clicked"
  | "page_not_found"
  // The /scan call-request form (POST /api/scan): accepted, or not accepted (with the HTTP status).
  | "lead_submitted"
  | "lead_failed"
  // Field Core Web Vitals for the page view (components/analytics/FieldMonitor.tsx, R11): numbers only.
  | "web_vitals";

type Props = Record<string, string | number | boolean | undefined>;

export function track(event: AnalyticsEvent, props: Props = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  const clean: Props = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (typeof value === "string" && (value.includes("@") || value.length > 80)) continue;
    clean[key] = value;
  }
  w.dataLayer?.push({ event, ...clean });
}
