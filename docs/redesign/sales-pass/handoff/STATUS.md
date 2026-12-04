# STATUS — locked vs still-tuning (INTERNAL DRAFT, post-t1714u QC-PASS)

Date: 2026-12-04 (Asia/Hong_Kong, UTC+8). This pack is the **post-t1714u Full-Res QC-PASS INTERNAL DRAFT** website-materials zip for Claude Code review. It is **not** Willy Approve, **not** go-live, and **not** a locked final hero. Do not write to live / orcin / main / www / Credential.

## What this pack is

- Target repo: `fimmickpo/FimmickWebsite2`. Minimum base `main@7db568d` or later; rebase onto current main before any Draft PR.
- Visible copy SoT: `corpus/en/` + `corpus/zh-hant/` + the 2026-12-04 Master. Do not hand-write 简中 (`npm run i18n:hans` is a later implementation step).
- This zip must not overwrite the 10:29 review zip (SHA-256 `0383c4c29ad7ff0160faa9a9bc157af855bfeefcd387a290b055dee87ed208b6`) or the 04:26 zip (SHA-256 `a2414369a18baf33a8e06a900392dfa8ff68a939bd47ce0f64bdba86a4f59783`). Do not hand the 04:26 zip to implementation.

## Folded since the 10:29 zip

1. **v2 Astra after Cleo Full-Res QC-PASS (t1714u).** Deliverable media refreshed from the current v2 Astra tree. Official contact sheets Fiona verified:
   - icons sheet `06223270aa9bc207811664c2f65e636adbb1db2c28d447eb9dafb2e41d369986`
   - infographics sheet `bd4d3f84290aa89869e2eb4563abbec612c56b3fd9d0a99ef340c8ad81dbd5b8`
   - motion sheet `39a894e91c27be8b397dccd1bbcaa2bd082ec5aa9e6a9f35f68cf2b5d952eb56`
   - root `V2-ASTRA-SHA256SUMS` `d8a0539fc25eefa50327ce1e1ad3a1801c8f36eb21c968ba13ddf0aa62f7fad6` (134/134 OK)
   - P0 re-checks: overview-04 SVG `16d4f380…` still has 「治理型營運升級」; p11 SVG `e6635b7e…` still has 「尚未提供完全獨立的自助啟用」 and 收款=0.
2. **Tess t1706u remaining-copy** (home + products index + 12 product pages EN/zh-hant). Includes GTM file/route/source as `products__ai-gtm-os` / `/products/ai-gtm-os` / `[ai-gtm-os]`, and Online Pay-Now as future direction only (no rapid activation / 快速啟用).
3. **Tess t1710u** EN `privacy.md` + `data-deletion.md` legal rollback (unverified vendor/SLA claims → “to be confirmed”), plus zh-hant `services.md` leftover-English supporting lines fixed.
4. Pack-side alignment: JSON `source` key for GTM is `[ai-gtm-os]` (no longer `[ai-buyer-os]`). Required trilingual 301 guidance remains: old AI Buyer OS paths → `/products/ai-gtm-os` via existing `lib/redirects.ts` only (do not apply on live from this zip). Optional note only: `chrome.json` footer may add a data-deletion link — do not invent legal facts.

## Locked for this pack

- Official 12 product display names; AI GTM OS (not AI Buyer OS as a display name).
- About: 「18 年以上（2008 年起）」 / 18+ years (since 2008); FIMMICK CRM ≠ AI CRM.
- GEO CTA: **Start a GEO readiness scan** / **開始 GEO 就緒度體檢**. No 免費 / free. D3 still unanswered.
- GEO how-it-works 0–100 score and A+ to F grades retained as product specification (not a 100% promise).
- AI SME Solution Online Pay-Now is not independently GA; future onboarding direction only; CTA book a 20-minute call / 預約 20 分鐘諮詢.
- Legal `待確認` / “to be confirmed” placeholders remain; do not invent vendor/SLA facts.
- D1–D7 in `decisions.csv` remain unanswered.
- Solutions hub: reuse already-merged PR #62 badges; do not mix 12-product icons into solutions.
- New media only to `public/media/brand/products/{icons,infographics,motion}/`. Do not overwrite emblem/banner paths. Do not replace homepage hero-orb-v2 with product loops. Official art colour Astra green `#7FB53A` (do not retint to live `#8BC540`).
- `/products/aip` and `/products/crm-ops` slugs unchanged; zero bare AIP chips.

## Visual status after QC-PASS

Icons / infographics / motion in `assets/` are the QC-PASS deliverable set (106 files), INTERNAL DRAFT. Contact sheets live under `review/contact-sheets/` only — never copy into `public/`.

Non-blocking residuals (do not treat as MUST-FIX or reopen design): overview-01 group B still densest; p06 icon slightly tight at 64px; p11 stair still has air above; p02 motion gate is light-grey stroke not the infographic green fill.

## Not go-live

Open only a `feat/...` Draft PR after owner review. Never push/merge `main`. Preview stays `noindex`. Do not apply redirects on live from this pack alone.
