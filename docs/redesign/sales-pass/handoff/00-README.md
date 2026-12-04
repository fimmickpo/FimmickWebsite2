# FimmickWebsite2 — Claude Code website materials (INTERNAL DRAFT, for review)

**Status:** INTERNAL DRAFT review pack after **t1714u Full-Res QC-PASS**, 2026-12-04 (Asia/Hong_Kong, UTC+8). For Claude Code website-update materials review only. **Not** Willy Approve. **Not** go-live. Do not push, merge `main`, deploy, change production/DNS/env, write live/orcin/www/Credential, or overwrite the 10:29 or 04:26 zips.

**Target repo:** `fimmickpo/FimmickWebsite2` (Next.js 16 / React 19 / TypeScript).  
**Minimum base:** `main@7db568d` or later. Before starting, Claude Code **must re-check the then-current `main` SHA and rebase** onto it — `main` may have moved since this pack was built.

This file is the **sole entry point**. Read it first, then follow the single work order in `CLAUDE-CODE-BATCH-MANIFEST.md`.

---

## What to read, in this order

1. This file (`00-README.md`) — scope, hard no-gos, how to split copy vs media.
2. `STATUS.md` — what is locked vs still-tuning (especially v2 Astra visuals).
3. `CLAUDE-CODE-BATCH-MANIFEST.md` — the **sole** work order and mapping tables.
4. `03-IMPLEMENTATION-BRIEF.md` — acceptance checks and stop-and-ask rules.
5. `OWNER-FILL-CHECKLIST.md`, `decisions.csv`, `evidence-tracker.csv` — unanswered owner items; do not invent answers.
6. `corpus/en/` and `corpus/zh-hant/` — visible copy source of truth for this pass.
7. The repo README section “Changing copy, routes or chrome: regenerate fixtures in this order”.

`01-PROMPT.md` is the sole kick-off prompt to paste. It points at the Manifest work order only.

`review/02-REVIEW.md` explains *why* (sales findings). If it conflicts with `corpus/` or the 2026-12-04 product Master, **corpus + the 12-04 Master win**. Do not apply `02-REVIEW.md` §7 as the copy source. `review/04-MATERIALS.md` is a materials inventory for context. `reference/` holds Tess v2 / Bonnie drafts for human review. `review/contact-sheets/` is for visual review only. **None of `review/` or `reference/` is copied into `public/`.**

---

## How to place this pack in the repo (split — do not copy media into docs/)

- Copy **text and checklists only** into `docs/redesign/sales-pass/handoff/`: `00-README.md`, `01-PROMPT.md`, `CLAUDE-CODE-BATCH-MANIFEST.md`, `03-IMPLEMENTATION-BRIEF.md`, `OWNER-FILL-CHECKLIST.md`, `STATUS.md`, `SHA256SUMS`, `decisions.csv`, `evidence-tracker.csv`, `case-records.csv`, and `corpus/`.
- Do **not** copy `assets/` (106 media files), `review/`, `reference/`, or `PACK-STRUCTURE-FOR-REVIEW.md` into `docs/`. That would commit large binaries to the docs tree and duplicate them later in `public/`.
- When (and only when) `STATUS.md` says visuals have QC-PASS, copy media exactly as `CLAUDE-CODE-BATCH-MANIFEST.md` §5 into `public/media/brand/products/{icons,infographics,motion}/`. Until then, only reserve slots.

---

## Single work sequence

Follow `CLAUDE-CODE-BATCH-MANIFEST.md` only:

1. Copy merge: write `corpus/en` + `corpus/zh-hant` into `content/v52/pages/*.json` (and catalog / meta descriptions).
2. Required 301 and chrome updates (same must-do PR as the GTM rename).
3. Asset wiring **only after** Cleo QC-PASS (today after 13:32 HKT). Pre-QC images may only reserve slots.
4. `npm run i18n:hans` (never hand-write 简中 / `/zh-hans`).
5. Regenerate fixtures in the **repo README order**. Never relax a gate.
6. QA and a Draft PR on a `feat/...` branch.

---

## Official names and routing

The 12 official display names are: GEO / AI SEO; AI Website / AI eCommerce Site; AI Content Studio; AI Content Calendar; AI Ad Copilot; AI Social Listening / Insight Discovery; AI CRM; AI Ops; FIMMICK AI Platform; AI GTM OS; AI SME Solution; AI Creator Studio (subtitle: Brand-Side KOC Programme Studio / 品牌端 KOC 計劃管理工作室).

