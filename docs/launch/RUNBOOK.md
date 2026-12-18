# Launch runbook: v5.2 site on www.fimmick.com

**Status (19 Dec 2026 HKT): `main` is at `e5fe5d0` and the project's production alias `https://fimmick-website2-orcin.vercel.app` serves production deployment `fimmick-website2-kcwwevhuw-fimmick.vercel.app` (READY, built 18 Dec 2026 15:29 UTC).** Read-only `verify-production.mjs` passes 121/121 on the alias. Production env has only `SITE_ENV` and `OPENROUTER_API_KEY`; `LEAD_WEBHOOK_URL`, `NEXT_PUBLIC_GTM_ID` and Upstash are not set, both lead endpoints return 503 `unconfigured` to a controlled test (nothing sent), and no GTM container loads. **`www.fimmick.com` and `fimmick.com` are still attached to the separate `fimmick-studio` project (Cloudflare DNS) and serve the old site, so cutover has not happened.** Go-live and domain cutover need Willy's own explicit approval; an agent or a PM relaying a message is not approval. Current evidence: [`T6-launch-activation.md`](../track-6/T6-launch-activation.md).

This file is the short, current procedure. The full history, the environment variable table and the Content Security Policy notes stay in [`docs/redesign/release-runbook.md`](../redesign/release-runbook.md); read its "Production environment" table before step 3.

## Before launch day

| # | Item | Who | How to check |
|---|---|---|---|
| B1 | CI green on the commit that ships: every step, including Playwright on all five projects and the Lighthouse gate | engineering | GitHub Actions on the PR head |
| B2 | Copy reread: no staff notes, roadmap notes, writer instructions or draft markers on public pages | content owner | `npx vitest run tests/unit/editorial-notes.test.ts tests/unit/meta-descriptions.test.ts tests/unit/llms.test.ts`, then `node scripts/content/assert-public-copy.mjs` on a production build |
| B3 | `Sitemap:` line in `robots.txt` (R1) | engineering | Done in code (phase 3, 8 Dec 2026): `app/robots.ts` writes `Sitemap: https://www.fimmick.com/sitemap.xml` on production builds only, so review builds stay without it. Check with `verify-production.mjs`; `--sitemap-line=optional` is no longer needed on a production build. |
| B4 | GTM container ID confirmed by the owner | owner | `--gtm=<id>` on `verify-production.mjs` |
| B5 | Lead webhook and auto-reply settings decided (or left unset on purpose: the forms then answer with the email address) | owner | see the release runbook's environment table |
| B6 | Open content decisions the phase 2 audit left to the owner (`docs/audit-2026-12/phase-2.md`, "Left for the owner"; updated in phase-3.md and phase-4.md, "Still for the owner") | owner | read and decide; the live launch checklist names the remaining sign-offs |
| B7 | Phase 2A scan scope: `/scan` offers the free, stateless GEO readiness scan (`POST /api/geo-scan`, up to 20 checks, inline score/grade/fixes/check details, browser Print / Save as PDF) with the optional consultation form posting to `/api/scan` below it; no accounts, saved history, share links or citation guarantees; public `/scan` CTAs keep the consultation label during the MVP | product + engineering | `node scripts/v52/geo-scan-check.mjs`, `node scripts/v52/geo-scan-content.mjs --check`, `node scripts/v52/assert-scan-bundle.mjs` (after the production build), and the full checklist in [`LAUNCH-CHECKLIST.md`](LAUNCH-CHECKLIST.md) |
| B8 | Production launch sign-off and rollback target recorded | Willy | Complete [`LAUNCH-CHECKLIST.md`](LAUNCH-CHECKLIST.md) with owners, then record the rollback deployment |

**Scan environment (Phase 2A):** required in the production scope; `SITE_ENV=production` and `OPENROUTER_API_KEY` are now set (full 20 checks verified 17 Dec 2026); the rest below are still optional/open (see the release runbook table for the full list):

