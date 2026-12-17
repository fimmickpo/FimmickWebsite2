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
  // Lead funnel events (docs/analytics.md): CTA click, form start, lead submission or failure.
  | "cta_clicked"
  | "form_started"
  | "locale_switched"
  | "outbound_clicked"
  | "page_not_found"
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
