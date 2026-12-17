# Release runbook: v5.2 site go-live

**Status (11 Nov 2026; site scope updated 17 Dec 2026): code ready for review; not released.** No DNS, domain, Vercel project or environment setting has been changed by this work. Go-live needs Willy's own approval (an agent or PM relay is not approval). The decisions that remain are in "Decisions before go-live" below; none of them is a code change that is waiting on engineering. The wider plan for further development is [`docs/v52/DEVELOPMENT-PLAN.md`](../v52/DEVELOPMENT-PLAN.md).

Replaces the 8 Oct 2026 runbook, which described the pre-v5.2 site (Calendly booking, enquiry form, "Discuss" availability).

## Where things are

| Item | State (11 Nov 2026) | Source |
|---|---|---|
| Repository | `fimmickpo/FimmickWebsite2`, default branch `main` | git remote |
| `main` | `7d45188`, the merge of [#28](https://github.com/fimmickpo/FimmickWebsite2/pull/28) (product names and groups, D13 routes, Content File titles, mobile menu and overflow fixes) | git |
| Open work | [#29](https://github.com/fimmickpo/FimmickWebsite2/pull/29): hero font as real WOFF2, `llms.txt` from published copy, this runbook and the rollout audit fixes | GitHub |
| Preview | Vercel project `fimmick-website2` (team `fimmick`). Every push builds a branch preview; merges to `main` have auto-deployed to the orcin preview, `fimmick-website2-orcin.vercel.app`. Previews are `noindex`. | Vercel bot on #28 / #29; t979u brief |
| www.fimmick.com | A different, older site (Calendly, no mailto CTA), on a Vercel project outside this repo's flow. | t979u brief, checked 11 Nov 2026; not re-probed from the build environment |
| Canonical host | Every page, the sitemap and `llms.txt` already name `https://www.fimmick.com` (`NEXT_PUBLIC_CANONICAL_ORIGIN`, default). | `lib/env.ts` |

## Readiness check (11 Nov 2026, branch of #29)

All on a local build of the branch head unless marked CI.

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm test` | pass (lint: 0 errors, the 5 existing warnings) |
| Production build (`SITE_ENV=production`) + `scripts/award-2/assert-production-build.mjs` | pass: 1,385 prerendered pages without `noindex`, robots allows crawling, no `X-Robots-Tag` rule, self-canonicals in all three locales |
| Review build + `scripts/v52/assert-review-build.mjs` | pass: robots disallow, `X-Robots-Tag` set, every page `noindex` |
| `assert-cp1-build-output.mjs` (both builds) | pass: same-route EN/繁/简 nav on every locale page, 169 public notes match the allowlist, expected routes exact |
| `assert-known-baseline.mjs --part=html` and `run-locale-404.mjs` | pass: 845 inventory rows, 7 raw 404 probes |
| `scripts/i18n/check-hans.mjs` | pass: no unmarked Traditional text on zh-Hans pages |
| Playwright, Chromium (every spec incl. axe) | pass. Firefox, WebKit, iPhone 14 and iPad run in CI |
| Lighthouse mobile `/en` | median 93 of 5 locally; CI medians 94–95 on four runs, CI baseline 94, floor 92 (plan E6) |
| `scripts/migration/verify-routes.mjs` (every production and reference URL) | 1,268 URLs: 1,000 direct 200, 266 one-hop 308, `/` → `/en` 307, one retired 404; **0 redirect chains** |
| Link audit (every internal link, canonical, hreflang alternate and sitemap entry on every built page) | 0 links to a 404; 0 canonical, alternate or sitemap entries that fail. Remaining 308s are one-hop: the language switch on Chinese-only Knowledge Hub articles (by design, 8.1.1) |
| Metadata audit | every page has a title (≤ 70 characters on core pages), a description, an og:image, one `h1`; every `img` has `alt`; no meta description carries a 待確認 note or an image placeholder |
| Brand and claims grep on built HTML | 0 pages with AIMax, AISO, aiso-kappa, Calendly, "Request a demo", "auto-publish"; no prices on `/platform/pricing`; WhatsApp AIGC not in header, mobile menu or footer |

**CI note.** On 11 Nov the "Install browsers" step hung on a dead Ubuntu mirror (the `main` run after #28, [43048357473](https://github.com/fimmickpo/FimmickWebsite2/actions/runs/43048357473), hit the 40-minute limit). Fixed in #29 (`eff84e4`): run [43064434621](https://github.com/fimmickpo/FimmickWebsite2/actions/runs/43064434621) passed every step, including Playwright on all five projects and the Lighthouse gate. Playwright and Lighthouse must be green on the commit that ships.

## Go-live rehearsal (12 Nov 2026, `main` at `132e6da`)

A dry run of steps 4 and 6 below on a local production build (`SITE_ENV=production`) of `main`. The deployed preview could not be checked from the build environment: its network policy denies `*.vercel.app`, and the Vercel connector had not been granted access to the `fimmick` team.

| Check | Result |
|---|---|
| `assert-production-build`, `assert-cp1-build-output`, `assert-known-baseline --part=html` | pass: 1,385 pages without `noindex`, self-canonicals, 845 inventory rows |
| `verify-routes.mjs` (1,268 production and reference URLs) | 1,000 direct 200, 266 one-hop 308, `/` → `/en` 307, one retired 404; **0 redirect chains** |
| `/en`, `/zh-hant`, `/zh-hans` | 200 with the hero film; mailto:business@fimmick.com; no Calendly; no WhatsApp AIGC in header, menus or footer; no `X-Robots-Tag` |
| Old slugs (`aiso`, `website-cms`, `customer-ops`, `case-studies`, `workshop`, `/zh-hk/contact`) | one 308 hop to a 200 |
| `sitemap.xml`, `llms.txt` | load (1,249 sitemap URLs) |
| `robots.txt` | allows crawling; production builds list `Sitemap: https://www.fimmick.com/sitemap.xml` (R1, done 8 Dec 2026) |
| GTM fires once per page view | not testable: no container ID is set (G2) |

Found:

- **R1. Sitemap line: done (phase 3 audit, 8 Dec 2026).** `app/robots.ts` writes ``sitemap: `${canonicalOrigin}/sitemap.xml` `` on production builds only (`SITE_ENV=production`), so it first goes out with the go-live build and review builds stay without it. `tests/unit/robots.test.ts` holds both cases.
- **R2. Two switches decided indexability: fixed.** `robots.txt` also allowed crawling when `VERCEL_ENV=production`, while pages are `noindex` unless `SITE_ENV=production`. **Decided 12 Nov 2026 (Willy): `robots.txt` follows `SITE_ENV` only** (`app/robots.ts`, `tests/unit/robots.test.ts`). A Vercel production-target deployment without `SITE_ENV` now serves `Disallow: /`; go-live is unchanged because step 3 sets `SITE_ENV=production`.

## Decisions before go-live (owner)

Engineering cannot settle these. Each is a 待確認 item from the t979u brief or the Content File; the site currently shows the conservative option.

| # | Decision | What the site does now |
|---|---|---|
| G1 | **Go-live itself:** move `www.fimmick.com` (and `fimmick.com`) from the old site's project to `fimmick-website2`, or connect the old project to this repo | www serves the old site; this site is preview-only |
| G2 | **Indexing:** set `SITE_ENV=production` (and the GTM ID) for the production scope only, at go-live | every build is `noindex`; no analytics |
| G3 | **Product images:** 47 page views show an "image TBD" placeholder box (scenario cards on `/solutions` and `/solutions/{property,management}`, service cards on `/services`, all three locales) | interim (24 Nov 2026): labelled illustrative photographs ("Illustrative photograph / 示意相片"); approved images still to come |
| G4 | **Held copy:** D8 PDPO wording on AI CRM, D6 metadata translations, F01 services-vs-subscription (neutral sentence used), platform console scope, AI Website "Live" qualifier, AI Ops new-client availability, C15 partner delivery wording, Concept product scope | each shows its 待確認 chip or the neutral approved wording. Phase 2A (17 Dec 2026, supersedes Option A's consultation-only `/scan`): `/scan` offers the free, stateless GEO readiness scan (`POST /api/geo-scan`, up to 20 checks, inline result, browser print-to-PDF) with the consultation request form posting to `/api/scan` below; still no accounts, saved history, share links or automatic report emails |
| G5 | **Legal:** official Traditional Chinese Cookies body; Privacy / Data Deletion EN↔ZH consistency | zh-Hant Cookies shows the official English body with a 待確認 note; bodies unchanged |
| G6 | **zh-Hans review:** Solutions and Services menu labels, several page bodies (`/solutions/management`, `/seminars`, `/data-deletion`, service detail pages, legal) and Traditional document titles have no approved Simplified source | English or Traditional text, marked; listed in `docs/next-stage-t839s3994/COPY-GAPS.md` |
| G7 | **Routes:** `/events` → `/seminars`, and `/platform`, `/platform/pricing` | kept: English events archive and the platform pages stay reachable, outside the five-item nav |
| G8 | **Footer and contact:** group entity links; whether to keep the public phone number (+852 3622 5388) | group names without links; phone shown as before |
| G9 | ~~**Workshops**~~ **Decided 11 Nov 2026 (Willy): keep the Seminars page** as the destination for workshops and training | `/workshop`, `/ai-workshop` and `/services/ai-training` redirect to Seminars; the Resources workshop card links there; buttons say "Join a seminar" |
| G10 | **Hero secondary CTA:** `/scan` readiness journey | `/scan` (Phase 2A: free stateless GEO scan with the consultation form below; home CTAs keep the consultation label until the owner decides to switch to "Run the free GEO scan") |

## Environment variables

| Variable | Review / preview | Production (set only at go-live, production scope) |
|---|---|---|
| `SITE_ENV` | unset → `review`: `noindex` meta, `X-Robots-Tag`, robots disallow, no GTM | `production` |
| `NEXT_PUBLIC_GTM_ID` | unset | the GTM container the owner confirms (the 8 Oct runbook recorded `GTM-55RBW4F` from the old site) |
| `LEAD_WEBHOOK_URL` | unset → `/api/scan` and `/api/contact` answer 503 and their forms show the "email business@fimmick.com" message; nothing is sent | the CRM or automation endpoint that receives scan-call requests (`type: scan_call_request`) and contact booking requests (`type: call_request`) as JSON. Validated CTA origin, landing path, allowlisted UTM fields and optional `companySize`/`timeline` values are included (empty strings when unavailable); see [`docs/track-2/T2A-revenue-conversion.md`](../track-2/T2A-revenue-conversion.md). Set it for every scope where the forms should work |
| `LEAD_WEBHOOK_TOKEN` | unset → no `Authorization` header | optional; sent as `Authorization: Bearer <token>` to `LEAD_WEBHOOK_URL` |
| `OPENROUTER_API_KEY` | unset → the two provider-backed scan checks (c18 factual density, c19 topical authority) return unassessed and the 18 deterministic checks still run | server-only; confirmed for launch so all 20 checks run (`lib/v52/geo-scan/ai.ts`). If the key is missing or OpenRouter fails, c18/c19 are unassessed rather than counted as site failures. Never expose in client bundles |
| `WIKIPEDIA_USER_AGENT` | unset → `FimmickWebsite2/1.0 (https://www.fimmick.com)` | optional contact user-agent string sent to Wikipedia and Tranco for authority lookups |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL`, `KV_REST_API_TOKEN` from Vercel's Upstash integration) | unset → the scan limit (5 scans per client per 10 minutes, scope `geo-scan`) and the lead forms' limit (5 requests per client per 10 minutes, scope `lead`) are counted per server instance | optional (R13); an Upstash Redis database's REST URL and token: the count is then shared by every instance (`lib/rate-limit.ts`). If Redis is slow or down, the per-instance limit applies; keys hold a hash of the client address, not the address |
| `RESEND_API_KEY`, `LEAD_REPLY_FROM` (optional `LEAD_REPLY_TO`) | unset → no acknowledgement email | optional; a Resend API key and a sender on a domain verified in Resend (e.g. `FIMMICK <hello@mail.fimmick.com>`). After a request reaches `LEAD_WEBHOOK_URL`, the sender gets one fixed reply in the page language (`lib/auto-reply.ts`, copy pending sign-off) with reply-to `business@fimmick.com` (or `LEAD_REPLY_TO`). The reply contains nothing typed into the form. A failed send is logged and does not change the form's answer |
| `NEXT_PUBLIC_CANONICAL_ORIGIN` | default `https://www.fimmick.com` | same |
| `ENQUIRY_FORWARD_URL` | not used | not used: the old `/api/enquiries` endpoint was removed (plan E3). Both current forms (`/api/contact` and `/api/scan`) deliver through `LEAD_WEBHOOK_URL`, with the email address as the visible fallback |

**Content Security Policy (21 Nov 2026).** `next.config.ts` enforces `frame-ancestors`, `base-uri`, `object-src` and `form-action`, and sends the full policy as `Content-Security-Policy-Report-Only`. After a production week with the live GTM container, read the `csp-report` lines in the server logs (from `/api/csp-report`); when there are none, move the full policy into the enforced header. HSTS is one year for www only; `includeSubDomains` and `preload` need every fimmick.com subdomain on HTTPS first.

**Phase 2A scan (17 Dec 2026).** `POST /api/geo-scan` is the free, stateless scanner (`maxDuration = 60`); `POST /api/scan` stays the consultation lead form. No database, auth or Stripe variables are used and scan results are not stored. `vercel.json` pins functions to `sin1` (Singapore). The scan limit is 5 per client per 10 minutes (`scope: "geo-scan"`), shared through Upstash when configured. PR #151 merged as `main` `29a3f99`; production deployment `fimmick-website2-2vg0lmpwa-fimmick.vercel.app` (`dpl_GESuGZWZu87Sb1wYZ8WAMJFc4QqK`, alias `fimmick-website2-orcin.vercel.app`, from `main` `74e3eec`) runs `api/geo-scan` in `sin1` with `timeout: 60` on `nodejs26.x`. Production env has `SITE_ENV=production` and `OPENROUTER_API_KEY` (full 20 checks verified 17 Dec 2026: `nextjs.org` 20/20 assessed, c18/c19 assessed); `LEAD_WEBHOOK_URL` (lead delivery), Upstash and GTM remain open. `www.fimmick.com` is not attached to this project yet.

**Indexability is decided when the site is built, not when it is served.** A preview build ships `noindex` and `Disallow: /`. Never promote a preview deployment to production; production is always a fresh build with `SITE_ENV=production` set for that scope.

## Release procedure (only after Willy approves go-live)

1. Confirm CI is green on the commit that ships: every step, including Playwright on all projects and the Lighthouse gate.
2. Record the current production deployment of `www.fimmick.com` as the rollback target.
3. In the project that will serve `www.fimmick.com`, set the production variables above and the build command `npm ci && npm run build` (Node ≥ 22.13).
   3a. R1 is already in code (production builds only); confirm `robots.txt` on the production deployment lists the sitemap.
4. Check the commit on its preview URL: `BASE_URL=<preview> node scripts/migration/verify-routes.mjs` (expect 0 chains), and the Playwright suite against the preview. Do not promote the preview.
5. Deploy the same commit as a **production build**, then attach `www.fimmick.com` and `fimmick.com`.
6. Smoke test at once:
   - `/` → `/en` (307); `/en`, `/zh-hant`, `/zh-hans` return 200 with the hero film.
   - Products menu shows twelve products in six groups, each with its status tag; WhatsApp AIGC is not in the menu.
   - Old slugs redirect in one hop: `/en/products/aiso` → `/en/products/geo`, `/en/products/website-cms` → `/en/products/ai-website`, `/en/products/customer-ops` → `/en/products/crm-ops`, `/en/case-studies` → `/en/cases`, `/en/workshop` → `/en/seminars`, `/zh-hk/contact` → `/zh-hant/contact`.
   - "Book a 20-minute consultation" opens the on-site form at `/<locale>/contact#book` in all three locales; the form reports a request, not a booked meeting; no Calendly anywhere. `/scan` runs the free, stateless GEO readiness scan (score/grade/prioritised fixes/expandable checks, browser Print / Save as PDF; no account, saved history, share link or citation guarantee) and keeps the consultation request form posting to `/api/scan` below it.
   - `robots.txt` allows crawling and lists the sitemap; `sitemap.xml` loads; no `X-Robots-Tag` on HTML; `llms.txt` loads.
   - GTM fires exactly once per page view.
7. Within 24 hours: submit `sitemap.xml` in Search Console; watch 404s and redirect errors.

## Rollback

Triggers: widespread 5xx or 404 on key routes; the scan form/result, consultation CTA or email fallback missing; `/api/geo-scan` failing for ordinary public sites or scans routinely exceeding 60 seconds; a production `noindex` or wrong canonicals; a serious mobile rendering regression; analytics firing twice.

1. Promote the recorded previous deployment in the hosting project (instant on Vercel; domains and redirects revert with it). If the domain was moved between projects, move it back.
2. Nothing is stored by this application (scan results are stateless; lead requests go to `LEAD_WEBHOOK_URL`), so no data is lost.
3. Record the reason, then fix it on a branch through a pull request.
