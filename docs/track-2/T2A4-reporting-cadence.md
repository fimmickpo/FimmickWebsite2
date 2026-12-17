# Track 2 · T2A.4 — Monthly reporting cadence

**Status:** Protocol, templates, offline report tool and decision log added. The first real monthly report
awaits live GA4 events and CRM qualification statuses; no production figures have been invented here.

## Qualified lead definition (CRM)

The website does not decide whether a lead is qualified. An authorised FIMMICK CRM/sales owner records
the status on the CRM lead record and reviews it at month-end.

Mark a delivered lead **qualified** only when all three conditions are true:

1. **Real business contact:** a verifiable work email or company/contact record, not spam, a duplicate, a
   test, a vendor/competitor, or a personal-only enquiry.
2. **Relevant need:** the contact describes a business need that FIMMICK's products or services could
   address.
3. **Actionable next step:** the contact agrees to a 20-minute consultation or asks for a scoping next
   step. A one-off support question is not qualified by itself.

Budget, decision authority and timing do not have to be confirmed at first contact; record them separately
in the CRM when known. A lead with no reply is `unresponsive` after at least two documented contact
attempts, not qualified.

### CRM fields

Use the CRM's native names if they differ, but map them to these reportable values before launch:

| Field | Values / rule |
| --- | --- |
| `lead_status` | `new`, `working`, `qualified`, `disqualified`, `unresponsive` |
| `qualified_at` | Date the status became `qualified`; blank otherwise |
| `disqualified_reason` | `spam`, `duplicate`, `vendor_or_competitor`, `outside_scope`, `no_contact`, `consent_withdrawn`, `other` |
| `lead_owner` | Internal FIMMICK owner; never put contact details in reports or this repository |

Count leads by the month they were **received**, with `qualified_leads` reflecting the status of that
cohort as of the month-end cut-off. Record the cut-off date in the monthly review so qualifications that
arrive later can be understood.

Do not copy names, emails, phones, company names or free-text messages into this repository, GA4, the
aggregate CSV or the decision log. Contact details stay in the CRM; reports contain counts only.

## Monthly cadence

Run the review during the **first three business days** after month-end.

| Role | Responsibility |
| --- | --- |
| Analytics / report owner | Export GA4 event counts, complete the aggregate CSV, run the report tool, flag missing or anomalous data |
| CRM / sales owner | Keep `lead_status` current, supply cohort counts of delivered and qualified leads, apply the definition consistently |
| Website / UX owner | Bring open CTA and landing-page hypotheses, implement agreed changes, provide release dates |
| Approver | Confirm copy, privacy, consent and claim changes before they ship |

### Monthly workflow

1. **Export GA4 counts:** `form_started` and `lead_submitted` for the month by `form`, `locale`,
   `origin_cta`, `origin_placement`, `origin_path`, `source`, `company_size` and `timeline`.
2. **Export CRM counts:** delivered leads, qualified leads and disqualified reasons for the same segments
   (leave a segment blank where the CRM does not have it; never invent attribution).
3. **Fill the template:** copy [`monthly-revenue-template.csv`](monthly-revenue-template.csv), add one row
   per segment, and check that every row is aggregate counts only.
4. **Run the report:**

   ```powershell
   node scripts/monitoring/revenue-report.mjs path/to/monthly.csv --month=2026-12
   ```

5. **Review and decide:** compare the month with the prior equal-length window and update
   [`CTA-LANDING-DECISION-LOG.md`](CTA-LANDING-DECISION-LOG.md) for every open hypothesis.
6. **Keep evidence internal:** keep the source CSV/output in the approved internal reporting folder;
   link only to the decision ID in this repository. Do not commit raw CRM exports.

## What the monthly review covers

1. **Delivery and data quality:** CRM leads received vs GA4 `lead_submitted`, missing attribution,
   `lead_failed`, honeypot/spam anomalies, consent/no-JavaScript gaps.
2. **Web funnel:** `form_started` → `lead_submitted`; completion rate = `lead_submitted ÷ form_started`
   (percent, one decimal), split by `form`, `locale`, `origin_cta`, `origin_placement` and `origin_path`.
3. **Qualified leads:** `qualified_leads ÷ crm_leads_received` for the cohort, disqualified reasons and
   any definition ambiguity found during review.
4. **Optional qualification mix:** company size, timeline and declared source to check lead relevance and
   follow-up priority.
5. **Open decisions:** review every `running` decision-log row against its baseline, window and
   guardrails, then set the next owner/date.

`lead_submitted` is a consented JavaScript GA4 event. No-JavaScript submissions and visitors who decline
analytics storage can appear in the CRM but not in GA4, so `crm_leads_received` is the source of truth for
delivered leads and `qualified_leads ÷ crm_leads_received` is the primary business denominator. Do not
present `qualified_leads ÷ lead_submitted` as total business conversion.

## Decision rules

- **Primary success signal:** more qualified leads or a higher `qualified_leads ÷ crm_leads_received` rate
  with no drop in `lead_submitted ÷ form_started` or delivery reliability.
- **Guardrails:** no regression in spam/invalid share, `lead_failed` delivery, consent/privacy compliance,
  accessibility, or claims approval. A guardrail breach pauses rollout even if submissions rise.
- **Windows:** use a full 28-day post-change window against an equal-length pre-change window, aligned to
  business weekdays and excluding known outages. Do not call a result from partial data.
- **Sample rule:** treat fewer than 30 form starts per segment, or fewer than 10 CRM-qualified leads in
  the compared cohorts, as directional only; record `hold` rather than a roll-out/rollback decision.
- **Decision values:** `keep`, `iterate`, `stop`, or `hold`. Record the reason, owner and next review date
  in the decision log. Reopen a stopped experiment under a new ID only if the hypothesis changes.
- **Attribution limits:** the last CTA click expires after 30 minutes, landing/UTM defaults to the first
  valid tab landing, no-JavaScript fields are blank, and consent-denied visitors are not stored. Treat
  missing attribution as missing, not as a channel.

## Monthly report summary template

Use the report tool's markdown output, then add this short header to the internal monthly note:

```markdown
## Monthly revenue and lead review — YYYY-MM

- Report owner:
- CRM cut-off date:
- Sources: GA4 export (date), CRM aggregate export (date)
- Qualified-lead definition checked with CRM owner: yes/no
- Totals: __ form starts, __ submitted (CRM received __), __ qualified (__%)
- Data-quality notes: missing attribution, consent/no-JS gap, delivery failures, definition changes
- Decisions updated: DL-001 …, DL-002 …
- Actions: owner / action / due date
```

## Pre-launch requirements

- [ ] GTM publishes `form_started` and `lead_submitted` (key event) and the custom dimensions in
  [`docs/analytics.md`](../analytics.md).
- [ ] CRM owner confirms field names, `lead_status` values and who updates them each month.
- [ ] Privacy/legal confirms the T2A.2 attribution and T2A.3 optional qualification wording.
- [ ] The analytics/report owner dry-runs `revenue-report.mjs` with a non-production sample and records the
  first live review date.

