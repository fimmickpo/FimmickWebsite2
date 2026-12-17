# Track 2 · T2A — Revenue & Conversion

**Objective:** know which pages, CTAs, campaigns and audiences create qualified enquiries, then improve the
funnel without adding unapproved claims or collecting personal data in analytics.

## T2A.1 — Conversion telemetry

**Status:** Implemented on this branch; local tests pass. GTM/GA4 container publication and production
Preview validation remain go-live steps.

- `cta_clicked` covers `book`, `scan` and `contact` links, with an allowlisted `intent`, `placement` and the
  source `path`. Unknown query intents become `other` and legacy aliases use the current intent contract.
- `form_started` fires once per form on its first field focus.
- `lead_submitted` fires only when the API confirms `delivered: true`. A honeypot submission keeps the silent
  success UI (`ok: true, delivered: false`) without sending a lead or firing a conversion.
- `lead_submitted` and `lead_failed` carry `form`, `locale`, `path`, `status`, allowlisted option IDs
  (`preferred_time`, `source`, `industry`) and the matching CTA origin (`origin_cta`, `origin_placement`,
  `origin_path`, `origin_intent`). No names, emails, phones, companies, messages or query strings are passed.
  Inapplicable optional fields are sent as `""` so GTM cannot reuse a value from an earlier event.
- The last CTA context is stored in `sessionStorage` under `fm_cta` only when a production data layer exists and
  analytics consent is granted. It expires after 30 minutes, matches only its own form funnel, and is cleared
  after a successful lead, expiry or withdrawal of consent. See [`docs/analytics.md`](../analytics.md) for the
  event table and GTM container setup.

## T2A.2 — CRM attribution

**Status:** Implemented on this branch; local tests pass. The payload contract is ready for the owner's CRM
field mapping and privacy-wording confirmation before campaign attribution is relied on in production.

- Both lead webhooks now carry the validated fields `originCta`, `originPlacement`, `originPath`,
  `originIntent`, `landingPath`, `utmSource`, `utmMedium`, `utmCampaign`, `utmContent` and `utmTerm`. Every
  field is an empty string when unavailable, so the schema stays stable for CRM mapping.
- `landingPath` is the first locale-prefixed site path in the tab (no query, hash, userinfo or control
  characters; bounded to 100 characters). Only the five allowlisted query parameters `utm_source`,
  `utm_medium`, `utm_campaign`, `utm_content` and `utm_term` are read. Their values are lowercased and limited
  to `[a-z0-9][a-z0-9_-]{0,39}`; free text, email addresses, URLs and unknown parameters are discarded. No raw
  query string is stored or forwarded.
- Browser storage is split by purpose. `fm_landing` keeps the first landing/UTM IDs for the tab and
  `fm_lead_origin` keeps the latest CTA origin with the same 30-minute expiry and same-funnel rule as
  analytics. Both require analytics storage consent (`defaultAnalyticsStorage(document.cookie) === "granted"`);
  denial clears them, and a delivered lead clears `fm_lead_origin` while keeping the session's landing/UTM
  context. These CRM fields work without GTM because they do not depend on `window.dataLayer`.
