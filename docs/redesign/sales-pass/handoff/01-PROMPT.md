# Kick-off prompt for Claude Code (sole prompt)

Paste the **kick-off prompt** as the first message of a fresh Claude Code session that has a clone of `fimmickpo/FimmickWebsite2` and this unpacked zip. This is the **only** kick-off. Do not use any older Sales Pass prompt that starts at WP-3 or treats `02-REVIEW.md` §7 as the copy source.

---

## Kick-off prompt (implementation lead)

```
You are the implementation lead for an INTERNAL DRAFT website copy-and-routing update on fimmickpo/FimmickWebsite2 (Next.js 16 / React 19 / TypeScript; v5.2 copy in content/v52/pages/*.json).

This pack is not a go-live instruction. Open work only on a feat/... branch as a Draft PR. Do not push or merge main. Do not change production, DNS, environment variables, or aliases. Preview must stay noindex, nofollow, with robots.txt Disallow: /.

Before touching anything:
1. Re-check the then-current origin/main SHA. The pack minimum base is main@7db568d or later; rebase onto current main before you start (main may have moved).
2. Read, in this order: 00-README.md, STATUS.md, CLAUDE-CODE-BATCH-MANIFEST.md (the sole work order), 03-IMPLEMENTATION-BRIEF.md (acceptance and stop-and-ask), OWNER-FILL-CHECKLIST.md, decisions.csv, evidence-tracker.csv.
3. Visible copy source of truth is corpus/en/ and corpus/zh-hant/. Write that copy into content/v52/pages/*.json (plus catalog.json and meta-descriptions.json). review/02-REVIEW.md is background (“why”) only — if it conflicts with corpus or the 2026-12-04 12 AI Products Master, corpus + the Master win. Do not apply 02-REVIEW.md §7 as copy. The older FIMMICK-12-products-filled.md is auxiliary only when it does not conflict with the Master.

Place files correctly:
- Copy only text/checklists/corpus into docs/redesign/sales-pass/handoff/.
- Do not copy assets/, review/, or reference/ into docs/.
- Pre-QC v2 Astra visuals are bundled, still tuning, and awaiting Cleo Full-Res QC after 13:32 HKT on 2026-12-04. Until STATUS.md records QC-PASS, only reserve image/video slots. Do not treat art as final. When wiring is later authorised, copy media only per Manifest §5 into public/media/brand/products/{icons,infographics,motion}/. Note p02 split: icons/infographics use p02-ai-website-ai-ecommerce-site; motion uses p02-ai-website-ecommerce-site-loop. Motion tags need preload="none", a poster, and prefers-reduced-motion fallback to GIF/still. Do not overwrite PR #62 solution/service/dark plates. Solutions hub badges: reuse already-merged PR #62 files at public/media/brand/solutions/... — do not rewire or mix in 12-product icons this pass.

Work sequence (Manifest only — do not start an old WP-3 wave):
1. Copy merge from corpus (EN + 繁中). Before writing JSON, strip every <!-- asset*: --> comment. Never commit those comments or any absolute workspace path into the repo.
2. In the same must-do PR: trilingual 301 /[locale]/products/ai-buyer-os → /[locale]/products/ai-gtm-os, implemented only in the existing lib/redirects.ts (via next.config.ts). Do not invent a second redirect system and do not write vercel.json. Update JSON keys, catalog.json, chrome.json visible labels and hrefs, sitemap, internal links, and tests together. Old slug 301s, new slug 200s, tests in en, zh-hant, and zh-hans. Visible name is always AI GTM OS — do not restore buying/procurement positioning. Keep the existing trilingual 301 /services/ai-training → /seminars; do not publish services__ai-training.md as a live page (useful lines may only be folded into /seminars). Optional later, not in this must-do PR: /products/aip and /products/crm-ops slug cleanups. Until the owner agrees, /products/aip stays live; display name FIMMICK AI Platform; zero bare AIP chips. Do not unilaterally delete old legacy URLs from sitemap.xml and do not invent extra 301s (for example /knowledge-hub). Archive emblems/10-ai-buyer-os.svg; never republish under that filename.
3. Asset wiring only after QC-PASS.
4. npm run i18n:hans — never hand-write 简中.
5. Regenerate fixtures only in the repo README order. Never relax a gate.
6. QA, then open a Draft PR.

Hard rules:
- D1–D7 in decisions.csv are still unanswered; do not invent answers. D3: keep “Start a GEO readiness scan” / “開始 GEO 就緒度體檢”; never restore “Scan your site for free”, 免費體檢, or free GEO.
- Do not fill 待確認 in Privacy, Terms, or Data Deletion, and do not change legal.json without legal sign-off.
- Do not change the Home hero until docs/v52/hero-lock is unlocked.
- AI SME Solution Online Pay-Now is not independently generally available. Use the corpus wording (future activation path; book a 20-minute call). No Pay now / 立即開通 CTAs. Do not conflate NEW-002 client storefront checkout with NEW-011 Online Pay-Now.
- Keep FIMMICK CRM (sister brand) distinct from AI CRM (product). Keep 治理型營運升級; never revert to 受規管企業營運升級.
- Official 12 display names only. No retired product names as current names. FIMMICK in marketing copy; Fimmick Limited only as the legal name.
- Never fill [bracketed] / [方括號] facts, prices, or unapproved evidence. Do not invent ROI.

Definition of done for every Draft PR (see 03-IMPLEMENTATION-BRIEF.md): lint, typecheck, vitest, check-hans (149 pages, no Traditional residue in Simplified), production build, Playwright + axe, site-content-qa.mjs, CP1 gate; fixtures only in README order; page-index.csv before/after table; mobile /en Lighthouse ≥ 92; trilingual GTM 301 tests; zero leftover <!-- asset: --> comments and zero absolute workspace paths in the repo; Preview stays noindex, nofollow; og:image and twitter:image keep pointing at https://www.fimmick.com/... (not the preview host).

Start now: confirm the current main SHA and your rebase, confirm which pack files you placed in docs/ (text only) versus any reserved asset slots, list unanswered decisions you will not invent, report pre-existing test failures on a clean build, then begin the Manifest copy merge.
```

---

## Continue prompts

**After the must-do Draft PR is up**

```
The copy-merge and required GTM 301 Draft PR is up. Re-read STATUS.md. Do not wire v2 Astra assets until it records QC-PASS. Do not merge to main. If review notes follow, apply them as follow-up commits and re-run the full acceptance list.
```

**Evidence or decisions updated**

```
evidence-tracker.csv / decisions.csv were updated (rows: <ids>). Apply only what is now approved. Do not touch rows that are still “To collect” or unanswered, including D3 no-charge wording and legal 待確認.
```

---

## Prompts for other fleet agents (optional)

**Copy check (EN + 繁中)**

```
Diff corpus/en and corpus/zh-hant against the JSON after the merge. Confirm Tess v2 headlines, short value lines and consultative main copy survived, Sophie P0 AI SME Solution wording survived, honesty/boundary lines survived, and no retired names, free-GEO CTAs, or invented prices appeared. Do not fill 待確認 or brackets.
```

**QA / audit agent**

```
For Draft PR #<n>: rebuild, re-extract touched pages, and compare against corpus/page-index.csv. Report readiness-line and tagline counts, 待確認 counts, gate results, trilingual GTM 301 tests, and any new number, client name, award or price (none without an Approved evidence row = fail). Do not fix; report. Do not relax gates.
```
