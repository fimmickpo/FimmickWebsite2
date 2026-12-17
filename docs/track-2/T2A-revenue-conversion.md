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

## Next

- **T2A.2 — CRM attribution:** carry the validated origin CTA, landing path and allowlisted UTM fields into the
  lead webhook payload after the owner confirms the CRM schema and privacy wording. Keep the values IDs only
  and bounded; do not forward free text or query strings.
- **T2A.3 — Funnel UX and qualification:** test clearer form labels, preferred-time options and optional
  qualification fields with copy, privacy and legal approval. Measure `form_started` to `lead_submitted`.
- **T2A.4 — Reporting cadence:** define a qualified lead in the CRM, review `lead_submitted` by origin
  placement/path/locale monthly, and maintain a decision log for CTA and landing-page experiments.

## Guardrails

- Analytics properties remain IDs only; no PII leaves the page.
- `lead_submitted` is the only conversion event; `cta_clicked` and `form_started` are intent signals.
- The GTM container owner must update the container and verify one event per action in Preview before launch.
