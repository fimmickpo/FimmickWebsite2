# Analytics events

The site pushes interaction events to `window.dataLayer` for Google Tag Manager. GTM loads only in production builds (`SITE_ENV=production`) and only when `NEXT_PUBLIC_GTM_ID` is set; see `components/analytics/Gtm.tsx` and the release runbook (decision G2). The 8 Oct 2026 runbook recorded `GTM-55RBW4F` from the old site; the owner confirms the container at go-live. Nothing is sent from review builds, local builds or tests.

**Privacy rule (enforced in `lib/analytics.ts`):** properties are IDs only. A string containing `@` or longer than 80 characters is dropped, so no name, email address, phone number or free text can leave the page. Sample-example activity carries `sample: true` and must never be counted as a lead.

## The conversion

The conversion is **an accepted request**: `lead_submitted` with `form: call` from `/<locale>/contact#book` (`POST /api/contact`) or `form: scan` from the consultation form on `/<locale>/scan` (`POST /api/scan`). It fires only after the webhook accepts the request and the API returns `delivered: true`. A honeypot submission still shows the silent success message (`delivered: false`) but sends no lead and fires no `lead_submitted`. A visitor without JavaScript posts the form directly and fires no event.

Booking and scan CTAs send `cta_clicked` before navigation: `cta: book` for a booking button to `#book`, `cta: scan` for a `/scan` link, and `cta: contact` for any other contact link. `intent` is allowlisted to the enquiry intents (unknown values become `other`), while `placement` and `path` say where the click happened. The last CTA click is kept in `sessionStorage` (`fm_cta`) only when a production data layer exists and analytics consent allows storage, with those IDs and a 30-minute expiry but no personal data. `form_started`, `lead_submitted` and `lead_failed` copy it as `origin_cta`, `origin_placement`, `origin_path` and `origin_intent` only when the CTA matches that form's funnel (`scan` to scan; `book` or `contact` to the call form). A successful delivery clears it; withdrawing consent or expiry also clears it. This joins the page view, CTA click and accepted lead by origin; it stores no visitor ID.

The lead webhook separately receives the validated CTA origin, `landingPath` and the five allowlisted UTM IDs (`utmSource`, `utmMedium`, `utmCampaign`, `utmContent`, `utmTerm`), with empty strings when unavailable. They are stored only with analytics storage consent, are not pushed to `dataLayer`, and are validated again by the API; see [`docs/track-2/T2A-revenue-conversion.md`](track-2/T2A-revenue-conversion.md) for the CRM contract.

| `placement` | Where the booking button (or email link) sits |
| --- | --- |
| `header` | the header button, or the pinned button in the mobile menu |
| `hero` | the hero's primary call to action (home hero, product and page heroes) |
| `sticky_bar` | the sticky bar at the bottom of the screen on phones |
| `closing_band` | the closing "Book a 20-minute consultation" section at the end of a page |
| `footer` | the footer's email address |
| a section's heading id, or `page` | anywhere else in the page body (for example a product card or the contact page) |

A mail client opening is not a sent email, so this measures intent to write, not enquiries received. Count enquiries received from `business@fimmick.com` or from the configured lead webhook.

## Events

| Event | Fired when | Properties | Source |
| --- | --- | --- | --- |
| `outbound_clicked` | a link leaves the site | `kind` (`email`, `phone`, `link`), `host` (hostname for `link`, `""` otherwise), `placement` (table above) | `ClickTracker.tsx` |
| `cta_clicked` | a link to a contact or scan page is clicked | `cta` (`book`, `scan` or `contact`), `intent` (`general`, `event`, `configuration`, … or `other`), `placement`, `path` (the page containing the link) | `ClickTracker.tsx` |
| `form_started` | the first focus inside a lead form, or submission if focus was missed during loading | `form` (`scan` or `call`), `locale`, `path`, `preferred_time`, `source`, `industry`, `company_size`, `timeline` (empty at start), `origin_*` (matching CTA or empty) | `LeadFormBehavior.tsx` |
| `lead_submitted` | a lead form was accepted by the webhook | `form` (`scan` or `call`), `locale`, `path`, `preferred_time`, `source`, `industry`, `company_size`, `timeline` (allowlisted ID or `""`), `origin_*` (matching CTA or `""`) | `LeadFormBehavior.tsx` |
| `lead_failed` | the form was refused or could not be sent | the same fields as `lead_submitted`, plus `status` (HTTP status, `0` for a network error) | `LeadFormBehavior.tsx` |
| `locale_switched` | the language switch is used | `from`, `to` (`en`, `zh-hant`, `zh-hans`) | `ClickTracker.tsx` |
| `page_not_found` | the locale 404 renders | `path` (no query or hash, ≤ 80 characters), `referrer` (host, or `direct`) | `LocaleNotFound.tsx` |
| `example_opened` | an interactive example opens | `example`, `sample: true` | `ExampleViewer.tsx` |
| `example_exported` | a sample example is exported | `example`, `scenario`, `sample: true` | `Examples.tsx` |
| `video_started` / `video_completed` | the explainer film plays / ends | `video`, `locale` | `ExplainerPlayer.tsx` |
| `web_vitals` | the page is hidden and has measurements | `lcp`, `inp`, `cls` (numbers only), `path` (no query) | `FieldMonitor.tsx` |

