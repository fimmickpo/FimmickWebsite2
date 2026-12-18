# Track 6 — launch and measurement: status check

Checked 19 December 2026 HKT (18 December 2026 UTC) against the Vercel project `fimmick-website2`. This is a launch-readiness status, not a deployment approval.

## Production alias

- `main` is at `e5fe5d0` (PR #166, GEO copy review).
- The production alias `https://fimmick-website2-orcin.vercel.app` resolves to production deployment `fimmick-website2-kcwwevhuw-fimmick.vercel.app`: target `production`, state `READY`, created 2026-12-18 at 15:29:42 UTC. The GitHub Vercel status for `e5fe5d0` points at the same deployment.
- The live `/zh-hans/products/geo` HTML contains the merged copy-review sentences (`重复使用同一组买家问题`, `两者可以独立出现`, `通过链接带来的访问`, `收到新咨询时`).
- `BASE_URL=https://fimmick-website2-orcin.vercel.app node scripts/launch/verify-production.mjs --sitemap-line=optional` passed **121/121** checks. The read-only run covered the three locales, canonical URLs on `https://www.fimmick.com`, HSTS/CSP headers, robots, sitemap, `llms.txt`, `llms-full.txt`, legacy redirects and a 404. It did not pass a `--gtm` check because there is no production GTM container yet.
- Function configuration on the current deployment: `api/geo-scan` is in `sin1`, `nodejs26.x`, timeout 60s; `api/scan` and `api/contact` are in `sin1`, `nodejs26.x`, timeout 300s.

## Production environment

`npx vercel env ls production --scope fimmick` listed only two project variables:

- `SITE_ENV` (Production)
- `OPENROUTER_API_KEY` (Production)

Not listed for Production: `LEAD_WEBHOOK_URL`, `LEAD_WEBHOOK_TOKEN`, `NEXT_PUBLIC_GTM_ID`, `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`, `WIKIPEDIA_USER_AGENT`, `RESEND_API_KEY`, `LEAD_REPLY_FROM`. No live page HTML contains a `googletagmanager.com/gtm.js` container.

## Lead endpoint check

One controlled JSON POST was sent to each live endpoint with `Accept: application/json`, a clearly marked test identity, the public `business@fimmick.com` address, and `source: "ai-assistant"` on `/api/scan`. Both returned **503** with `{"ok":false,"error":"unconfigured"}`:

| Endpoint | Status | Response | Effect |
|---|---|---|---|
| `/api/scan` | 503 | `{"ok":false,"error":"unconfigured"}` | Not delivered |
| `/api/contact` | 503 | `{"ok":false,"error":"unconfigured"}` | Not delivered |

`lib/lead-handler.ts` returns before calling `fetch` when `LEAD_WEBHOOK_URL` is unset, so no lead was sent, no auto-reply was triggered, and nothing was lost. Lead delivery, CRM receipt, the AI-assistant source value in the destination, duplicate-on-retry behaviour and the acknowledgement email remain **unverified** until the owner supplies a production webhook URL (and token if required) and a redeploy picks it up.

## Public domain

`npx vercel domains inspect fimmick.com --scope fimmick` shows the public domain is attached to a different Vercel project on the same account:

| Project | Domains |
|---|---|
| `fimmick-studio` (current public site) | `www.fimmick.com`, `fimmick.com`, `preview.fimmick.com` |
| `ads-copilot` | `ads-copilot.fimmick.com` |

Nameservers are Cloudflare (`ben.ns.cloudflare.com`, `lara.ns.cloudflare.com`). Live checks:

- `https://fimmick.com/` → `301 https://www.fimmick.com/`
- `https://www.fimmick.com/` → `308 /en/`
- `https://www.fimmick.com/en/` returns 200 from `fimmick-studio` with the old title `FIMMICK | Build your AI workforce. Not just another AI tool`.
- `https://www.fimmick.com/en/products/geo` and `/zh-hans/products/geo` return 404 on the old site.

The `fimmick-website2` production alias still serves 121/121 checks, but **`www.fimmick.com` is not on this project and no cutover was attempted**. Moving it would change the live company site and needs the owner's explicit cutover approval, access to the Cloudflare DNS records, and removal/reassignment of the domain from `fimmick-studio`.

## What remains owner-gated

- Content/product sign-off for the `/scan` copy and the rewritten GEO product page; the editorial copy review passed but named native sign-off is not recorded.
- Legal/privacy/consent approval, including `NEW_CONSENT_COPY_FOR_APPROVAL` and the cookie-policy link to `#cookie-settings`.
- `LEAD_WEBHOOK_URL` (+ token if required) in Production, then the controlled lead checks and CRM receipt confirmation.
- Owner-confirmed `NEXT_PUBLIC_GTM_ID`, then a production redeploy, GTM container check and consent behaviour verification.
- Optional shared Upstash rate-limit variables.
- Publishing the GEO methodology page: scoring weights, named crawlers and check-set version still need approval. It stays unlinked and noindex.

## Cutover sequence once the owner unblocks the above

1. Configure the missing Production environment variables on `fimmick-website2` and redeploy the shipping commit; confirm the alias is serving it.
2. Re-run `BASE_URL=https://fimmick-website2-orcin.vercel.app node scripts/launch/verify-production.mjs --gtm=<id>` and confirm one GTM container load per page.
3. Submit one controlled test to `/api/scan` (including `source: ai-assistant`) and `/api/contact`; confirm receipt in the destination with the right locale/source and no duplicate on retry.
4. With owner approval, move `www.fimmick.com` and `fimmick.com` from `fimmick-studio` to `fimmick-website2` in Vercel and update the Cloudflare DNS records as required; record `fimmick-studio` as the rollback target.
5. Run `verify-production.mjs` on `https://www.fimmick.com`, complete `docs/launch/SMOKE-CHECKLIST.md` on desktop and a real iPhone, and submit `https://www.fimmick.com/sitemap.xml` to Google Search Console and Bing Webmaster Tools.
6. Observe 404s, redirects, lead delivery, GTM events, scan latency/errors and OpenRouter spend for 72 hours.
7. Repeat the six fixed AI visibility prompts 30 days after public-domain cutover and record the result in the Track 2 protocol; publish the first monthly lead report only when there are enough samples.

## Status at a glance

| Area | State |
|---|---|
| Production alias on merged `main` | Done — `e5fe5d0`, production deployment `fimmick-website2-kcwwevhuw-fimmick.vercel.app` (READY, 18 Dec 2026 15:29 UTC) |
| Read-only production verification | 121/121 on alias; GTM check not applicable (no container) |
| Lead delivery + AI-assistant source | Blocked — both endpoints return 503 `unconfigured`; no lead sent |
| Production GTM | Blocked — no `NEXT_PUBLIC_GTM_ID`, no container in HTML |
| Public domain cutover | Not done — `www.fimmick.com` still on `fimmick-studio` (old site) |
| Owner copy/legal sign-offs | Open — not signed by this engineering check |
| 30-day AI visibility rerun | Not due until after public-domain cutover |
