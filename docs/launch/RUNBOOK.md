# Launch runbook: v5.2 site on www.fimmick.com

**Status (16 Dec 2026): Option A launch scope staged; not released.** This kit changes no DNS, domain, Vercel project or environment setting. Go-live needs Willy's own approval; an agent or a PM relaying a message is not approval.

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
| B7 | Option A launch scope: `/scan` is a GEO readiness consultation request page (no instant-scan widget, one-page result, Save PDF note or GEO account link); all public `/scan` CTAs say request/book a GEO consultation | product + engineering | Run `node scripts/v52/option-a-scan.mjs --check` and the full Option A checklist in [`LAUNCH-CHECKLIST.md`](LAUNCH-CHECKLIST.md) |
| B8 | Production launch sign-off and rollback target recorded | Willy | Complete [`LAUNCH-CHECKLIST.md`](LAUNCH-CHECKLIST.md) with owners, then record the rollback deployment |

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
- the consultation call to action or its email fallback is missing;
- a production page is `noindex`, or canonicals point to the wrong host;
- a serious mobile rendering regression;
- analytics fires twice.

1. Promote the deployment recorded in step 1. On Vercel this is instant, and domains and redirects revert with it. If the domain was moved between projects, move it back.
2. The site stores no data, so nothing is lost.
3. Record the reason, then fix it on a branch through a pull request. Never push to `main`.