- With JavaScript, the form submit appends `origin_cta`, `origin_placement`, `origin_path`, `origin_intent`,
  `landing_path`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` and `utm_term` to the request body.
  Without JavaScript those fields are absent and the server stores empty strings. The API revalidates every
  value in `lib/lead-attribution.ts`: an invalid value or an origin from the other funnel is dropped, never
  treated as a form error.
- The legal/privacy copy has not been changed here. The owner and legal reviewer must confirm the CRM field
  mapping and any privacy/cookie wording update before launch.

## T2A.3 — Funnel UX and qualification

**Status:** Implemented on this branch; local tests pass. Copy, privacy and legal approval remain required
before the new wording and optional qualification fields are treated as approved for launch.

- Both forms use clearer field labels in EN, zh-Hant and zh-Hans: `Full name`, `Company name`,
  `Company website`, `How did you hear about FIMMICK?`, `I was referred by a FIMMICK partner`,
  `Phone or WhatsApp (optional)`, and `What would you like to cover in the 20-minute consultation? (optional)`.
  Preferred-time labels now state the Hong Kong windows: weekday morning 09:00–12:00 HKT, weekday afternoon
  12:00–18:00 HKT, or any time in HKT. Option values are unchanged.
- Both forms add two optional selects: **Company size** (`1-50`, `51-200`, `201-1000`, `1001-plus`) and
  **When are you looking to start?** (`exploring`, `within-3-months`, `within-6-months`, `not-sure`). Empty
  remains the default; the API rejects unknown non-empty values, and the CRM payload carries the IDs as
  `companySize` and `timeline`.
- `lead_submitted` and `lead_failed` analytics events carry the allowlisted IDs as `company_size` and
  `timeline`. `form_started` sends both as empty strings, keeping the GTM clear-field rule. This supports
  comparing completed submissions with form starts by form, locale, CTA placement/path and qualification.
- Measure the funnel as `lead_submitted ÷ form_started` for the same form and period. In GA4 Explore, segment
  by `form`, `locale`, `origin_placement`, `origin_path`, `source`, `company_size` and `timeline`; compare
  equal-length windows (default 28 days) and record event counts before calling a change an improvement.
  Pair the rate with the CRM's manual qualified-lead review; do not count `cta_clicked` or `form_started`
  as conversions.
- Review the pending strings in `NEW_BOOKING_COPY_FOR_APPROVAL`, `NEW_COPY_FOR_APPROVAL` and
  `NEW_QUALIFICATION_COPY_FOR_APPROVAL`. Privacy/legal must confirm that the optional qualification fields
  and the T2A.2 landing/UTM fields are reflected in the privacy/cookie wording before launch; this change
  does not edit the legal copy.

## T2A.4 — Reporting cadence

**Status:** Protocol, templates, offline report tool and decision log added; the first real monthly report
awaits live GA4 events and CRM qualification statuses.

- A qualified lead is defined in the CRM, not by the website: a real business contact with a relevant need
  and an actionable next step, marked with `lead_status`, `qualified_at`, `disqualified_reason` and an
  internal owner. The full definition and cohort rule are in
  [`T2A4-reporting-cadence.md`](T2A4-reporting-cadence.md).
- The analytics/report owner, CRM/sales owner and website/UX owner run the monthly review during the first
  three business days after month-end. The review covers delivery quality, `form_started` →
  `lead_submitted`, CRM qualified-lead rate, optional qualification mix and open decisions.
- Copy [`monthly-revenue-template.csv`](monthly-revenue-template.csv), fill aggregate counts from GA4 and
  the CRM, then run `node scripts/monitoring/revenue-report.mjs path/to/monthly.csv --month=YYYY-MM`. The
  tool validates the allowlisted dimensions and prints totals and breakdowns by form/locale, CTA origin and
  landing path, and optional qualification.
- Record every CTA or landing-page experiment in [`CTA-LANDING-DECISION-LOG.md`](CTA-LANDING-DECISION-LOG.md)
  with its hypothesis, baseline, 28-day window, guardrails and `keep` / `iterate` / `stop` / `hold`
  decision. No PII or raw CRM exports belong in the repository or GA4.
- `crm_leads_received` is the source of truth for delivered leads: no-JavaScript and consent-denied leads
  may be absent from GA4. Do not present `qualified_leads ÷ lead_submitted` as total business conversion.

## Operational follow-ups

- Confirm the CRM field mapping and privacy wording for T2A.2 attribution and T2A.3 qualification fields.
- Approve the pending copy/privacy/legal wording before launch.
- Publish the GTM container, run the first monthly review and record the first real decision-log outcomes.

## Guardrails

- Analytics properties remain IDs only; no PII leaves the page.
- `lead_submitted` is the only conversion event; `cta_clicked` and `form_started` are intent signals.
- The GTM container owner must update the container and verify one event per action in Preview before launch.
