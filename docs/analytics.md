# Analytics events

The site pushes interaction events to `window.dataLayer` for Google Tag Manager. GTM loads only in production builds (`SITE_ENV=production`) and only when `NEXT_PUBLIC_GTM_ID` is set; see `components/analytics/Gtm.tsx` and the release runbook (decision G2). The 8 Oct 2026 runbook recorded `GTM-55RBW4F` from the old site; the owner confirms the container at go-live. Nothing is sent from review builds, local builds or tests.

**Privacy rule (enforced in `lib/analytics.ts`):** properties are IDs only. A string containing `@` or longer than 80 characters is dropped, so no name, email address, phone number or free text can leave the page. Sample-example activity carries `sample: true` and must never be counted as a lead.

## The conversion

**Changed 21 Nov 2026 (audit fix 2).** Every "Book a 20-minute call" button now opens the on-site request form at `/<locale>/contact#book`, which posts to `/api/contact`. The conversion is **an accepted request**: `lead_submitted` with `form: call` (or `form: scan` for the scan page's form). It fires only after the webhook accepted the request. A booking button click is `cta_clicked` with `cta: book`, and its `placement` says which button earned it (table below). The email address is still a mailto link on the contact page and in the footer, and a click on it is still `outbound_clicked` with `kind: email`.

Before this change, every booking button was a `mailto:business@fimmick.com` link and the conversion was that email click (`outbound_clicked`, `kind: email`).

| `placement` | Where the booking button (or email link) sits |
| --- | --- |
| `header` | the header button, or the pinned button in the mobile menu |
| `hero` | the hero's primary call to action (home hero film, product and page heroes) |
| `sticky_bar` | the sticky bar at the bottom of the screen on phones |
| `closing_band` | the closing "Book a 20-minute call" section at the end of a page |
| `footer` | the footer's email address |
| a section's heading id, or `page` | anywhere else in the page body (for example a product card or the contact page) |

A mail client opening is not a sent email, so this measures intent to write, not enquiries received. Count enquiries received from the `business@fimmick.com` inbox.

The one exception is the scan-call request form on `/scan` (`POST /api/scan`, decided 21 Nov 2026). An accepted request pushes `lead_submitted` with `form: scan`; a refused or failed one pushes `lead_failed` with its HTTP `status`. Count `lead_submitted` as a received enquiry: the event fires only after the webhook accepted the request. A visitor without JavaScript posts the form directly and fires no event.

## Events

| Event | Fired when | Properties | Source |
| --- | --- | --- | --- |
| `outbound_clicked` | a link leaves the site | `kind` (`email`, `phone`, `link`), `host` (for `link` only), `placement` (table above) | `ClickTracker.tsx` |
| `cta_clicked` | a link to the contact page is clicked | `cta` (`book` for a booking button to `#book`, else `contact`), `intent` (`general`, `event`, `configuration`, … or `other`), `placement` | `ClickTracker.tsx` |
| `locale_switched` | the language switch is used | `from`, `to` (`en`, `zh-hant`, `zh-hans`) | `ClickTracker.tsx` |
| `lead_submitted` | a lead form was accepted: the /scan form by `/api/scan`, the contact booking form by `/api/contact` | `form` (`scan` or `call`), `locale` | `ChromeBehavior.tsx` |
| `lead_failed` | the form was refused or could not be sent | `form` (`scan`), `status` (HTTP status, `0` for a network error) | `ChromeBehavior.tsx` |
| `page_not_found` | the locale 404 renders | `path` (no query or hash, ≤ 80 characters), `referrer` (host, or `direct`) | `LocaleNotFound.tsx` |
| `example_opened` | an interactive example opens | `example`, `sample: true` | `ExampleViewer.tsx` |
| `example_exported` | a sample example is exported | `example`, `scenario`, `sample: true` | `Examples.tsx` |
| `video_started` / `video_completed` | the explainer film plays / ends | `video`, `locale` | `ExplainerPlayer.tsx` |

The `enquiry_*` events belonged to the retired enquiry form and are no longer sent.

Tests: `tests/e2e/analytics.spec.ts` (each event, every email placement, and the no-personal-data rule).

## GTM setup (at go-live, by the container owner)

1. **Variables:** one Data Layer Variable per property above (`dlv - kind`, `dlv - placement`, `dlv - intent`, `dlv - host`, `dlv - path`, …).
2. **Triggers:** one Custom Event trigger per event name (or one regex trigger `^(outbound_clicked|cta_clicked|locale_switched|page_not_found|example_.*|video_.*)$`). Add one more trigger for the conversion: Custom Event `outbound_clicked` where `dlv - kind` equals `email`.
3. **Tags:** a GA4 Event tag per trigger, event name `{{Event}}`, parameters from the variables. For the conversion trigger, a GA4 Event tag named `contact_email_clicked` with the `placement` parameter. Register `kind`, `placement`, `intent`, `host` and `path` as custom dimensions in GA4.
4. **Key event:** mark `contact_email_clicked` as the key event in GA4. Do not mark `example_*` (sample data), `cta_clicked` (a visit to the contact page, not a lead) or `outbound_clicked` itself (it also counts phone and external links).
5. Publish, then check in GTM Preview on the production URL that one click on each placement in the table sends exactly one `contact_email_clicked`, before announcing the launch.

## What to watch after launch

- **Conversions by placement:** `contact_email_clicked` by `placement`, to see which buttons earn their place (header vs hero vs sticky bar vs closing band).
- **Dead ends:** `page_not_found` by `path` and `referrer`. A path that keeps arriving from an external host is a candidate for a redirect (`lib/redirects.ts`).
- **Language:** `locale_switched` by `from` / `to`, to see whether visitors land in the wrong language.
- **Phone:** `outbound_clicked` with `kind: phone`, if the owner keeps the public number (runbook G8).