The `enquiry_*` events belonged to the retired enquiry form and are no longer sent.

Lead-form optional properties are always present, using `""` when not applicable, so a GTM Data Layer
Variable cannot reuse `preferred_time`, `source`, `industry`, `company_size`, `timeline` or an `origin_*` value from an earlier event.
Those option IDs are checked against the published option lists in `lib/lead.ts`,
not merely against a character pattern.

Tests: `tests/e2e/analytics.spec.ts` (every event, CTA/lead origin, form options, and the no-personal-data rule) and `tests/unit/analytics-attribution.test.ts` (stored attribution validation).

## GTM setup (at go-live, by the container owner)

1. **Variables:** one Data Layer Variable per property above (`cta`, `placement`, `intent`, `path`, `form`, `locale`, `preferred_time`, `source`, `industry`, `company_size`, `timeline`, `origin_cta`, `origin_placement`, `origin_path`, `origin_intent`, `status`, `kind`, `host`, `video`, `from`, `to`, `referrer`, `example`, `scenario`).
2. **Triggers:** Custom Event triggers for `form_started`, `lead_submitted`, `lead_failed`, `cta_clicked`, `outbound_clicked`, `locale_switched`, `page_not_found`, `web_vitals`, `example_.*` and `video_.*`. Use a `lead_submitted` trigger for the conversion; if you report `call` and `scan` separately, use two triggers on `form` instead.
3. **Tags:** a GA4 Event tag per trigger, event name `{{Event}}`, parameters from the variables. Register `cta`, `placement`, `intent`, `path`, `form`, `locale`, `preferred_time`, `source`, `industry`, `company_size`, `timeline`, `origin_cta`, `origin_placement`, `origin_path`, `origin_intent`, `kind` and `host` as custom dimensions in GA4.
4. **Key event:** mark `lead_submitted` as the key event in GA4. Do not mark `form_started`, `cta_clicked` or `outbound_clicked` as key events: they measure intent, not received enquiries. Do not mark `example_*` or `video_*` as leads. Replace any old email-click (`contact_email_clicked`) key-event setup from the legacy container.
5. **Preview check:** on the production URL verify one container load and one page view per page; one `cta_clicked` per placement with `path`; one `form_started` on the first field focus; one `lead_submitted` with the matching `origin_*`, `path`, `form` and safe option IDs after a successful submission; `lead_failed` on an error; empty strings rather than previous-event values for inapplicable optional fields; and no email, phone, name, company or message text in the data layer. Check one call form and one scan form in EN, zh-Hant and zh-Hans.

## What to watch after launch

- **Conversions by origin:** `lead_submitted` by `form`, `origin_cta`, `origin_placement`, `origin_path` and locale. Compare the `cta_clicked` → `form_started` → `lead_submitted` funnel to see which pages and buttons earn their place.
- **Lead mix:** `source`, `industry`, `company_size`, `timeline` and `preferred_time` on `lead_submitted` to prioritise content and sales follow-up.
- **Form completion:** divide `lead_submitted` by `form_started` for each `form`, locale and CTA placement; compare the T2A.3 form after a full observation window before calling it an improvement.
- **Dead ends:** `page_not_found` by `path` and `referrer`. A path that keeps arriving from an external host is a candidate for a redirect (`lib/redirects.ts`).
- **Language:** `locale_switched` by `from` / `to`, to see whether visitors land in the wrong language.
- **Phone:** `outbound_clicked` with `kind: phone`, if the owner keeps the public number (runbook G8).
- **Field performance:** `web_vitals` by `path` and locale, reviewed with the field p75 reports in `docs/monitoring.md`.

Run the monthly revenue review using [`monthly-revenue-template.csv`](track-2/monthly-revenue-template.csv),
`node scripts/monitoring/revenue-report.mjs <file> --month=YYYY-MM`, and the
[CTA and landing-page decision log](track-2/CTA-LANDING-DECISION-LOG.md). The cadence and qualified-lead
definition are in [T2A4-reporting-cadence.md](track-2/T2A4-reporting-cadence.md).
