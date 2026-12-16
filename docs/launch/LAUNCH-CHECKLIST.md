# Option A Launch Checklist — FIMMICK Website

**Scope:** Launch the website first with `/scan` as a **GEO readiness consultation request page**. Do not advertise an instant scan, one-page result, automatic PDF or GEO account until that product flow is built.

**Launch rule:** Every box is ticked with an owner and evidence before DNS/indexing cutover. Do not promote a review/noindex build.

## 1. Scope and content decisions

- [ ] **Option A approved:** `/scan` is consultation-only; instant-scan promises are removed from `/scan`, homepage CTAs/disclaimers/FAQ, partner copy and scan metadata.
- [ ] **Copy approval:** Product/content owner signs off the new consultation wording in EN, zh-Hant and zh-Hans.
- [ ] **Legal sign-off:** privacy and data-deletion translations, the data-deletion closing line and the two-consent wording on `/scan` are approved.
- [ ] **Consent copy approval:** approve `NEW_CONSENT_COPY_FOR_APPROVAL` and add the cookie-settings link to the cookie policy (owner + legal).
- [ ] **Product GEO copy sign-off:** product owner confirms the GEO / AI SEO product page descriptions (score, account, sample report, scan capability) match what is actually offered; rewrite or defer them if not.
- [ ] **Open owner decisions closed or explicitly deferred:** product count/WhatsApp AIGC page, NGO line, “Alert review”, 掃描 / 體檢 terminology, and any held qualifiers in `docs/audit-2026-12/phase-2.md`.
- [ ] **Imagery/captions decision:** approve or replace Traditional-Chinese-only loop captions, the “1-minute demo” reference, missing approved product screens and case photos.

## 2. Automated checks (run on the shipping commit)

- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `node scripts/v52/option-a-scan.mjs --check`
- [ ] `SITE_ENV=production npm run build`
- [ ] `node scripts/award-2/assert-production-build.mjs`
- [ ] `node scripts/content/assert-public-copy.mjs`
- [ ] `node scripts/v52/csp-meta.mjs --check`
- [ ] `node scripts/v52/assert-cp1-build-output.mjs --expect=production --checks=nav,notes,routes`
- [ ] `node scripts/v52/assert-known-baseline.mjs --part=html` (refresh fixtures only through the repo scripts)
- [ ] `node scripts/a11y/axe-all-pages.mjs` (desktop + mobile)
- [ ] Reflow at 320px and the keyboard sweep (`scripts/a11y/`)
- [ ] Full Playwright suite, including the new hero geometry, 1024px header, consultation-only `/scan` and card/loop tests

## 3. Visual and responsive verification

- [ ] Test widths **320, 360, 390, 768, 901, 1024, 1101, 1180, 1280, 1440, 1920** in EN, zh-Hant and zh-Hans.
- [ ] Hero copy left aligns with the logo/section grid at every desktop width (not only 1280px).
- [ ] Hero headline stays on two lines at desktop widths in all three locales; confirm the zh-Hans mixed-font rendering is acceptable (Noto Sans TC lacks some simplified-only glyphs, which fall back to the system CJK face).
- [ ] Hero copy never overlaps the particle field, solid disk, scroll cue or bottom edge; no text is clipped.
- [ ] At 1024px the full English header navigation, language switch and CTA stay inside the viewport.
- [ ] Homepage product cards put title and description before any video; description baselines align across cards in a row.
- [ ] Play/Pause controls sit below the video frame and do not cover the subtitle band.
- [ ] The “AI GTM OS →” homepage card is a working link to `/products/ai-gtm-os`.
- [ ] No horizontal document overflow; 404 pages localized in all three languages.

## 4. Scoped conversion journeys

- [ ] Homepage hero, job 01 and final CTA all open `/scan` and label the action as a GEO consultation, not “Start a scan”.
- [ ] `/scan` in all locales has an active hero CTA that jumps to `#results-call`, one form posting to `/api/scan`, no `scan-widget`, no disabled buttons/links and no Save PDF/one-page/account links.
- [ ] With `LEAD_WEBHOOK_URL` configured, submit one controlled test for `/api/scan` and one for `/api/contact`; confirm each reaches the intended CRM/inbox with the right locale and no duplicate on retry.
- [ ] Without the webhook, confirm both forms show the email fallback and never claim success.
- [ ] Confirm the success copy and `#lead-sent` / `#book-sent` states say a request is not a confirmed meeting.
- [ ] Confirm the phone/WhatsApp and email links open correctly; no Calendly link anywhere.

## 5. Production configuration

- [ ] Record the current production deployment ID and URL as the rollback target.
- [ ] Set production-only `SITE_ENV=production`.
- [ ] Set the owner-confirmed `NEXT_PUBLIC_GTM_ID`; verify one container load and one page view per page.
- [ ] Set `LEAD_WEBHOOK_URL` (and `LEAD_WEBHOOK_TOKEN` if required); optionally configure Upstash and Resend.
- [ ] Confirm consent behavior for EU/EEA/UK/mainland-China visitors and the privacy-reviewed GTM tags.
- [ ] Run `BASE_URL=<preview> node scripts/launch/verify-production.mjs --expect=review` on a preview build; do not promote it.
- [ ] Build production on the exact shipping commit; run `BASE_URL=<production-deployment> CANONICAL_ORIGIN=https://www.fimmick.com node scripts/launch/verify-production.mjs --gtm=<id>`.
- [ ] Only then attach `www.fimmick.com` and `fimmick.com`; re-run verification on the domain.

## 6. Cutover and post-launch watch

- [ ] Complete `docs/launch/SMOKE-CHECKLIST.md` by hand on desktop and a real iPhone/Safari.
- [ ] Submit `https://www.fimmick.com/sitemap.xml` to Google Search Console and Bing Webmaster Tools within 24 hours.
- [ ] Watch 404s, redirects, lead delivery, GTM events and real-device playback for 72 hours.
- [ ] After two weeks, compare field vitals (`scripts/monitoring/rum-summary.mjs`), top 404s and lead quality; triage remaining content/asset items.

## Known limitations (deferred, not launch blockers)

- zh-Hans pages use Roboto + Noto Sans TC; simplified-only glyphs missing from Noto Sans TC fall back to the system CJK font. A dedicated Noto Sans SC subset is a post-launch improvement.
- Product GEO page capability copy (score, account, sample report) remains pending product-owner sign-off or rewrite (see section 1).

## Sign-off

| Area | Owner | Evidence / date | Status |
|---|---|---|---|
| Option A scope and copy | Product/content owner | | ☐ |
| Legal, privacy and consent | Legal / Ops | | ☐ |
| Visual/responsive verification | Design + engineering | | ☐ |
| Automated gates | Engineering | | ☐ |
| Production env + lead webhook | Ops | | ☐ |
| Domain cutover + rollback | Willy / release owner | | ☐ |
