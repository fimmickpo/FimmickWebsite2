# Track 0 Launch Status — Automated Pre-Cutover Evidence (16 Dec 2026; Phase 2A update 17 Dec 2026)

**Update (19 Dec 2026 HKT):** See [`T6-launch-activation.md`](../track-6/T6-launch-activation.md) for the current launch state on `main` `e5fe5d0`: the production alias passes 121/121 read-only checks, lead endpoints return 503 `unconfigured` because `LEAD_WEBHOOK_URL` is not set, no GTM container loads, and `www.fimmick.com` is still attached to `fimmick-studio` serving the old site. The 17 Dec status below is retained as deployment history.

**Status (updated 17 Dec 2026, 04:50 HKT):** PR [#150](https://github.com/fimmickpo/FimmickWebsite2/pull/150) merged to `main` as `688e364`. Phase 2A was committed in `76d46bc` (T2A.1), `3e234ad` (T2A.2), `03bb456` (T2A.3), `b3434cd` (T2A.4), `ca40bfd` (T2A.5) and `1d496cf` (Vercel `sin1` region), then merged to `main` as `29a3f99` via PR [#151](https://github.com/fimmickpo/FimmickWebsite2/pull/151) and deployed by Vercel to the project's **production** environment (`fimmick-website2-orcin.vercel.app`). `OPENROUTER_API_KEY` is now set in Vercel Production; after a redeploy from `main` `74e3eec` (deployment `fimmick-website2-2vg0lmpwa-fimmick.vercel.app`, `dpl_GESuGZWZu87Sb1wYZ8WAMJFc4QqK`), the **full 20 checks were verified on production** (`nextjs.org`: 20/20 assessed, 9.2s; details in section 3). `www.fimmick.com` is **not** attached to this Vercel project and was not changed. Track 0 is still **not** complete: `LEAD_WEBHOOK_URL` (still absent from the project), GTM/Upstash, owner sign-offs, real lead delivery, DNS cutover and the smoke checklist remain owner-gated (T0.2–T0.3, T0.5–T0.6).

**Phase 2A plan:** [`docs/superpowers/plans/2026-12-16-phase-2a-geo-scan-mvp.md`](../superpowers/plans/2026-12-16-phase-2a-geo-scan-mvp.md). The Option A consultation-only `/scan` scope recorded below is **historical**: Phase 2A supersedes it with the free, stateless GEO readiness scan (`POST /api/geo-scan`) and keeps the consultation form posting to `/api/scan` below.

**Historical Option A snapshot (16 Dec 2026):** Automated pre-cutover verification (plan T0.4) passed on the Option A launch commit, and CI was green on PR #150 (attempt 2, head `e4c71d1`). The PR was ready for review at the time and has since been merged as `688e364`.

**Historical Option A launch commits:** `b837457` — `Option A launch: consultation-only /scan and layout fixes`; `e4c71d1` — `Refresh home lazy-section height reservations after card layout change` (fixes the WebKit `/zh-hant` 1440px lazy-section drift test, 161px → under the 150px budget). Branch `codex/option-a-launch`, pushed; PR [#150](https://github.com/fimmickpo/FimmickWebsite2/pull/150) open and ready for review at the time, CI green (`checks` + `browsers` + Vercel), mergeable/CLEAN. The plan document and this status file are intentionally left untracked. Plan: [`docs/superpowers/plans/2026-12-16-track-0-launch-and-track-1-localization.md`](../superpowers/plans/2026-12-16-track-0-launch-and-track-1-localization.md).

**Evidence logs:** `C:\Users\laich\Documents\FimmickWebsite2\work\audit-2026-12-16-v52\track-0\`

## 1. Automated results (historical: Option A commit `e4c71d1`, 16 Dec 2026)

Recorded evidence from the Option A launch source. `/scan` has since been superseded by Phase 2A; `option-a-scan --check` was retired and replaced by `geo-scan-check.mjs`.

| Check | Result | Log |
|---|---|---|
| `npm run typecheck` / `npm run lint` / `npm test` | Pass; 1,295 tests passed, 10 skipped; lint 0 errors, 1 pre-existing warning (`knowledge-hub/category/[category]/page.tsx` unused `en`) | terminal evidence (no file in track-0) |
| Production build (`SITE_ENV=production npm run build`) + `assert-production-build` | Pass: 1,385 prerendered pages without noindex, self-canonicals, robots allows crawling | `prod-assert-build.log` |
| `assert-public-copy` | Pass: no internal markers in 1,382 pages | `prod-assert-copy.log` |
| `option-a-scan --check` (historical; retired by Phase 2A, replaced by `geo-scan-check.mjs`) | Pass: up to date | `prod-option-a-scan.log` |
| `csp-meta --check` | Pass: all 1,387 pages carry a matching script policy | `prod-csp-meta.log` |
| `flight-css --check` | Pass: no repeated inlined CSS, Flight data decodes, 1,387 HTML files | `prod-flight-css.log` |
| `home-font-hints --check` | Pass: no site Roboto preload on `/en`, `/zh-hant` | `prod-home-font-hints.log` |
| `assert-cp1-build-output --expect=production --checks=nav,notes,routes` | Pass: 1,385 locale pages; 2 public-note occurrences match allowlist | `prod-cp1-build-output.log` |
| `assert-known-baseline --part=html` | Pass: 1,385 pages, 8 marker rows, 0 raw 404 probes, 227 inventory rows | `prod-known-baseline.log` |
| `build-noto-subset --check` | Pass: 4,286 published CJK characters covered (748 core) | `prod-noto-subset.log` |
| `verify-production --expect=review` (local review build) | **89/89 checks pass** | `verify-review-local.log` |
| `verify-production --expect=production` (local production build, no `--gtm`) | **121/121 checks pass**; HSTS, CSP, robots Sitemap line, indexable pages, canonicals, 1,233 sitemap URLs, llms, redirects, 404 | `verify-production-local.log` |
| API contract smoke (`/api/contact`, `/api/scan`) | **12/12 pass**: GET 405; invalid JSON POST 422 with fields; invalid form 303 to error anchor; valid without webhook 503 `unconfigured`; valid form 303 to error anchor — never success | `api-smoke.log` |
| Full Chromium Playwright (`npx playwright test --project=chromium`) | **445 passed, 1 skipped, 0 failed** (8.0m) | `chromium-full.log` |
| axe all locale pages, desktop | **321 pages, 0 violations** | `axe-desktop.log` / `axe-desktop.json` |
| axe all locale pages, mobile | **321 pages, 0 violations** | `axe-mobile.log` / `axe-mobile.json` |
| Keyboard sweep | **108 pages × 40 Tab stops, no keyboard problems** | `keyboard-sweep.log` |
| Reflow at 320px | **1,233 pages, 0 overflow** | `reflow-320.log` |
| Responsive matrix, 11 widths × 3 locales | **33 checks, 0 issues** (grid alignment, headline ≤2 lines at ≥1101, no clipping, particle gap ≥16, scroll cue, header bounds, no sideways overflow) | `visual-matrix.log` / `visual-matrix.json` |
| Cross-browser (Firefox, WebKit, Mobile Safari, iPad landscape) | **Not runnable in the local Windows sandbox**: Firefox fails to launch (`exitCode=3221225477`, profile under the Codex sandbox temp), so the run was stopped at 137 Firefox failures with 0 site-level assertions reached. Must pass in CI (or an unsandboxed environment) on the shipping PR. | `cross-browser.log` (partial, environmental) |

## 2. Remaining owner-gated Track 0 actions

### T0.1 Freeze the launch commit (owner / engineering)

- **Done:** branch `codex/option-a-launch` created and pushed; Option A launch commit `b837457` (58 files) plus fix commit `e4c71d1` (home `--cv-h-*` reservations) recorded; PR [#150](https://github.com/fimmickpo/FimmickWebsite2/pull/150) opened against `main` and marked ready for review; CI green on `e4c71d1` — `checks` (including Lighthouse) and `browsers` passed, mergeable/CLEAN. The plan document and this status file remain untracked and are not part of the launch commits.
- **Post-merge (17 Dec 2026):** PR #150 merged into `main` as `688e364`. Phase 2A continues on `codex/phase-2a-geo-scan`: T2A.1–T2A.4 committed (`76d46bc`, `3e234ad`, `03bb456`, `b3434cd`), T2A.5 staged. The Option A consultation-only `/scan` copy is superseded by the free scan; the layout fixes remain.
- Merge and go-live still need the owner's explicit approval (the repo release runbook requires it).
- Record the current production deployment ID + URL as the rollback target before any Vercel/DNS step.

### T0.2 Content, product, legal and consent sign-offs (owner / legal / product)

Complete section 1 of [`LAUNCH-CHECKLIST.md`](LAUNCH-CHECKLIST.md) with names/dates. Current state of the open items found in this pass:

- **Phase 2A scan copy:** EN / zh-Hant / zh-Hans `/scan` page copy, the 20 check questions/why/fix explanations, result/error strings and metadata are staged; final product/content sign-off is still needed. The privacy wording disclosing OpenRouter, Wikipedia and Tranco also needs legal review.
- **Legal:** zh-Hant translation / zh-Hans conversion of privacy and data-deletion, the data-deletion closing line and the `/scan` two-consent wording are unchanged by Option A and still need approval.
- **Consent:** `NEW_CONSENT_COPY_FOR_APPROVAL` (`lib/analytics/consent-copy.ts`) is still pending approval. The footer already renders a `Cookie settings` link that reopens the banner (`components/analytics/Gtm.tsx`), but the cookie policy body does **not** yet link to `#cookie-settings`; add it through the approved copy route (note `content/legal.ts` is sha256-locked by `tests/unit/ground-rules.test.ts`).
- **GEO product-page claims:** `content/v52/pages/products.json` (GEO / AI SEO content, around lines 215, 241, 285 and 366) still describes a 0–100 score/grade, an authorised account and a readiness scan. Product owner must confirm this matches what is actually offered or approve a pre-launch rewrite; the public `/scan` MVP now returns a score, grade and fixes with no signup, but has no account, saved history or share link.
- **Product count / WhatsApp AIGC:** `app/[locale]/products/whatsapp-aigc/page.tsx` exists as a separate legacy route outside the 12-product v5.2 catalogue/menu and is listed in the search index. Owner must decide keep / noindex / retire and confirm the twelve-product story.
- **Other owner decisions:** KOC related product (AI Creator Studio now appears there per phase 3), “Creator teams” / “New market” cards with no landing page, NGO line, “Alert review”, 掃描 / 體檢 terminology, and the G1–G5 decisions in `docs/redesign/release-runbook.md` (go-live, indexing env, illustrative/TBD product imagery, held copy, legal).
- **Imagery/captions:** loop captions still say “a short clip from the 1-minute demo” and disclose burned-in Traditional Chinese subtitles; the four 60-second films remain unpublished. Confirm this is acceptable at launch, or pull the minimal T1.3a caption reword (from the Track 1 plan) into the launch PR and re-run the unit + visual-layer tests.

### T0.3 Production configuration (ops / release owner)

- Set in the production scope only: `SITE_ENV=production` (set), owner-confirmed `NEXT_PUBLIC_GTM_ID`, `LEAD_WEBHOOK_URL` (+ `LEAD_WEBHOOK_TOKEN` if required), server-only `OPENROUTER_API_KEY` (now set in production — 17 Dec 2026); optional `WIKIPEDIA_USER_AGENT`, `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` (shared scan and lead rate limits), `RESEND_API_KEY`/`LEAD_REPLY_FROM`.
- Vercel function region: `vercel.json` pins functions to `sin1` (committed in `1d496cf`); production deployment metadata confirms `/api/geo-scan` runs in `sin1` with `timeout: 60`, and no server-only env names appear in client bundles. The scan is stateless: no database, auth or Stripe variables.
- Keep the local smoke proof in mind: with `LEAD_WEBHOOK_URL` unset, both APIs return 503 `unconfigured` and forms redirect to error anchors — never success. Production must have the webhook set for real leads.
- Confirm consent behavior for EU/EEA/UK/mainland-China visitors and privacy-reviewed GTM tags.

### T0.5–T0.6 Deploy, verify, test leads, cut over, watch (release owner + engineering)

1. Preview shipping SHA → `BASE_URL=https://<preview> node scripts/launch/verify-production.mjs --expect=review` (must be noindex; never promote).
2. Fresh production build (with the T0.3 variables) → `BASE_URL=https://<production-deployment> CANONICAL_ORIGIN=https://www.fimmick.com node scripts/launch/verify-production.mjs --gtm=<id>` (the real GTM container check is not covered by the local 121/121 run, which had no GTM ID).
3. Controlled real lead through `/api/scan` and one through `/api/contact`; confirm receipt, locale/fields, no duplicate on retry, success copy does not confirm a meeting, and the email fallback works when no webhook is configured.
4. Real scans (T2A.6) on preview: three known public URLs (well-optimized, sparse, non-HTML/access-denied if available) in EN / 繁 / 簡; record timings (<60s), scores, check breakdown, unassessed AI behavior, rate limit (sixth rapid request → 429), invalid/private URL rejection (400), unreachable host (422), timeout handling and print-to-PDF output.
5. Attach `www.fimmick.com` / `fimmick.com`; rerun verification on `https://www.fimmick.com`; complete [`SMOKE-CHECKLIST.md`](SMOKE-CHECKLIST.md) on desktop + real iPhone Safari; submit the sitemap in GSC/Bing within 24h; watch 404s/redirects/leads/GTM/RUM and scan latency/429/5xx/OpenRouter spend for 72h; review after 2 weeks.

## 3. Phase 2A scan — T2A.6 production deployment and validation (17 Dec 2026)

**Merged & deployed:** PR [#151](https://github.com/fimmickpo/FimmickWebsite2/pull/151) (`codex/phase-2a-geo-scan`) merged into `main` as `29a3f99` at 2026-12-16 20:02 UTC. Commits: `76d46bc` (T2A.1), `3e234ad` (T2A.2), `03bb456` (T2A.3), `b3434cd` (T2A.4), `ca40bfd` (T2A.5), `1d496cf` (Vercel `sin1` region). Vercel built production deployment `fimmick-website2-o3icvapgr-fimmick.vercel.app` (`dpl_Fz6WDaKjJh7cNNQqnNbdNqVdBkG1`, `● Ready`, aliases `fimmick-website2-orcin.vercel.app`, `fimmick-website2-fimmick.vercel.app`, `fimmick-website2-git-main-fimmick.vercel.app`).

### Deployment configuration (verified)

- `vercel inspect <production> --scope fimmick -F json`: the `api/geo-scan` lambda is deployed to `["sin1"]` with `runtime: nodejs26.x`, `timeout: 60`, `memorySize: 2048`; all functions and middleware are in `sin1`. The build's `.next/server/functions-config-manifest.json` also shows `/api/geo-scan` with `maxDuration: 60`.
- Why production directly: the Vercel plan has no **Protection Bypass for Automation**, and the CLI/connector accounts lack permission to create one (403). The owner approved deploying the CI-green branch to production instead of bypassing the protected preview. No public/shareable preview link was created.
- Vercel env (verified via the Vercel API, 17 Dec 2026): production has `SITE_ENV=production` and `OPENROUTER_API_KEY` (sensitive, production target); preview has none. `LEAD_WEBHOOK_URL`, `NEXT_PUBLIC_GTM_ID`, `WIKIPEDIA_USER_AGENT` and Upstash are **not configured** (re-checked after the redeploy). A redeploy from `main` `74e3eec` (PR #153) produced production deployment `fimmick-website2-2vg0lmpwa-fimmick.vercel.app` (`dpl_GESuGZWZu87Sb1wYZ8WAMJFc4QqK`, `● Ready`, `sin1`) so the provider key took effect.

### Production validation (`https://fimmick-website2-orcin.vercel.app`)

Evidence: `C:\Users\laich\Documents\FimmickWebsite2\work\audit-t2a6\prod-validation.json`.

**HTTP / indexing**

- `/` → 307 to `/en`; `/en`, `/zh-hant`, `/zh-hans` → 200, indexable (`noindex` meta absent, no `X-Robots-Tag`); `robots.txt` allows crawling and lists `Sitemap: https://www.fimmick.com/sitemap.xml`; `sitemap.xml` → 200 (649,400 bytes).
- `/en/scan`, `/zh-hant/scan`, `/zh-hans/scan` → 200; each contains `#geo-scan`, `#geo-scan-form` and `action="/api/scan"`; no Option A "not an instant scan" disclaimer.

**Browser (Chromium against production)**

- Invalid URL shows the localized alert and no result.
- Real scan of `https://example.com/` via the production API: 200 in 1.37s → 10 F, 18 of 20 checks assessed, 17 fixes (top 3 shown), 20 checks; result title focused; keyboard Enter/Space toggles `<details>`; axe WCAG 2.2 AA + best-practice: 0 violations.
- Print: the button calls `window.print()`; the print stylesheet hides `.site-header`, `#geo-scan-form`, the consultation `.lead` section and `.gs-actions`, and shows `#geo-scan-result`.
- Consultation form `#scan-lead[action="/api/scan"]` present; "Scan another URL" clears the result; horizontal overflow 0 at 390 and 1440; zh-Hant/zh-Hans `/scan` load with scanner + consultation form; no console errors.

**API**

| Case | HTTP | Time | Result |
|---|---|---|---|
| `https://nextjs.org/` | 200 | 6.5s | 57.21 D, 18/20 assessed, 7 fixes; c18/c19 unassessed (`*_unavailable`) |
| `https://api.github.com/` (JSON root) | 502 | 0.26s | `SCAN_PAGE_UNAVAILABLE` |
| `https://www.g2.com/` (403 root) | 200 | 2.0s | `accessDenied: true`, score/grade null, 0/20 assessed, 0 fixes |
| `https://fimmick-missing-domain-2026.invalid/` | 422 | 0.10s | `SCAN_UNREACHABLE` |
| `http://127.0.0.1/`, `not a url`, bad `region` | 400 | 0.08–0.22s | `INVALID_INPUT` |
| Rapid `example.com` scans after the earlier requests | 200, 200, 429 | 0.19–0.26s | `RATE_LIMITED` on the 3rd rapid request |

- GET `/api/geo-scan` and `/api/scan` → 405 with `Allow: POST`.
- POST `/api/scan` with a valid payload and no `LEAD_WEBHOOK_URL` → **503** `{ ok: false, error: "unconfigured" }` (never success); an invalid payload → 422 with field errors.
- Note: without Upstash the scan limit is per function instance, so the exact 5-per-10-minute cap is not guaranteed across instances; 429 appeared once the same instance counted beyond 5. Configure Upstash for a shared limit.

### 20-check validation after `OPENROUTER_API_KEY` (production)

Evidence: `C:\Users\laich\Documents\FimmickWebsite2\work\audit-t2a6\prod-20-check.json` (17 Dec 2026, `https://fimmick-website2-orcin.vercel.app`).

| Case | HTTP | Time | Result |
|---|---|---|---|
| `https://nextjs.org/` (API) | 200 | 9.2s | **20/20 assessed**, 64.5 C, 8 fixes; c18 `factual_density_warn` (collection complete, qualityScore 21.5), c19 `topical_authority_pass` (topicalCoverageScore 89, 5 clusters); geo bucket 12.5/25 |
| `https://example.com/` (API) | 200 | 2.0s | **19/20 assessed**, 14.17 F, 18 fixes; c18 `factual_density_warn` (qualityScore 20.02); c19 `topical_authority_no_sitemap` → `collection: "unsupported"`, `reason: "no-input"` — correctly unassessed because the site has no sitemap, not an AI failure |
| Browser `/en/scan` (`example.com`) | 200 | 2.2s | UI shows "19 of 20 checks assessed", 20 check rows, c18 pill "Warning", c19 pill "Not assessed", counts "1 passed 1 warnings 17 failed 1 not assessed", no console errors |

- The provider-backed checks are now running: c18/c19 return real statuses/messages and `geoDetails` instead of `*_unavailable`.
- Timings remain far inside the 60-second function limit (9.2s for the well-optimised site with both AI checks assessed).

### Local real-scan validation (earlier, built review server, outbound HTTPS, no provider key)

Evidence: `C:\Users\laich\Documents\FimmickWebsite2\work\audit-t2a6\local-real-scan.json`.

| Case | HTTP | Time | Result |
|---|---|---|---|
| `https://nextjs.org/` | 200 | 9.9s | 57.21 D, 18/20 assessed, 7 fixes; c18/c19 unassessed (`*_unavailable`) |
| `https://example.com/` | 200 | 2.7s | 10 F, 18/20 assessed, 17 fixes; c18 unassessed, c19 no-sitemap |
| `https://example.com/some/path` | 200 | 0.8s | same as `https://example.com` — path normalised to the origin (matches AISO and the "homepage + public files" copy) |
| `https://api.github.com/` (JSON root) | 502 | 0.4s | `SCAN_PAGE_UNAVAILABLE` |
| `https://www.g2.com/` (403 root) | 200 | 3.0s | `accessDenied: true`, score/grade null, 0/20 assessed, 0 fixes |
| `https://www.bloomberg.com/` (403 root) | 200 | 3.5s | `accessDenied: true`, score/grade null, 0/20 assessed, 0 fixes |
| `https://fimmick-missing-domain-2026.invalid/` | 422 | 65ms | `SCAN_UNREACHABLE` |
| `http://127.0.0.1/` | 400 | 8ms | `INVALID_INPUT` |
| `not a url` | 400 | 6ms | `INVALID_INPUT` |
| `https://example.com/` + `region: "not-a-region"` | 400 | 8ms | `INVALID_INPUT` |
| Six rapid `example.com` scans from one IP | 200 × 5, 6th 429 | 0.6–1.8s | `RATE_LIMITED` on the 6th |

- `/en/scan`, `/zh-hant/scan` and `/zh-hans/scan` return 200; HTML contains `#geo-scan`, `#geo-scan-form` and `action="/api/scan"`; no Option A "not an instant scan" disclaimer.
- Timeout: no reliable public root-delay endpoint was found (httpbin's delayed paths are normalised to the root); the 15s `AbortSignal.timeout` and abort path are covered by `tests/unit/geo-scan/public-url.test.ts` / `run.test.ts` and remain to be re-checked on preview/CI.
- Print-to-PDF, keyboard/screen-reader status and mobile 360–1440px layout are covered by `tests/e2e/scan-mvp.spec.ts` (passing locally, in CI and on the production browser run above).

### CI

**Passed (PR #151):** GitHub Actions run [49880334635](https://github.com/fimmickpo/FimmickWebsite2/actions/runs/49880334635) on `1d496cf` — `checks` **success** (typecheck, lint, full vitest + hans table, CP1 gates, production build gates, review build, full Chromium Playwright including `scan-mvp`, Lighthouse mobile `/en` gate, locale 404 baseline) and `browsers` **success** (Firefox, WebKit, Mobile Safari, iPad landscape).

**Main after merge:** run [49891854248](https://github.com/fimmickpo/FimmickWebsite2/actions/runs/49891854248) on `29a3f99` was triggered at merge; the tree is identical to `1d496cf`.

### Remaining owner / ops / legal items

1. **Done:** `OPENROUTER_API_KEY` is set in Vercel Production (17 Dec 2026) and the redeploy verified the full 20 checks (20/20 assessed on `nextjs.org`). **Still open:** `LEAD_WEBHOOK_URL` is still absent from the project (re-checked after the redeploy), so the consultation form remains at the 503/email fallback; set it (+ token if required) to deliver leads. Optional: `NEXT_PUBLIC_GTM_ID`, `UPSTASH_REDIS_REST_URL`/`TOKEN` for a shared 5-per-10-minute limit, `WIKIPEDIA_USER_AGENT`.
2. Final copy + legal sign-off for scan copy, check explanations and the provider disclosure (section 1 of [`LAUNCH-CHECKLIST.md`](LAUNCH-CHECKLIST.md)).
3. `www.fimmick.com` cutover: this Vercel project's production aliases are updated (`fimmick-website2-orcin.vercel.app` etc.), but `www.fimmick.com` is not attached and remains unchanged. Use the full launch checklist, production env and `verify-production.mjs` before attaching the domain, then re-run the smoke checklist.

### Rollback / flag

- Rollback target: `fimmick-website2-p3u79gxnu-fimmick.vercel.app` (`dpl_B1XSdjRhv2uHhBdY4BRcS13n7nLX`, target `production`, aliases `fimmick-website2-orcin.vercel.app` / `fimmick-website2-fimmick.vercel.app`, built 16 Dec 2026 22:38 HKT from `main` at `688e364` — the merged Option A consultation-only `/scan`). Promote it in Vercel to revert instantly; domains and redirects revert with it.
- If only the AI-backed checks misbehave, unsetting `OPENROUTER_API_KEY` degrades c18/c19 to unassessed (18 deterministic checks remain); it does not hide the scan form. To hide the scan form or restore the Option A copy, roll back the deployment, or revert `b3434cd`/`ca40bfd`/`1d496cf` on a branch through a PR.
- Scan results are stateless, so rollback loses no scan data. Lead requests are delivered through `LEAD_WEBHOOK_URL`; nothing is stored in this app.

## 4. What the agent did and did not do

- Did: committed T2A.5 (`ca40bfd`), added `vercel.json` `regions: ["sin1"]` (`1d496cf`), pushed the branch, opened PR #151 (draft → ready) and merged it (`29a3f99`) with the owner's explicit "deploy now" approval, validated the Vercel production deployment, and updated the launch docs.
- Did not: change Vercel environment variables or deployment protection, change DNS or attach `www.fimmick.com`, submit real leads (the no-webhook POST returned 503 and delivered nothing), or complete the copy/legal sign-offs.
