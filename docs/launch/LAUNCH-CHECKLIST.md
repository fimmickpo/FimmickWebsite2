# Launch Checklist — FIMMICK Website (Option A layout + Phase 2A GEO scan)

**Scope:** Launch the website with `/scan` offering a **free, stateless GEO readiness scan** (`POST /api/geo-scan`) and the optional 20-minute consultation request form below it (`POST /api/scan`). Advertise only what ships: up to 20 checks of a public website's homepage and public files, a point-in-time score, grade and prioritised fixes shown inline, expandable check details, and browser Print / Save as PDF. No account, signup, saved history, share link, emailed report or citation/ranking guarantee.

**Launch rule:** Every box is ticked with an owner and evidence before DNS/indexing cutover. Do not promote a review/noindex build.

**Current state (19 Dec 2026 HKT):** `main` is at `e5fe5d0` (PR #166, GEO copy review) and this project's production alias `https://fimmick-website2-orcin.vercel.app` serves it (production deployment `fimmick-website2-kcwwevhuw-fimmick.vercel.app`, READY, built 18 Dec 2026 15:29 UTC). The read-only launch verifier passes 121/121 on that alias. Production env has only `SITE_ENV` and `OPENROUTER_API_KEY`; `LEAD_WEBHOOK_URL` and `NEXT_PUBLIC_GTM_ID` are unset, both lead endpoints answer 503 `unconfigured` to a controlled test POST (nothing was sent), and live HTML loads no GTM container. `fimmick.com` and `www.fimmick.com` remain attached to the separate `fimmick-studio` Vercel project (Cloudflare DNS) and still serve the old site, so cutover has not happened. Evidence and next steps: [`T6-launch-activation.md`](../track-6/T6-launch-activation.md); 17 Dec Phase 2A history: [`TRACK-0-STATUS.md`](TRACK-0-STATUS.md).

## 1. Scope and content decisions

- [ ] **Phase 2A scan scope approved:** `/scan` runs the real, free, stateless scan (`POST /api/geo-scan`, up to 20 checks) and keeps the consultation request form posting to `/api/scan` below it. No accounts, saved history, share links, automatic report emails or citation/ranking guarantees. The Option A consultation-only `/scan` scope is superseded.
- [ ] **Copy approval:** Product/content owner signs off the `/scan` page copy, the 20 check questions/why/fix explanations, result labels, error messages and metadata in EN, zh-Hant and zh-Hans.
- [ ] **Provider disclosure approval:** the privacy wording discloses stateless processing, fetching the submitted public URL, sending validated sitemap URLs and page excerpts to OpenRouter for the provider-backed checks (c18 factual density, c19 topical authority), and sending domain names to Wikipedia and Tranco for authority lookups.
- [ ] **Legal sign-off:** privacy and data-deletion translations, the data-deletion closing line and the consent wording on `/scan` (scan disclosure + separate consultation consent) are approved.
- [ ] **Consent copy approval:** approve `NEW_CONSENT_COPY_FOR_APPROVAL` and add the cookie-settings link to the cookie policy (owner + legal).
- [ ] **Product GEO copy sign-off:** product owner confirms the current GEO / AI SEO product page, hub card, catalog description and `llms.txt` entry match the stateless scan (up to 20 checks; current-visit score, grade and prioritised fixes; no account, saved history, share link or citation guarantee). The rewritten copy is live on the production alias; owner sign-off of it is still outstanding.
- [ ] **Open owner decisions closed or explicitly deferred:** homepage CTA wording (currently "Request a GEO consultation" during the MVP; switch to "Run the free GEO scan" only if approved), exact Asia function region for `/api/geo-scan` (`sin1` preferred), product count/WhatsApp AIGC page, NGO line, “Alert review”, 掃描 / 體檢 terminology, and any held qualifiers in `docs/audit-2026-12/phase-2.md`.
- [ ] **Visual asset decisions:** confirm Ad Copilot’s hero still and the deferred product captures and case photos in the [T1.4 intake record](../track-1/T1.4-visual-assets-review.md). Loop captions now describe the short clips and disclose the on-screen Traditional Chinese subtitles.

## 2. Automated checks (run on the shipping commit)

- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npx vitest run tests/unit/geo-scan`
- [ ] `node scripts/v52/geo-scan-content.mjs --check`
- [ ] `node scripts/v52/geo-scan-check.mjs`
- [ ] `SITE_ENV=production npm run build`
- [ ] `node scripts/award-2/assert-production-build.mjs`
- [ ] `node scripts/content/assert-public-copy.mjs`
- [ ] `node scripts/v52/csp-meta.mjs --check`
- [ ] `node scripts/v52/assert-scan-bundle.mjs` (the scanner JS stays route-local to `/scan`; home and inner pages do not load it)
- [ ] `node scripts/v52/assert-cp1-build-output.mjs --expect=production --checks=nav,notes,routes`
- [ ] `node scripts/v52/assert-known-baseline.mjs --part=html` (refresh fixtures only through the repo scripts)
- [ ] `node scripts/a11y/axe-all-pages.mjs` (desktop + mobile)
- [ ] Reflow at 320px and the keyboard sweep (`scripts/a11y/`)
- [ ] Full Playwright suite, including the scan UI (`tests/e2e/scan-mvp.spec.ts`), hero geometry, 1024px header and card/loop tests
- [ ] Lighthouse mobile `/en` gate: `node scripts/award-2/quality-gate.mjs --only=lighthouse --env=local --no-write` (must stay within 2 points of the committed baseline)

## 3. Visual and responsive verification

- [ ] Test widths **320, 360, 390, 768, 901, 1024, 1101, 1180, 1280, 1440, 1920** in EN, zh-Hant and zh-Hans.
- [ ] Hero copy left aligns with the logo/section grid at every desktop width (not only 1280px).
- [ ] Hero headline stays on two lines at desktop widths in all three locales; zh-Hans now renders with self-hosted Noto Sans SC (Track 1, T1.1) — confirm the Latin/CJK mix looks right.
- [ ] Hero copy never overlaps the particle field, solid disk, scroll cue or bottom edge; no text is clipped.
- [ ] At 1024px the full English header navigation, language switch and CTA stay inside the viewport.
- [ ] Homepage product cards put title and description before any video; description baselines align across cards in a row.
- [ ] Play/Pause controls sit below the video frame and do not cover the subtitle band.
- [ ] The “AI GTM OS →” homepage card is a working link to `/products/ai-gtm-os`.
- [ ] No horizontal document overflow; 404 pages localized in all three languages.

## 4. Scoped conversion journeys

- [ ] Homepage hero, job 01 and final CTA all open `/scan` and keep the consultation label ("Request a GEO consultation" / "預約 GEO 就緒度諮詢" / "预约 GEO 就绪度咨询") during the MVP.
- [ ] `/scan` in all locales has an active hero primary CTA to `#geo-scan`, a secondary CTA to `#results-call`, the `#geo-scan` scanner form (URL + optional Industry/Region selects), and the separate `#scan-lead` form posting to `/api/scan` below. No disabled controls, no accounts/saved history/share links/automatic report promises.
- [ ] **Scan result journey (all locales):** loading disables the submit button and announces status; a successful scan shows score, grade, bucket summary, prioritised fixes and expandable check details, with the assessed count ("X of 20"); "Scan another URL" resets the form; "Print / Save as PDF" calls `window.print()` and the print stylesheet hides site chrome and shows the full result.
- [ ] **Scan limitations are visible and truthful:** unassessed checks are excluded from failure counts; access-denied pages show no score or grade; missing/failing OpenRouter leaves c18/c19 unassessed without counting them as site failures; errors (invalid/private URL, unreachable host, rate limit, provider failure) show localized messages and never a fake result.
- [ ] **Stateless check:** a second request creates no saved history or share link; refreshing the page does not claim the result was saved.
- [ ] With `LEAD_WEBHOOK_URL` configured, submit one controlled test for `/api/scan` and one for `/api/contact`; confirm each reaches the intended CRM/inbox with the right locale and no duplicate on retry.
- [ ] Without the webhook, confirm both forms show the email fallback and never claim success.
- [ ] Confirm the success copy and `#lead-sent` / `#book-sent` states say a request is not a confirmed meeting.
- [ ] Confirm the phone/WhatsApp and email links open correctly; no Calendly link anywhere.

## 5. Production configuration

- [ ] Record the current production deployment ID and URL as the rollback target.
- [ ] Set production-only `SITE_ENV=production`.
- [ ] Set the owner-confirmed `NEXT_PUBLIC_GTM_ID`; verify one container load and one page view per page.
- [ ] Set `LEAD_WEBHOOK_URL` (and `LEAD_WEBHOOK_TOKEN` if required) for the consultation forms; optionally configure Resend.
- [ ] Set server-only `OPENROUTER_API_KEY` in the production scope (confirmed for launch so all 20 checks run). Without it, c18/c19 degrade to unassessed and the 18 deterministic checks still run. Verify the key never appears in client bundles or responses.
- [ ] Optionally set `WIKIPEDIA_USER_AGENT` (contact user agent for Wikipedia/Tranco authority lookups; defaults to `FimmickWebsite2/1.0 (https://www.fimmick.com)`).
- [ ] Configure shared Upstash Redis (`UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` or the Vercel `KV_REST_API_*` pair) so the scan limit (5 scans per IP per 10 minutes, scope `geo-scan`) and lead-form limits (5 per IP per 10 minutes) are shared across instances; without it the per-instance fallback applies.
- [ ] Confirm on preview (`vercel inspect <preview-url> --scope fimmick`) that Vercel functions run in `sin1` (`vercel.json` `regions`), `/api/geo-scan` has `maxDuration = 60`, and a real scan completes inside 60 seconds. No database, auth or Stripe variables are required.
- [ ] Confirm consent behavior for EU/EEA/UK/mainland-China visitors and the privacy-reviewed GTM tags.
- [ ] Run `BASE_URL=<preview> node scripts/launch/verify-production.mjs --expect=review` on a preview build; do not promote it.
- [ ] Build production on the exact shipping commit; run `BASE_URL=<production-deployment> CANONICAL_ORIGIN=https://www.fimmick.com node scripts/launch/verify-production.mjs --gtm=<id>`.
- [ ] Only then attach `www.fimmick.com` and `fimmick.com`; re-run verification on the domain.

## 6. Cutover and post-launch watch

- [ ] Complete `docs/launch/SMOKE-CHECKLIST.md` by hand on desktop and a real iPhone/Safari, including one real public-URL scan per language.
- [ ] Submit `https://www.fimmick.com/sitemap.xml` to Google Search Console and Bing Webmaster Tools within 24 hours.
- [ ] Watch 404s, redirects, lead delivery, GTM events, real-device playback, `/api/geo-scan` latency/429/5xx, and OpenRouter errors/spend for 72 hours.
- [ ] After two weeks, compare field vitals (`scripts/monitoring/rum-summary.mjs`), top 404s and lead quality; triage remaining content/asset items.

## Known limitations (deferred, not launch blockers)

- Scan results are stateless: they are shown on `/scan` for the current visit only, are not saved to an account or database, and have no share link or emailed report. Leaving the page loses the result; visitors can use Print / Save as PDF or copy the page.
- The scanner reads the public homepage HTML and public files; it does not log in, submit forms, execute page JavaScript or access private pages. It is a point-in-time diagnostic of public signals; it does not measure actual AI mentions/rankings or guarantee citations or business results.
- Provider-backed checks (c18 factual density, c19 topical authority) are unassessed when `OPENROUTER_API_KEY` is missing or OpenRouter fails; access-denied pages are reported ungraded (no score). Unassessed checks are excluded from failure counts.
- Seven product pages await approved captures and six case pages await client-permitted photos. See the [T1.4 intake record](../track-1/T1.4-visual-assets-review.md).
- The GEO product page was rewritten for the stateless scan and is live on the production alias; product-owner sign-off of the rewritten copy remains open (see section 1).

## Sign-off

| Area | Owner | Evidence / date | Status |
|---|---|---|---|
| Phase 2A scan scope, claims and trilingual copy | Product/content owner | | ☐ |
| Legal, privacy and consent (incl. scan provider disclosure) | Legal / Ops | | ☐ |
| Visual/responsive verification | Design + engineering | | ☐ |
| Automated gates | Engineering | | ☐ |
| Production env + lead webhook + scan provider/rate limit | Ops | | ☐ |
| Domain cutover + rollback | Willy / release owner | | ☐ |