- **AI GTM OS** is the visible name. Corpus files and routes in this pack use `products__ai-gtm-os.md` and `/products/ai-gtm-os`. The live JSON key / old slug is still `ai-buyer-os` until you rename it. **Required:** trilingual 301 `/[locale]/products/ai-buyer-os` → `/[locale]/products/ai-gtm-os` in the existing `lib/redirects.ts` (via `next.config.ts`). Do not invent a second redirect system. Do not write `vercel.json`.
- **FIMMICK CRM** (sister brand) is not **AI CRM** (official product). Keep that distinction on About.
- Do not show a bare `AIP` chip. `/products/aip` stays a live page until the owner agrees an optional slug change. Display name is FIMMICK AI Platform.
- Keep the existing trilingual 301 `/services/ai-training` → `/seminars`. Do not ship `services__ai-training.md` as a public page.

---

## Hard no-gos

- Do not run two work orders. Ignore any older “start at WP-3 from `02-REVIEW.md` §7” sequence. This pack’s kick-off and Manifest are the only sequence.
- Do not use `02-REVIEW.md` §7 or the older `FIMMICK-12-products-filled.md` to overwrite 12-04 corpus claims. The 2026-12-04 Master is the product source of record; the old filled table is auxiliary only when it does not conflict.
- Do not hand-write `/zh-hans` or 简中. Only `npm run i18n:hans`.
- Do not change the Home hero before `docs/v52/hero-lock` is unlocked; do not change `legal.json` before legal sign-off; do not fill `[square brackets]` / `[方括號]` or `待確認`.
- Decision **D3** (whether the GEO readiness scan may be called free) is still unanswered. Keep CTAs **Start a GEO readiness scan** / **開始 GEO 就緒度體檢**. Never restore “Scan your site for free”, `免費體檢`, or “free GEO” / `免費 GEO`.
- **AI SME Solution** Online Pay-Now is **not** independently generally available. Do not claim a fully self-serve live activation, “open the workspace through Online Pay-Now”, `可以 Online Pay-Now 開通工作區`, rapid activation / 快速啟用, or CTAs “Pay now” / `立即開通`. Use the corpus wording. NEW-002 “direct online checkout” / 「即時付款」 is the **client storefront** checkout, not FIMMICK’s own activation payment.
- Do not treat pre-QC v2 Astra art as final, already complete, or ready to ship. Do not bake copy back into images.
- Do not change tests or relax gates just to go green.
- Do not merge a Draft PR to `main`, and do not touch production, DNS, env, or alias. Preview must stay `noindex` with `robots.txt Disallow: /`.
- Before writing JSON, strip every `<!-- asset*: -->` comment. Never commit absolute workspace paths into the repo.
- Do not overwrite already-merged PR #62 solution/service/dark plates under `public/media/brand/` unless `STATUS.md` explicitly says they are being replaced. New 12-product visuals go only to `public/media/brand/products/{icons,infographics,motion}/`. Archive `emblems/10-ai-buyer-os.svg`; never republish under that old filename.

---

## What this bundle contains

| Path | Role |
| --- | --- |
| `00-README.md` | This entry file |
| `01-PROMPT.md` | Sole kick-off prompt |
| `CLAUDE-CODE-BATCH-MANIFEST.md` | Sole work order and mappings |
| `03-IMPLEMENTATION-BRIEF.md` | Acceptance and stop-and-ask |
| `STATUS.md` | Locked vs still-tuning |
| `OWNER-FILL-CHECKLIST.md`, `decisions.csv`, `evidence-tracker.csv` | Owner items (D1–D7 still unanswered) |
| `corpus/en`, `corpus/zh-hant`, `corpus/page-index.csv`, `case-records.csv` | Visible copy and indexes |
| `assets/02-icons`, `assets/03-infographics`, `assets/04-motion` | 106 v2 Astra files (same names as the earlier pack; contents replaced). **仍在微調／INTERNAL DRAFT** |
| `SHA256SUMS` | Hashes for `assets/` and main copy sources |
| `PACK-STRUCTURE-FOR-REVIEW.md` | Human review of how the zip is packed (Traditional Chinese) |
| `reference/` | Tess v2, Bonnie hooks, 13-page PDF — review only |
| `review/` | Contact sheets, 02-REVIEW, 04-MATERIALS, Astra notes — review only; never copy to `public/` |

Everything an implementer needs for this pass is in this zip (plus the repo). Off-repo brand guideline and evidence still follow the checklist: do not invent missing proof.

Honesty, evidence, 您 / no-`!` rules still apply. 简中 remains generated with `npm run i18n:hans`.