- `OPENROUTER_API_KEY` — server-only, confirmed for launch so all 20 checks run (c18 factual density + c19 topical authority). Without it, those two checks return unassessed and the 18 deterministic checks still run; provider outages never count as customer-site failures.
- `WIKIPEDIA_USER_AGENT` — optional contact user agent for Wikipedia / Tranco authority lookups; defaults to `FimmickWebsite2/1.0 (https://www.fimmick.com)`.
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` / `KV_REST_API_TOKEN`) — optional shared store so the scan limit (5 scans per IP per 10 minutes, scope `geo-scan`) and lead-form limit (5 per IP per 10 minutes) apply across instances; otherwise the per-instance fallback applies.
- `/api/geo-scan` sets `maxDuration = 60` and `vercel.json` pins functions to `sin1` (Singapore); both were verified on the production deployment with `vercel inspect https://fimmick-website2-orcin.vercel.app --scope fimmick` (`api/geo-scan`: `deployedTo: ["sin1"]`, `timeout: 60`, `nodejs26.x`). No database, auth or Stripe variables are used: scan results are stateless.

## Launch procedure

1. Record the current production deployment of `www.fimmick.com` as the rollback target (deployment URL and ID).
2. Build the shipping commit as a **preview** and check it as a review build:

   ```powershell
   $env:BASE_URL="https://<preview>.vercel.app"; node scripts/launch/verify-production.mjs --expect=review
   ```

   Every check must pass: the preview is `noindex`, and robots blocks crawling. Do not promote a preview: indexability is decided at build time.
3. In the project that will serve `www.fimmick.com`, set the production variables (release runbook) with `SITE_ENV=production`, and build the same commit as a **production** deployment.
4. Before moving the domain, check the production deployment on its own URL:

   ```powershell
   $env:BASE_URL="https://<production-deployment>.vercel.app"; $env:CANONICAL_ORIGIN="https://www.fimmick.com"; node scripts/launch/verify-production.mjs --gtm=<id>
   ```

5. Attach `www.fimmick.com` and `fimmick.com`, then run step 4 again with `BASE_URL=https://www.fimmick.com`, and work through [`SMOKE-CHECKLIST.md`](SMOKE-CHECKLIST.md) by hand in a real browser.
6. Within 24 hours: submit `https://www.fimmick.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools; watch 404s, redirect errors and the field vitals (`node scripts/monitoring/rum-summary.mjs`, see `docs/monitoring.md`).

## What `verify-production.mjs` checks

Plain HTTP requests, no browser, nothing submitted:

- `/` answers 307 to `/en`.
- Fifteen key pages (home, products, solutions, services and contact, in each language) return 200 and:
  - are indexable (production) or `noindex` (review);
  - have a self-canonical on the canonical origin;
  - link `mailto:business@fimmick.com` (the email fallback beside the on-site consultation form);
  - send HSTS and a Content-Security-Policy;
  - have no Calendly link;
  - load the GTM container exactly once when `--gtm` is given.
- `robots.txt` allows crawling (production) and keeps `/api/` private; `sitemap.xml` lists only canonical-origin URLs.
- `llms.txt` and `llms-full.txt` load and link pages on the host that served them.
- Six retired URLs reach their new page in one hop.
- An unknown path answers 404.

It exits 1 on any failure. On a local production build (8 Dec 2026), it passed 120 of 120 checks, with `--sitemap-line=optional`; since phase 3 the production build has the Sitemap line, so the flag is not needed.

## Rollback

Roll back when any of these happens:

- widespread 5xx errors, or 404s on key routes;
- the scan form/result, the consultation call to action, or its email fallback is missing;
- `/api/geo-scan` fails for ordinary public sites (for example misconfigured key/provider or runtime errors), or scans routinely exceed the 60-second budget;
- a production page is `noindex`, or canonicals point to the wrong host;
- a serious mobile rendering regression;
- analytics fires twice.

1. Promote the deployment recorded in step 1. On Vercel this is instant, and domains and redirects revert with it. If the domain was moved between projects, move it back.
2. The site stores no scan results or account data, so nothing is lost. (Consultation requests are delivered through `LEAD_WEBHOOK_URL`; nothing is held in this app.)
3. Record the reason, then fix it on a branch through a pull request. Never push to `main`.

**Scan rollback / flag:** there is no runtime kill switch for the scan form. Promote the previous production deployment — `fimmick-website2-p3u79gxnu-fimmick.vercel.app` (`dpl_B1XSdjRhv2uHhBdY4BRcS13n7nLX`, the Option A consultation-only `/scan` built from `688e364`) — to revert the scan surface; scan results are stateless. The current production deployment is `fimmick-website2-2vg0lmpwa-fimmick.vercel.app` (`dpl_GESuGZWZu87Sb1wYZ8WAMJFc4QqK`, from `main` `74e3eec`). Unsetting `OPENROUTER_API_KEY` only degrades c18/c19 to unassessed (the 18 deterministic checks remain) and does not hide the form.
