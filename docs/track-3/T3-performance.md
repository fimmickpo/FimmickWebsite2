# Track 3 · T3 — Performance and Core Web Vitals

**Objective:** protect the production performance margin after Tracks 0–2 without changing approved visual
content, hero media, language coverage or conversion behavior.

## Baseline (main `c9042f4`, 18 Dec 2026)

Measured from the production build's `/en` HTML script list, with gzip at level 9 for comparison:

| Measure | Before T3 |
| --- | ---: |
| Initial JS chunks on `/en` | 11 |
| Initial JS raw bytes | 638,982 B |
| Initial JS gzip bytes | 204,931 B |
| Shared chunk carrying lead-form/qualification code | 33,271 B raw / 14,173 B gzip |
| Shared chunk carrying CRM/CTA attribution helpers | 15,858 B raw / 5,796 B gzip |

The shared page chunk included lead-form copy (`weekday-morning`, `company_size`) and the form-submission
behavior on every page, including `/en`. That gave the homepage no structural guard against future form or
qualification additions creeping back into the shared bundle.

## T3.1 — Route-local lead-form enhancement

**Status:** Implemented on this branch; production build and browser checks pass locally.

- Moved the lead-form fetch/status/tracking/attribution handler out of `ChromeBehavior` into
  `components/v52/LeadFormBehavior.tsx`, loaded on demand by `components/v52/LeadFormMount.tsx` only when a
  lead form is rendered.
- `LeadFormMount` is mounted by `BookingForm` (`/contact`) and `ScanLeadForm` (`/scan`); the enhancement
  arrives as a 2,424 B raw / 1,239 B gzip async chunk instead of being part of the shared initial runtime.
- Lead-form copy and submission markers are no longer present in the initial `/en`, `/zh-hant` or `/zh-hans`
  JavaScript chunks.
- No-JavaScript behavior is unchanged: forms still post natively to `/api/contact` or `/api/scan` and use
  the existing status anchors; if the async enhancement chunk cannot load, native submission remains the
  fallback.

**Result:** `/en` initial JS is now 637,180 B raw / 204,305 B gzip (1,802 B raw / 626 B gzip less), the
shared chunk is down to 31,255 B raw / 13,350 B gzip, and the form-specific code is isolated to the pages
that use it.

## T3.2 — Regression guard

- Added `scripts/perf/assert-home-bundle.mjs` (`npm run perf:home-bundle`).
- It verifies the `/en`, `/zh-hant` and `/zh-hans` initial JS budgets (`650,000 B` raw / `210,000 B` gzip)
  and fails if lead-form markers (`form_started`, `lead_submitted`, `weekday-morning`, `company_size`)
  return to the shared initial bundle.
- CI runs the guard against the production build after the post-build gates.

## T3.3 — Shared UI client split

- Separate `V52ProductBody` from the home/catalogue media renderer. This removes the product-detail
  full-video player imports from the homepage while retaining server-rendered markup, the existing
  loop player and screen reveals.
- The homepage bundle guard also checks for the full video player exports. The existing media
  import and rendered HTML regression tests cover the route boundary.
- After T3.3, each locale homepage ships 11 initial JavaScript chunks, 632,588 B raw and
  202,913 B gzip. This removes another 4,592 B raw and 1,392 B gzip relative to T3.1/T3.2,
  or 6,394 B raw and 2,018 B gzip relative to the baseline. These are build-artifact sizes,
  not measured improvements in real-user loading time.
- The first PR run found the shared services CSS at 161 KiB against the existing 160 KiB
  rounded budget. Consolidate the product-section height aliases by breakpoint on the parent
  wrapper and resolve fallback heights at each section. This removes repeated selectors and
  fallback declarations while retaining the existing measured height table and all breakpoints.

## T3.4 — Production field check

- Confirmed the production alias serves `c9042f4` (`dpl_Goq5GEPiboqABmQgePgwo7LiaM39`).
  In the 50-minute window ending 02:27 UTC on 18 Dec 2026, the runtime logs contained one vitals
  observation (`/zh-hant/products/geo`, LCP 1,140 ms, CLS 0, FCP 1,140 ms, TTFB 24 ms).
  INP was absent. This is insufficient to establish a population p75.
- The existing RUM CLI now reports locale aggregates and per-metric sample counts. It labels
  measurements below the selected sample minimum as insufficient. Recheck the new production
  deployment after merge using `node scripts/monitoring/rum-summary.mjs logs.txt --min 5`.
- Keep the CI Lighthouse floor and tolerance unchanged. Review a longer production observation
  window before tightening the budget or claiming a field improvement.

## Guardrails

- Never hide or delay the approved hero, product, case or form markup to improve a lab score.
- Do not add a new third-party script, analytics SDK or font without the existing CSP/consent review.
- Every bundle split must preserve no-JavaScript fallbacks, keyboard behavior, analytics events and the
  existing form payload contract.
