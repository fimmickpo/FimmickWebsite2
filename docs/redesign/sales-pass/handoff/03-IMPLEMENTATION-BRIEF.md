# FimmickWebsite2 — Implementation brief for this INTERNAL DRAFT pass

**This brief is for acceptance checks and stop-and-ask rules.** The **sole work order** is `CLAUDE-CODE-BATCH-MANIFEST.md`. Do not start the older Sales Pass “Wave 1 / WP-3 first” sequence, and do not use `review/02-REVIEW.md` §7 as the copy source.

Base: `fimmickpo/FimmickWebsite2`, minimum `main@7db568d` or later. Re-check the then-current `main` SHA and rebase before starting. `review/02-REVIEW.md` remains background (“why”) only; if it conflicts with `corpus/` or the 2026-12-04 Master, **corpus + the Master win**.

## Goal of this pass

Merge the refreshed corpus (Tess v2 consultative copy, with Sophie fact-gate P0) into `content/v52/pages/*.json`, ship the required AI GTM OS 301, keep honesty and legal placeholders intact, and open a **Draft PR** only. This is not go-live. Visual wiring waits on Cleo QC-PASS after 13:32 HKT on 2026-12-04.

## Ground rules (binding)

1. **No invented facts.** A figure, price, client name, logo, award, testimonial, date or team size ships only if its row in `evidence-tracker.csv` is "Approved" with approver and date. Draft copy marks these in [square brackets]; a bracket left unfilled means the sentence or element is left out, not guessed. Do not fill `待確認`.
2. **Product claims** must match the **2026-12-04 12 AI Products Master** and this pack’s `corpus/`. The earlier filled product sheet and the ALLOW-LIST remain supporting references only where they do not conflict. Keep each product’s required limit lines in the “What stays with your team” / 「由您的團隊把關」 block.
3. **Languages.** Author EN and 繁中 together. 简中 only via `npm run i18n:hans` (and `node scripts/build-noto-subset.mjs` when new characters appear). Brand guideline v0.3.4c §6: no "!", 您 not 你, 書面語, no hype, "guarantee" only negated.
4. **Locked areas.** Heroes are locked (`docs/v52/hero-lock/`): change hero copy only after the owner records the unlock in the PR. Legal bodies (`content/v52/pages/legal.json`) change only with legal sign-off — **not in this pass**. Leave Privacy, Terms and Data Deletion `待確認` placeholders untouched.
5. **Fixtures and gates.** Follow the README order exactly. Never relax a gate or hand-edit a fixture. Every fixture diff is explained in the PR.
6. **Branches.** One Draft PR from a `feat/...` branch for this must-do pass. Never push or merge `main`. No production, DNS, env or alias changes. Preview stays `noindex, nofollow` with `robots.txt Disallow: /`.
7. **Decisions.** D1–D7 in `decisions.csv` are still unanswered. Do not invent answers. D3: keep “Start a GEO readiness scan” / “開始 GEO 就緒度體檢”; never restore free / 免費 CTA wording.
8. **Redirects.** Edit only existing `lib/redirects.ts` (via `next.config.ts`). Do not invent a second redirect system and do not write `vercel.json`.
9. **Comments and paths.** Strip every `<!-- asset*: -->` comment before writing JSON. Never commit absolute workspace paths into the repo.
10. **Visuals.** Pre-QC v2 Astra art may only reserve slots. Do not treat it as final. See `STATUS.md`.

## Definition of done (every Draft PR)

- `npm run lint`
- `npm run typecheck`
- `npx vitest run`
- `npm run i18n:hans` then `node scripts/i18n/check-hans.mjs` (149 pages; no Traditional residue in Simplified)
- Production build (`SITE_ENV=production npm run build`) then Playwright + axe
- CP1 gate (`node scripts/v52/assert-cp1-build-output.mjs --expect=production --checks=nav,notes,routes` and any baseline / locale-404 scripts the repo README requires)
- `node scripts/content/site-content-qa.mjs`: no new "fix" findings
- Fixtures regenerated only in the README-specified order; no gate relaxed; every fixture diff explained
- Before/after table from `corpus/page-index.csv` for pages touched
- Mobile `/en` Lighthouse ≥ 92
- Specials: trilingual GTM 301 tests (old slug 301, new slug 200) in `en`, `zh-hant`, `zh-hans`; existing `/services/ai-training` → `/seminars` preserved
- Zero leftover `<!-- asset: -->` comments and zero absolute workspace paths in the repo
- Preview stays `noindex, nofollow`
- `og:image` / `twitter:image` keep pointing at `https://www.fimmick.com/...`, not the preview host
- PR description lists unanswered decisions (not invented), evidence rows used (if any), and that visuals were reserved rather than treated as final (unless `STATUS.md` already records QC-PASS)

## This pass (must-do) versus later work packages

**Do this pass first, in Manifest order:** copy merge → required 301 / chrome → (asset wiring only after QC-PASS) → `i18n:hans` → fixtures → QA → Draft PR.

The older Sales Pass WP table (proof, starter offers, legal fill, hero unlock, hans gap-close) remains useful **later** and must **not** override this sequence. In particular:

- Do not start by “tightening copy from review §7” or opening WP-3 as if `02-REVIEW.md` were the copy source.
- WP-2 (Home hero) waits for hero-lock unlock and D1.
- WP-4 (starter offers / prices) waits for D6 and approved evidence.
- WP-8 (legal placeholders) waits for legal sign-off; **do not fill `待確認` now**.
- Client logos, testimonials and case figures wait for approved evidence.

When a later WP is opened, still use this pack’s corpus and the 12-04 Master as the product claim source, and still use the acceptance list above.

## Stop and ask

Open the PR as draft, with options, and stop when:

- a sentence needs a fact not in the corpus or an approved evidence row;
- a product statement is not covered by the 2026-12-04 Master (the older filled table may be consulted only if it does not conflict);
- a change would touch a locked hero or `legal.json` without sign-off;
- a gate cannot pass without loosening;
- D3 no-charge wording, optional `aip` / `crm-ops` slug changes, or any new 301 beyond those listed in the Manifest is being requested;
- `STATUS.md` has not recorded QC-PASS but someone asks to treat v2 Astra art as final.

Do not guess. Do not invent D3, legal retention periods, deletion timelines, or a live Online Pay-Now checkout on this website.
