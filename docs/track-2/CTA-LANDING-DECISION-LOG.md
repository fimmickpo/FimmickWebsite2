# CTA and landing-page decision log

Maintain one row per CTA, landing-page or form experiment. This file records hypotheses, windows and
decisions only: no names, emails, customer details, raw queries or confidential revenue figures. Keep the
monthly aggregate report in the approved internal reporting folder.

Use the monthly cadence and qualified-lead definition in
[`T2A4-reporting-cadence.md`](T2A4-reporting-cadence.md). Update a row after the full review window or in
the monthly review; do not close a row early on partial traffic.

**Decision values:** `proposed`, `running`, `keep`, `iterate`, `stop`, `hold`.

- Primary metric: `lead_submitted ÷ form_started` for the affected form, paired with CRM qualified-lead
  rate (`qualified_leads ÷ crm_leads_received`).
- Guardrails: spam/invalid lead share, `lead_failed` delivery, consent/no-JavaScript coverage, accessibility
  and approved claims.
- A segment under 30 form starts or 10 CRM-qualified leads is directional only; use `hold`.

| ID | Opened | Owner | Surface and hypothesis | Primary metric | Baseline | Review window | Guardrails | Decision | Evidence / next step |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DL-001 | 2026-12-18 | Revenue owner + Website | T2A.3 clearer labels, explicit HK time windows and optional company-size/timeline fields reduce form drop-off without lowering qualified share | `lead_submitted ÷ form_started` by form; CRM qualified rate | Pre-T2A.3 28-day window after GTM/CRM live | 28 days post-launch, then monthly | CRM qualified rate; spam/invalid share; consent/no-JS coverage; no PII in GA4 | `hold` — awaiting baseline and approval | [T2A-revenue-conversion.md](T2A-revenue-conversion.md); [T2A4-reporting-cadence.md](T2A4-reporting-cadence.md) |

