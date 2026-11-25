# Award pass 2

Execution record for the 21-item fix plan in [`handoff/03-FimmickWebsite2-Fix-Plan-Implementation-Brief.md`](handoff/03-FimmickWebsite2-Fix-Plan-Implementation-Brief.md), against the audit in [`handoff/02-FimmickWebsite2-Award-Level-Audit.md`](handoff/02-FimmickWebsite2-Award-Level-Audit.md) (main@10c886e, 6.8/10). This folder supersedes the measurement parts of `docs/redesign/award/` and `docs/redesign/cinematic/`; those reports are kept as written.

- `handoff/` — the bundle as delivered (brief, audit, evidence index, 62 "before" screenshots from the audit).
- `before/` — Phase 0 baseline regenerated on this machine: `frames/` (fold + contact sheet per page and width, plus the mega-menu and drawer states), `heights.json`, `axe.json`, `verify.json`, `bytes.json`, `lighthouse.json`.
- `after/` — the same measurements after each phase.
- Scripts: `scripts/award-2/` (`capture-scroll.mjs`, `heights.mjs`, `verify.mjs`, `axe.mjs`, `bytes.mjs`, `lighthouse.mjs`). All expect a production build on port 3100 (`npm run build && npx next start -p 3100`); `OUT=before|after` picks the folder.

## Current quality gate

Written by `node scripts/award-2/quality-gate.mjs` (Phase 9): typecheck, lint, unit tests and the hans table, Playwright in every project (axe and the cascade test included) and the Lighthouse median on mobile `/en` against `quality-baseline.json` (a drop of more than 2 points fails). CI runs the same Lighthouse gate on its own baseline; the PR checklist is `.github/pull_request_template.md`.

<!-- quality-gate:start -->
Last run 2026-11-07 on 79db715 (local): `node scripts/award-2/quality-gate.mjs`.

| Check | Result | Time |
| --- | --- | --- |
| typecheck | pass | 2 s |
| lint | pass | 7 s |
| unit + hans table | pass | 9 s |
| playwright | pass | 144 s |
| lighthouse mobile /en (local) | pass — median 76 of 5, baseline 76, floor 74 | 59 s |
<!-- quality-gate:end -->

## Phase 0 baseline (4 Oct 2026, main@10c886e)

Local production build (`next build`, 1,549 static pages, Google Fonts reachable so no font substitution), `next start -p 3100`, Playwright Chromium 1243 on Windows 11. Lighthouse 13.5.0, simulated throttling, median of 3.

### Checks

| Check | Result |
| --- | --- |
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` (vitest) | 23 / 23 pass |
| `npx playwright test` (existing `site.spec.ts`) | 25 / 25 pass |
| Pre-existing failures | none |

### Lighthouse (median of 3)

| Page | Mobile | Mobile LCP | Mobile TBT | Desktop | Weight |
| --- | --- | --- | --- | --- | --- |
| /en | 89 (90/89/82) | 3.40 s | 157 ms | 99 | 343 KB |
| /en/platform | 90 (90/88/93) | 3.08 s | 190 ms | 100 | 289 KB |
| /en/services | 93 (93/93/87) | 3.05 s | 136 ms | 99 | 307 KB |
| /zh-hant | 86 (86/91/80) | 3.32 s | 259 ms | 99 | 349 KB |

CLS is 0 on every run. Mobile scores sit 4–8 points under the audit's (94/98/95/91): this laptop's simulated runs swing by up to 10 points (see the run spread), so later phases compare medians as an interleaved A/B against a `main` build, not against this table alone.

### Document height drift on the first scroll-through

`scripts/award-2/heights.mjs`: largest |scrollHeight − scrollHeight at load| while scrolling top to bottom.

| Page | 1440 load → end | 1440 drift | 390 load → end | 390 drift |
| --- | --- | --- | --- | --- |
| /en | 12,715 → 12,398 | 762 | 14,784 → 19,550 | **4,766** |
| /zh-hant | 12,601 → 12,020 | 718 | 14,331 → 18,434 | 4,103 |
| /en/platform | 6,913 → 7,515 | 896 | 10,064 → 15,402 | **5,338** |
| /en/services | 5,305 → 5,552 | 247 | 8,269 → 9,386 | 1,117 |
| /en/solutions/content-production | 11,705 → 8,891 | 2,814 | 11,458 → 14,075 | 2,617 |

Matches the audit (4,767 / 762 / 5,338 / 1,117; content-production −2,814 at 1440).

### Accessibility

axe-core 4.13 (`wcag2a wcag2aa wcag21aa wcag22aa best-practice`) on 12 pages (`/en`, `/zh-hant`, `/zh-hans`, platform, services, content-production, industries, the real-estate case, contact, the CRM article, team, `/en/nonexistent`) at 1440×900 and 390×844, after a full scroll and a 1.5 s settle: **0 violations** (24 / 24). Method: every rule at the top of the page, plus `target-size` alone at the bottom on targets wholly inside the viewport (axe sizes only on-screen targets; see `tests/e2e/axe.spec.ts`).

The audit's two 24 px hits (footer "Cookies", 48.6 × 21.4 px; the zh ghost "Resources" button) reproduce only at intermediate scroll positions, where the fixed header overlaps them; at rest axe passes them on spacing. Phase 1.4 guards both with a direct size assertion instead.

### Transfer

| Measure | Value |
| --- | --- |
| CSS per route (all routes identical) | 2 files, 98.3 KB raw, 20.8 KB gzip |
| RSC prefetch, full scroll of /en at 1440 | 96 requests, 1,068 KB raw, 257 KB gzip |
| RSC prefetch, full scroll of /en at 390 | 92 requests, 1,066 KB raw, 257 KB gzip |
| RSC prefetch, full scroll of /en/platform at 1440 | 115 requests, 1,167 KB raw, 281 KB gzip |

Gzip is recomputed at level 9 from the response bodies, so it is a little under the audit's on-the-wire 325–361 KB.

### Phase 1 findings reproduced (`before/verify.json`)

| Item | Measurement |
| --- | --- |
| 1.2 nav | `.primary-nav` `display: none` at 1024 and 1200; drawer at 820 and 1200 is full width (820 / 1,200 px) |
| 1.4 utility focus | after scroll 1500 → 1200, Shift+Tab from the logo focuses 简体中文 at top −35 px (header translated −37 px) |
| 1.5 drawer opening | after scroll down/up, drawer height 109 px at 60, 200 and 450 ms; 844 px only at 700 ms |
| 1.5 drawer resize | opened at 1000, resized to 1300: still open, `body` overflow hidden, in-drawer close button `display: none` |
| 1.5 route change | /en → /en/platform from a scrolled position: header at −37 px on the first frame of the new page, back at 0 after ~670 ms |
| 1.6 hero badge | at 390, topmost element at the badge centre is `aside.hero-card` |

## Phase 1 — craft breaks (fix plan 1–7)

Measured on the branch build (`after/`): `heights.json`, `verify.json`, `axe.json`, `bytes.json`, `items/` (one screenshot per item, same state as `before/items/`), `frames/` for the touched pages.

| Item | Before | After |
| --- | --- | --- |
| 1.1 locale 404 | unknown `/zh-hant/*` and `/en/*` paths → English global page, `lang="en"`, no shell | Chinese or English 404 inside the site shell, localised title, 404 status, `noindex` |
| 1.2 navigation | nav hidden at 1024–1279; drawer stretched to 820 / 1,200 px | nav on one row from 1024 px (short EN labels; CTA clear by 16 px EN, 30 px zh); 420 px sheet over a scrim from 700 px |
| 1.3 drift (1440 / 390) | /en 762 / 4,766 · /zh-hant 718 / 4,103 · /en/platform 896 / 5,338 · /en/services 247 / 1,117 | 6 / 8 · 17 / 5 · 0 / 0 · 0 / 0 |
| 1.4 focus, contrast, targets | utility focus at −35 px; no ring in forced colours; borders 1.58:1; legal links 21 px | 2 px; outline ring; `--subtle` borders; 44 px on coarse pointers |
| 1.5 drawer, route change | drawer 109 px tall for 450 ms; stays open past the breakpoint; header −37 px on the new page's first frame | full height from the first frame; closes at 1024 px; header in place |
| 1.6 badge, marquee, cue, video, poster | badge under the card; marquee rests mid-word; 3 cue drops; MP4 failure blocks the WebM; poster with cursor ring | badge above the photo; rests on a whole, centred phrase; 2 drops; WebM plays; title-card poster with a 640 w candidate |
| 1.7 icons, titles, banner, leadership | 28 px ICO only; 34 titles with `&amp;`; archive banner on 2026 guides; pending-approval note | SVG + 180 px + 16/32/48 ICO + manifest; 0 entities; banner before 2026-01-01 only; composed leadership block |

Checks: typecheck, lint, vitest 26/26, Playwright 93/93 (axe 28/28 on 14 pages × 2 widths: 0 violations), cascade test green. CSS 98.3 → 102.7 KB raw. Lighthouse mobile `/en`, interleaved A/B against a `main` build (`scripts/award-2/lighthouse-ab.mjs`): 12 pairs main 90 / branch 89 (−1); pooled with an earlier 7-pair run on the same build, 19 pairs main 90 / branch 87 (−3); Phase 0 baseline 89, so within 2 points of it. Branch LCP is equal or better (3.32 vs 3.35 s); simulated TBT is higher (246 vs 165 ms median), although Lighthouse's own breakdown shows less style/layout (875–960 vs 1,020–1,146 ms) and script evaluation (522–650 vs 712 ms) on the branch, and a 4×-throttled long-task probe shows equal blocking time. Watch item for Phase 8 (performance).

Phase 1 deviations from the brief (reasons in the PR): nav spacing at 1024–1279 (the brief's values overlapped the CTA by 87 px); per-locale measured band sizes (content box; `scripts/award-2/bands.mjs`, re-run after copy changes); a measured marquee rest instead of a fixed keyframe offset; new poster filenames (immutable `/media` cache); the article entity fix applied to the committed JSON because the original capture is not in the repo.

Open: Next 16 renders a request-time `notFound()` as a 404 recovery shell that the browser fills in, so a visitor without JavaScript sees an empty page with the 404 title (question for Willy in the Phase 1 PR).

## Phase 2 — enquiry correctness and the release gate (fix plan 8–9)

Evidence: `before/phase-2/` (the red test runs on main, and the production-build check failing on a review build) and `after/phase-2/` (green runs, form screenshots, the check passing on a production build).

| Item | Before | After |
| --- | --- | --- |
| 2.1 Forwarder redirect | a 302 → 200 from the forwarder reported "accepted" (nothing delivered) | redirects are not followed; only a direct 2xx is accepted (502 otherwise, 504 on timeout) |
| 2.1 Bad JSON | `null` body → 500 | 400 `invalid_json` for any non-object |
| 2.1 Idempotency | three concurrent posts with one key reached the forwarder 3 times; key reuse with a new body returned the old result | key bound to a body fingerprint and stored with its in-flight promise: one delivery; reuse with a new body → 409 |
| 2.1 Abuse guards | rate limit keyed on the spoofable first `X-Forwarded-For`; maps never evicted; honeypot answered 400; no content-type/origin check | platform IP (`x-vercel-forwarded-for`, then `x-real-ip`); swept on write, capped at 5,000; honeypot answers like a success and is dropped; JSON + same-site required (403) |
| 2.1 Logs | none | one line per request `{requestId, status, durationMs, keyPrefix}`, no field values |
| 2.2 Form without JavaScript | native GET put name, email and company in the URL | `method="post"`, controls disabled until hydrated, `<noscript>` email link |
| 2.2 Validation | an error in the collapsed "more detail" was invisible; a too-long work description was reported on "Anything else" | the disclosure opens and the first invalid field (DOM order) takes focus; errors land on their own field; hints and errors sit outside the label |
| 2.2 Status | the live region mounted with its message; success unmounted the focused button | one persistent `role="status"` region; success focuses its heading |
| 2.2 Keys and handoff | an edit after a timeout kept the old key; offline shown as a timeout; "Copied" never reset; 12 px chip remove button | key derived from the payload; offline → "failed"; Copied resets after 2 s and a refused clipboard selects the text; 44 px remove target; long emails offer Copy first |
| 2.3 Release gate | runbook said "deploy to a preview, then promote" (ships noindex); no CI | runbook forbids promoting a preview; `.github/workflows/ci.yml` (typecheck, lint, vitest, hans check, production build + `assert-production-build.mjs`, review build + Playwright); the check fails a review build with 1,534 problems and passes a production build (1,530 pages) |

Tests: `tests/unit/enquiries.test.ts` (12; 9 red on main), `tests/e2e/enquiry.spec.ts` (9; all red on main), the production-build check; Playwright 104/104, vitest 38/38. Also found by the new CI step: `lib/hans-table.ts` had been stale since the scroll cue's 「向下捲動」 (zh-Hans showed a Traditional 捲); regenerated.

## Phase 3 — headlines, hero and content (fix plan 10–12)

Evidence: `before/phase-3/` (red runs on `main`: `copy-spec-red.log` 6/6 failing, `unit-award-2-red.log` 6/9 failing, `axe-heading-order-red.log`, `zh-hero-body-break-red.log`, `hero-repeat-red.log`; screenshots of `main` from `scripts/award-2/capture-copy.mjs`) and `after/phase-3/` (the same screenshots on the branch, `axe.json`, `heights.json`, the Lighthouse A/B, `playwright-full.log`, `zh-term-replacements.md`).

| Item | Before | After |
| --- | --- | --- |
| 3.1 inner-page headlines | `PageHero` and `SectionHead` titles were plain sans; detail pages used the record name as the h1 | `accent` routes the title through `Headline`; 34 records carry `headlineAccent` (solutions → `job`, products → `descriptor`, services → `eyebrow`, industries → `output`) with the name in the eyebrow; `/platform`, `/case-studies`, `/resources` and `/fimmick-ecosystem` use the audit's headlines |
| 3.1 Chinese accent | magenta sans phrase | emphasis dots (着重號) under the phrase, `--magenta-ink`, `#ff7dbd` on dark chapters, a colour fallback where `text-emphasis` is unsupported |
| 3.1 Chinese line breaks | the zh hero body split 批准 across lines at 390 px | `word-break: keep-all` on zh h1, h2, `.lead` and the hero body; `<wbr>` after 與/及 (`zhBreaks()` in `Headline`); 決定 and 批准 each on one line |
| 3.2 hero | "Put AI into real business work." | "AI prepares the work. *Your people decide.*" / 「AI 準備工作，＊由你的人決定＊。」; the new hero body is the meta description; dead keys removed (`hero.body`, `hero.support`, `sections.*` except `faq`, `company.brandLine`, `company.identity`) |
| 3.2 microcopy | 31 zh strings with U+30FB; 「預約產品示範」; "Request a Demo", "Explore Solutions"; 75 straight apostrophes | U+00B7; 「申請產品示範」; sentence case on buttons and nav; typographic apostrophes (`scripts/award-2/curly.mjs`, with a `--check` mode) |
| 3.2 zh terms | 審批, noun 記錄, 電子商貿, 成功案例 | 批核, 紀錄, 電商, 客戶案例; every replacement in `after/phase-3/zh-term-replacements.md` (the verb 記錄 is kept) |
| 3.3 disclaimers | "Illustrative" 6 times on `/en` outside photo pills (11 with them): a chapter notice, a heatmap caption, "Illustrative photographs." | one page-level notice under the hero card, a `Sample` tag on artefacts, "Sample scores"; 2 outside photo pills (7 with the 5 pills that Phase 6's badge policy reduces) |
| 3.3 case evidence | 10 of 21 outcomes used deny-listed words ("a clearer performance view"); legacy basis, period and limitations on the 20 client cases | outcomes restate each record's after-state (who now does what, from which record); one provenance line, no period row when unknown; the page reads job → what changed (the outcome over the before/after lanes) → who decided → now offered as (with links to the products the case reuses) |
| Detail-page heroes | moving the job, output and descriptor into the h1 left the solution lead repeating the "The problem" heading and the industry aside repeating the h1 (caught by a new test before commit) | solution heroes have no lead (the problem heads the next section); the industry aside keeps only the starting scope |
| Accessibility | `/en/case-studies` and `/en/resources` jumped from the h1 to h3 card titles (heading-order; neither page was in the Phase 0 list) | card titles are h2 on those listing pages; the axe spec now covers them |

Checks: typecheck, lint, vitest 44/44, Playwright 118/118 (axe on 19 pages × 2 widths), hans table current (427 characters), `curly.mjs --check` 0, `content/legal.ts` untouched. `scripts/award-2/axe.mjs` over 20 touched pages × 2 widths: 0 violations. Drift (1440 / 390) with re-measured bands: /en 6 / 7 · /zh-hant 12 / 20. Lighthouse mobile `/en`, 5 interleaved pairs: `main` 87 / branch 89 (Phase 0 baseline 89).

Phase 3 deviations from the brief (reasons in the PR): the "Illustrative at most 3" test counts words outside photo pills until Phase 6 lands the badge policy; the case-outcome deny-list is the brief's four words; listing-page card titles moved to h2 for the axe gate.

## Phase 4 — shell and share surfaces (fix plan 13, 16)

Evidence: `before/phase-4/` (`shell-spec-red.log`: 15/15 failing on `main`; screenshots of `main` from `scripts/award-2/capture-shell.mjs`, which also records the share-image routes as 404) and `after/phase-4/` (the same screenshots on the branch, the five share images, `axe.json`, the Lighthouse A/B in two runs, `playwright-full.log`).

| Item | Before | After |
| --- | --- | --- |
| 4.1 footer | eight groups in an auto-fit grid: 5 + 3 at 1440, two-column at 390, first-row lists offset by up to 17 px (two-line headings); underlined text social links; every footer link prefetched once visible (96 RSC requests for footer-only routes after jumping to the footer of `/en/privacy`) | four columns of two stacked groups (two on tablets, one at 390), headings reserve two lines so the lists start level (0 px); a 44 px icon row with `aria-label`s; `prefetch={false}` on all eight footer `Link`s (0 prefetches); the hrefs are unchanged (vitest snapshot taken on `main`) |
| 4.2 mega menu | click only; no scrim; the featured card alone under column 1 (762 px short of the panel's right edge); stayed open after Tab left the nav or a link to the current page; outside click on `mousedown` | hover intent on fine pointers (opens after 150 ms, closes 200 ms after the pointer leaves; clicking a hover-opened trigger pins it); fixed scrim `rgb(7 11 31 / 24%)` and a bottom shadow; the featured card is the last, wider column with a miniature of the signature frame (40 px, the container padding); closes on focusout and on any panel link; `pointerdown` outside |
| 4.3 contact | browser disclosure triangle; the prepared email in a monospace block; offices without an address showed an empty line (26 px gap) | the FAQ's + / × indicator; the email is a card in the body face beside the existing Copy button; address and contact lines are blocks (no empty line) |
| 4.4 share images | one static `og.png` for every URL; no `og:locale:alternate` | `ImageResponse` cards (1200 × 630) for the homepage, articles, cases, events, solutions and services: eyebrow, title with the serif accent (Chinese: accent colour, Noto Sans HK / SC), wordmark, localised tagline; each page's `og:image` points at its own card (Next fills `twitter:image` from it); `og:locale:alternate` lists the other locales; other pages keep `og.png` |
| 4.5 hero at 1920 | headline on 4 lines in a 528 px copy column | 2 lines (the English accent sentence on its own line) in a 704 px column; grid `container edge / 1.1fr / 1fr` from 1680 px |

Checks: typecheck, lint, vitest 47/47, Playwright 133/133 (the new `tests/e2e/shell.spec.ts`: 15, all red on `main`), hans table current, `curly.mjs --check` 0, `content/legal.ts` untouched. `scripts/award-2/axe.mjs` on 11 touched pages × 2 widths: 0 violations; axe on the header with a mega panel open (en, zh-hant): 0. Bands re-measured for the new footer (390 px footer band 1,610 → 2,480 px). Lighthouse mobile `/en`, 15 interleaved pairs over two runs (5 then 10): `main` 87 / branch 87 (the first 5 alone read 88 / 83, within this machine's ±10 noise); Phase 0 baseline 89.

Phase 4 deviations from the brief (reasons in the PR): share-image fonts are TTF from the Google Fonts CSS API, not the local woff2 (satori cannot read woff2), with `og.png` served if a font fetch fails; the images render on request with a CDN cache header rather than at build (1,263 detail pages); `pageMetadata` gains `generatedImage` because Next 16 applies a file image only when the page sets no `openGraph.images`; the ≥1680 hero rule lives in `award.css` (which owns the hero grid) and sets the headline at 4.5rem with the accent on its own line so the new, longer headline fits two lines.

## Phase 5 — inner-page template (fix plan 14)

Evidence: `before/phase-5/` (`hubs-spec-red.log`: 6/6 failing on `main`; `unit-summary-red.log`; full-page shots of the four hubs at 1440 and 390 from `scripts/award-2/capture-hubs.mjs`) and `after/phase-5/` (the same shots on the branch, viewport shots of the services rows, `summary-cuts.md`, `axe.json`, the Lighthouse A/B for `/en/services` and `/en`, `playwright-full.log`).

| Item | Before | After |
| --- | --- | --- |
| 5.1 layout | `/services`, `/products`, `/functions` and three grids on `/platform` were 2-, 3- and 4-column `.hub-card` grids with "Deliverables:" lists and "Learn more →" | `EditorialList` (`components/blocks.tsx`): one row per record, serif-italic index, the record's headline with its accent (24 px), one line, one supporting artefact on the right (two deliverables, the product's output, two workflows or the products of a job); a hairline between rows; the headline is the only link, stretched over the row, with the focus ring drawn on the row; hover moves only the arrow; one column on phones |
| 5.2 filter | the objective pills were links that re-rendered the page on the server (`/services` dynamic) | `ObjectiveFilter` client island: groups render on the server and the pills hide the others in place, keeping `?objective=` in the address (shared links open filtered); `/services` is now prerendered |
| 5.3 copy | 14 summaries over 16 words (all 6 products at 22–26, all 7 functions at 22–26, `digital-experience` at 25) | all 14 cut to 12–15 words, EN and zh together, by removing or compressing clauses (no claim added; the evaluative "Routine needs are handled faster" is gone); every before/after in `after/phase-5/summary-cuts.md`. Words in `<main>`: services 668 → 539 (−19 %), products 411 → 367 (−11 %), functions 441 → 411 (−7 %), platform 1,019 → 1,087 (+7 %: the job headlines now lead the rows) |
| 5.4 links | "Learn more →" on every card | "How it works" (products), "See the workflows" (functions), "Read the architecture" / "Meet the agents" / "See the templates" (platform pages), "Explore {capability}"; the arrow alone where no specific label exists; the cue is `aria-hidden` (the link is named by its headline) |
| 5.5 CSS | — | list styles appended to `award.css`; `.hub-card` stays in `pages.css` (still used by eight other pages); `.card-grid` never existed |

Checks: typecheck, lint, vitest 48/48, Playwright 145/145 (new `tests/e2e/hubs.spec.ts`: 6, all red on `main`; axe spec gains `/en/products`, `/en/functions`, `/zh-hant/services`), hans table current, `curly.mjs --check` 0, `content/legal.ts` untouched. `scripts/award-2/axe.mjs` on the four hubs in EN and zh (10 pages × 2 widths): 0 violations. Lighthouse mobile, interleaved against `main` 9856207: `/en/services` 10 pairs main 91 / branch 90; `/en` 5 pairs main 82 / branch 83. Both sides read lower than earlier runs on this machine (Phase 0: `/services` 93, `/en` 89), so the absolute "not below the baseline" check is not met on either side today; the paired deltas are within noise.

Phase 5 deviations from the brief (reasons in the PR): the audit has no "Content §7" and none of the four before/after examples the brief cites, so the cut is limited to the 14 summaries over the word limit, made by deletion; `whoFor`, `distinction` and `output` are unchanged; the test checks `.hub-card` (the grid's real class) as well as `.card-grid`.

## Phase 6 — photography pipeline (fix plan 15)

Evidence: `before/phase-6/` (`unit-photography-red.log` 12/12 failing, `photo-spec-red.log` 4 failing + 1 skipped, screenshots of the photo surfaces on `main` from `scripts/award-2/capture-photo.mjs`) and `after/phase-6/` (the same screenshots, `axe.json`, the Lighthouse A/B, `playwright-full.log`), plus the grade contact sheet `photo-grade.webp`.

| Item | Before | After |
| --- | --- | --- |
| 6.1 widths and crops | landscape 1536 / 1024 / 640, portrait 800 / 480, named `<id>-<w>` | landscape 2560 / 1536 / 1280 / 1024 / 640, portrait 1024 / 800 / 480, wide 21:8 2560 / 1536; a width wider than its crop's source is skipped and logged (with today's 1536 px masters: landscape 2560, portrait 1024 and wide 2560 wait for regenerated masters); `Photo crop="wide"` on the page-hero band (from 800 px) and `crop="art"` on the closing chapter (portrait on phones) |
| 6.2 object position | focus applied to landscape only, as an inline style | the scene's focus within whichever crop is shown (`--pos-l / -p / -w`), switching with the art-directed source |
| 6.3 shared grade | none; mean R−B ranged 0.5–36.8 across masters | `modulate(saturation 0.92)`, `linear(1.06, −6)`, warmth brought to 12 ± 4 (parameters in `scenes.json` `grade`); every scene now 9.5–12.6; contact sheet `docs/redesign/award-2/photo-grade.webp` |
| 6.5 badge policy | "Illustrative photograph" pill on 5 homepage images; "Illustrative" 7 times on `/en` | `label: 'pill' \| 'caption' \| 'none'`: the pill stays on heroes (homepage, page heroes, leadership photo); photo chapters print one line, "Photographs are generated illustrations." (5 on the homepage); decorative images carry nothing; the footer carries the same line site-wide; every photograph keeps its provenance in `title`. Homepage: 1 pill, "Illustrative" 3 times |
| 6.6 cache | unhashed names under an immutable `/media` header; `/brand` uncached | `<id>-<crop>-<w>.<hash8>.<ext>` with the mapping in `content/photography.generated.json`; files the manifest no longer lists are deleted by the build; `/brand/*` `max-age=86400, stale-while-revalidate=604800` |

Checks: typecheck, lint, vitest 60/60 (new `tests/unit/photography.test.ts`: 12), Playwright 149/149 + 1 skipped (new `tests/e2e/photo.spec.ts`: 4 + the DPR 2 sharpness check, which skips until a 2560 candidate exists), hans table current, `curly.mjs --check` 0, `content/legal.ts` untouched. `scripts/award-2/axe.mjs` on 8 touched pages × 2 widths: 0. Bands re-measured (five caption lines). Lighthouse mobile `/en`, 8 interleaved pairs: `main` 85 / branch 86. Photography on disk 3.1 → 4.9 MB (two new crops/widths); the `/services` hero at 1440 now loads the 1536 wide crop (30 KB) instead of the 1536 landscape (46 KB).

Pending (handoff, brief 6.4): regenerated masters at ≥ 2,560 px. Dropping them into `assets-src/photography/incoming/` and running `RAW_DIR=… node scripts/build-photography.mjs` fills in the skipped widths; the provenance table then gets a new hash table in `award-2/`.

## Phase 7 — signature interaction (fix plan 17), Option A

Evidence: `before/phase-7/` (`signature-spec-red.log` 5/5 failing on `main`, `unit-red.log`, `phone-clip-red.log`, the static card at 1440 and 390) and `after/phase-7/` (the card at 1440 and 390, `hero-card-lit.webp` and `hero-card-pending.webp`, the 10-second recording `hero-card-interaction.webm`, `axe.json`, the Lighthouse A/B, `playwright-full.log`).

| Item | Before | After |
| --- | --- | --- |
| Live card | a static card: label, the caption's first line in EN and zh, a fixed "Approved by brand manager" pill, the 01–04 row | `components/home/HeroCard.tsx`, a client island fed by `content/examples.ts` (`heroSample`, the launch caption and its four approved facts): fact chips above the full caption in EN and zh; hovering, focusing or pressing a chip draws a magenta underline under the words that fact supplied, in both languages; "Approve" is a toggle (`aria-pressed`) that stamps the pill (240 ms scale-in) and moves the row to 04 with the record `REC-0412` typed out; pressing again resets to the draft |
| Keyboard | — | the chips are one tab stop (roving tabindex; arrows, Home, End), each a toggle button; Approve is the next tab stop |
| Rules | — | no network, no timers, no autoplay; the photo never moves; reduced motion shows the underline and stamp without animation; the server renders the finished state (approved, exported), so the view without JavaScript and the LCP are unchanged |
| Phones | the card hung below the photo into a fixed 170–210 px reserve and was already clipped by 124 px at 390 on `main` (since Phase 3 added the sample notice to it) | the card sits in the flow under the photo (still overlapping it by 64 px), so the taller card is never clipped by the hero |

Checks: typecheck, lint, vitest 61/61, Playwright 155/155 + 1 skipped (new `tests/e2e/signature.spec.ts`: 6, all red on `main`, including the brief’s keyboard path, the 6 KB budget and the phone clipping), hans table current, `curly.mjs --check` 0, `content/legal.ts` untouched. Axe: `/en`, `/zh-hant`, `/zh-hans` × 2 widths 0 violations, and the card with a pinned chip and the reset state (en, zh-hant, 1440 and 390) 0. Island chunk: 5.1 KB raw, **1.9 KB gzipped** (budget 6 KB). Lighthouse mobile `/en`, 8 interleaved pairs against `main` 1618198: 93 / 93 (TBT median 126 → 142 ms, LCP 3,305 → 3,154 ms).

## Phase 8.1 — SEO (fix plan 18)

Evidence: `before/phase-8-seo/` (`unit-seo-red.log` 6/7 failing on `main`, `seo-spec-red.log` 12/12 failing, `axe-category-red.log`, `listing-red.log`) and `after/phase-8-seo/` (`axe.json`, the Lighthouse A/B, `playwright-full.log`); `docs/redesign/route-migration.csv` regenerated.

| Item | Before (`main` 4897a46) | After |
| --- | --- | --- |
| 8.1.1 Chinese articles under /en | 214 of 344 "en" records were Chinese text (33 with no zh-hant record), served and listed at `/en/knowledge-hub/<slug>` with `contentLanguage: "en"` | `contentLanguage: "zh-hant"` on those records and a zh-hant record created for the 33 (`scripts/migration/fix-article-languages.mjs`; the converter applies the same rule); `/en/…` and the old prefix-less URL answer 308 → `/zh-hant/…` in one hop; English listings, category pages and the homepage pick only genuine English articles; `hasEnglish()` drives static params, the sitemap, hreflang and the language switch; the `<article>` carries the content language; zh-hant pages of those articles are real pages (own canonical, no "shown in English" note) |
| 8.1.2 titles and descriptions | 36 English titles over 65 characters, 2 duplicates, 50 descriptions outside 70–160 (sampled over the sitemap); "About FIMMICK \| FIMMICK" | `fitTitle` (suffix only when it fits; a title that names FIMMICK goes without; longer ones cut at a word boundary within 60) and `fitDescription` (whole sentences within 155, else a word cut); `seoTitle` / `seoDescription` fields on services, industries, solutions, products and cases (services filled from the audit's pattern, "Digital Marketing Services in Hong Kong"); event titles lead with "Event:"; policy pages describe themselves with the policy's own opening line; 0 / 0 / 0 on the same sample |
| 8.1.3 structured data | the `<` escape in `JsonLd` was a no-op (`"\u003c"` is `<` in a JS string), so a `</script>` in any title could close the tag; no WebSite node; BreadcrumbList on 16 pages | `<`, U+2028 and U+2029 escaped; `WebSite` node and Organization `@id`; BreadcrumbList emitted by `Crumbs` on every page that shows breadcrumbs (per-page copies removed); Article `image`, `+08:00` date-times, canonical `mainEntityOfPage`; Event `endDate`, `eventStatus`, attendance mode and `VirtualLocation` for webinars; the explainer's `<video preload="none" poster>` is in the server HTML |
| 8.1.4 sitemap | 1,390 URLs: 344 English article URLs, no category URLs, 48 Chinese event URLs, no x-default | 1,227 URLs: 130 English article URLs, 66 category URLs (22 × 3, `dynamicParams = false`, localised titles), Chinese event URLs dropped, `x-default` on every entry with an English page |
| 8.1.5 redirects | `/zh-hk/workforce/growth` took two hops; prefix-less `/knowledge-hub`, `/events`, `/knowledge-hub/category/…` 404; retired cases redirected | combined rules first: every one of the 1,268 production and reference URLs reaches its page in at most one hop (1,015 direct, 251 single 308, 0 chains; `verify-routes.mjs` now exits 1 on a chain); prefix-less hub URLs redirect; the two retired cases answer 410 |
| 8.1.6 events | English event cards on the Chinese hubs; 7 past summaries said "Register now" | Chinese hubs link to the English archive instead; zh event URLs name the English page as canonical; "Register now" removed from the 7 summaries (`scripts/migration/strip-event-calls.mjs`) |
| 8.1.7 hreflang | `zh-Hant-HK` | `zh-Hant` (`<html lang>` stays `zh-Hant-HK`) |

Checks: typecheck, lint, vitest 68/68 (new `tests/unit/seo.test.ts`: 7), Playwright 172/172 + 1 skipped (new `tests/e2e/seo.spec.ts`: 13; axe spec gains a category page and a Chinese article), hans table current, `curly.mjs --check` 0, `content/legal.ts` untouched. `scripts/award-2/axe.mjs` on 13 touched pages × 2 widths: 0 (a heading-order break on the category pages, h1 → h3 cards, was fixed on the way). Lighthouse mobile `/en`, 8 interleaved pairs against `main` 4897a46: 86 / 89.

Not done (copy or data the audit does not supply; in the PR): `seoTitle` values for industries, solutions, products and cases (they use the fitted names), zh SEO descriptions of 60–80 characters, and `lastmod` from content timestamps for pages without their own date (articles, events and policies already carry theirs).

## Phase 8.2 — Performance (fix plan 19)

Evidence: `before/phase-8-perf/` (`bytes.json` from the `main` build, `perf-spec-red.log` 17/20 failing on `main`, `axe-knowledge-hub-red.log`) and `after/phase-8-perf/` (`bytes.json`, `axe.json`, the Lighthouse A/Bs, `playwright-full.log`). `scripts/award-2/bytes.mjs` now replays each recorded RSC request (bodies read back from Chrome were sometimes already discarded, and a fast scroll let Next drop queued prefetches); the before numbers were re-taken with it.

| Item | Before (`main` e639e3f) | After |
| --- | --- | --- |
| 8.2.1 static hubs | `/resources`, `/case-studies`, `/knowledge-hub` and `/contact` rendered per request (`private, no-cache`); Knowledge Hub pages at `?page=N` | all five hubs prerendered (`x-nextjs-cache: HIT`, `s-maxage`). Resources: the static page renders the first page of everything; filters, search and paging run in `ResourceBrowser`, which fetches a prerendered `items.json` (en 20 KB, zh 52 KB gzip) only when a visitor filters. Case studies: `CaseFilter` hides server-rendered cards. Knowledge Hub: static `/knowledge-hub/page/<n>` with self-canonicals; `?page=N` and `/page/1` answer 308 in one hop. Contact: the form reads `?intent` and the page context in the browser (labels for every known ID come from the page) |
| 8.2.2 prefetch | a full scroll of `/en` fetched 82 RSC payloads, 211 KB gzip, including the logo prefetching the page it is on | 28 payloads, 79.8 KB gzip: header, mega-panel and drawer links and the homepage's link lists (tiles, case photos, pathway rows, industries, ecosystem, shelf) prefetch when the pointer reaches them or they take focus (`HoverPrefetchLink`); section buttons still prefetch on sight; 404 links do not prefetch |
| 8.2.3 CSS split | every route loaded the same 111.3 KB raw (2 files) | `/en/services` and articles 49.6 KB raw (2 files), `/en` 89.1 KB (3), `/en/platform` 68.7 KB (4), `/en/contact` 52.5 KB (3). `cinematic.css` and the new `award-home.css` (award.css's homepage-only rules, after cinematic.css) load on the homepage only; `diagrams.css` and `examples.css` on the 14 and 6 routes that render their markup (found by testing every selector on all 167 sitemap pages); `contact.css` on contact; the shared pieces those sheets held moved to the global sheets at the same cascade position (the player rules stayed global: a sheet of their own added a fourth render-blocking request on the homepage). Verified by diffing the computed styles of every element on 35 routes × 2 widths, with motion reduced and with motion on, against `main`: 0 differences before the intended 8.2.4–8.2.7 changes |
| 8.2.4 fonts | `next/font/google` (the build fetched from Google), both faces preloaded on every route | Manrope through `next/font/local` from `@fontsource-variable/manrope` 5.3.0; Instrument Serif from `@fontsource/instrument-serif` 5.3.0 as a plain `@font-face` on an immutable `/fonts/…-5.3.0.woff2`, preloaded only by the English homepage, so each face downloads once on every page (a `next/font` homepage preload is a second file, and a prefetched homepage's hint fetched it on inner pages too); share images read the serif's WOFF locally |
| 8.2.5 images | header logo 467 px wide in a 124 px slot | 248 px (2×); footer logo 264 px |
| 8.2.6 CJK font stacks | Chinese pages set Manrope first and reached the CJK face glyph by glyph | `:lang(zh-Hant-HK)` PingFang HK, Noto Sans CJK HK, Noto Sans TC, Source Han Sans TC, Microsoft JhengHei first; `:lang(zh-Hans)` the SC equivalents; `/zh-hant` mobile TBT median 106 ms over 10 pairs (`main` 131; target ≤ 120) |
| 8.2.7 smaller | 12 rules transitioned `box-shadow`; the signature progress bar animated `width`; reduced motion handled per component; header `backdrop-filter`; no print sheet | hover shadows fade in on `::after` (opacity), and the cards that clipped (output tiles, case photos, brand tiles) let their media round their own corners; `scaleX`; one reduced-motion catch-all at the end of `award.css`; a 96 % solid header; an `@media print` sheet in `base.css` (the `/brand` cache header shipped in Phase 6) |

Found on the way and fixed with tests: `?intent=constructor` made the enquiry context's intent `Object`'s constructor (a prototype read, on `main` too); Knowledge Hub cards were `h3` directly under the `h1` (axe heading-order on `main` too).

Checks: typecheck, lint, vitest 73/73 (new `tests/unit/perf.test.ts`: 5), Playwright 198/198 + 1 skipped (new `tests/e2e/perf.spec.ts`: 20, 17 red on `main` and 3 behaviour checks that pass there; the axe spec gains `/en/knowledge-hub`, `/en/knowledge-hub/page/2` and a filtered Resource Centre view), cascade test green, hans table current, `curly.mjs --check` 0, `content/legal.ts` untouched. `scripts/award-2/axe.mjs` over 20 touched pages (including filtered and paged views) × 2 widths: 0. `verify-routes.mjs`: 1,268 URLs, 0 chains, CSV unchanged. Homepage bands re-measured for the new font files (changes ≤ 30 px).

Lighthouse mobile, interleaved A/B against a `main` build (medians `main` / branch; Phase 0 baseline 89): `/en` 91 / 88 (8 pairs), 90 / 89 (8), 91 / 87 (10), 86 / 84 (10, on a loaded machine: TBT ~270 ms on both sides). `/zh-hant` 93 / 88 (6), 91 / 88 (10; TBT 131 → 106 ms), 87 / 86 (8, on a loaded machine: TBT 235 → 186 ms, LCP +76 ms). The branch’s simulated LCP is 76–290 ms higher in every run, although HTML (35.6 KB gz) and JavaScript (197 KB gz) are equal and single reports go both ways (one pair: observed LCP 574 ms branch vs 800 ms `main`); the remaining difference is the homepage’s extra render-blocking stylesheet (3 files, was 2; one more was removed by keeping the player rules global and taking the font URL off the page module). On Vercel’s HTTP/2 the three share a connection. Watch item for Phase 9’s quality gate.

Not done or deferred (in the PR): `/en/platform` still prefetches 121 KB on a full scroll (outside this item's test); without JavaScript the Resource Centre and case-study filters land on the unfiltered static page and the contact form carries no page context.

## Phase 8.3 — Simplified Chinese (fix plan 20)

Evidence: `before/phase-8-i18n/` (`unit-i18n-red.log` 17/19 failing on `main`, `i18n-spec-red.log` 4/4 failing, `check-hans.log` 73 findings on `main`) and `after/phase-8-i18n/` (`check-hans.log`, `axe.json`, `playwright-full.log`, the Lighthouse A/B).

| Item | Before (`main` eab5025) | After |
| --- | --- | --- |
| 8.3.1 glossary | zh-Hans was per-character OpenCC: 電郵 (44×) → 电邮, 搜尋 (41) → 搜寻, 存取 (30), 質素 (19), 影片 (15), 預設 (13), 檔案 (13) stayed Hong Kong words on `zh_CN` pages; the phrase pattern was unescaped and an empty phrase list would have matched everywhere; 著稱 / 卓著 became 着称 / 卓着 | the brief's twelve mainland words in `hansPhrases` (邮件, 搜索, 访问, 质量, 视频, 默认, 文件, 界面, 程序, 登录, 信息, 软件); `createConverter` escapes the pattern and skips masking without phrases; 著称 / 卓著 kept; unit tests cover each word, sentences and adjacent phrases |
| 8.3.2 `lang` and labels | on `/zh-hans` the homepage's converted samples were tagged `zh-Hant-HK` and labelled 繁中 (two places); the explainer had English and Traditional captions only | tagged `zh-Hans` and labelled 简中 on `/zh-hans`; `captions-zh-hans.vtt` is generated by `npm run i18n:hans` from the Traditional track, and the player defaults to the page's own track (`zh-Hans` / `zh-Hant-HK` / `en`); the video page lists the three caption languages |
| 8.3.3 checks | the table check ran in CI only; `check-hans.mjs` ran nowhere | `npm test` runs the table and caption check after vitest; CI runs `check-hans.mjs` against the review build; `npm run test:i18n` runs both locally |
| 8.3.4 native review | — | Decision #7 default: glossary only; the review of the zh-Hans home, platform, services and top 20 articles is open in `release-runbook.md` (B3), with corrections to go into the glossary |

Found on the way (by the newly wired check) and fixed with a test: 73 Traditional lines on eight `/zh-hans` category pages. Listings took an article's "en" record when it had no zh-hans one; since 8.1 that record is often Chinese, so its titles showed unmarked and labelled 英文原文. The category pages, the Knowledge Hub list and the Resource Centre rows now take the same record as the article page (`articleListing`) and mark its language (`contentLang`): `check-hans` over 134 zh-hans pages, 73 → 0.

Checks: typecheck, lint, vitest 92/92 then the table and caption check (`npm test`; new `tests/unit/i18n.test.ts`: 19, 17 red on `main`), Playwright 202/202 + 1 skipped (new `tests/e2e/i18n.spec.ts`: 4, all red on `main`), `check-hans.mjs` 134 zh-hans pages: 0 findings (73 on `main`), `scripts/award-2/axe.mjs` on 13 touched pages × 2 widths: 0, `curly.mjs --check` 0, `content/legal.ts` untouched.

Lighthouse mobile `/en`, 8 interleaved pairs: `main` 91 / branch 87 (Phase 0 baseline 89). The `/en` payload is the same on both sides (HTML 35.6 KB gz, +54 B; JS 197.8 KB gz, +0.4 KB for the glossary and the caption entry; CSS byte-identical), and single runs swung 84–93 on both, so the median gap is this machine’s noise (the branch server had just served the full test suite).

Not done (in the PR): the native review (Decision #7); `ArticleView` still carries a few hand-written Simplified strings from before this pass (知识库, 上一页, 文章存档 …), which render correctly.

## Phase 9 — tests and CI (fix plan 21)

Evidence: `before/phase-9-tests/behaviour-red.log` (3 of 4 new behaviour tests failing on `main`) and `after/phase-9-quality-gate.log` (the full gate: 260 Playwright tests across five projects + 1 skipped, Lighthouse median 87 of 5).

| Item | Before (`main` b509f32) | After |
| --- | --- | --- |
| 9.1 browsers and devices | Chromium only; `reuseExistingServer: true` everywhere | `firefox`, `webkit`, `Mobile Safari` (iPhone 14) and `iPad landscape` (iPad gen 7) projects run `tests/e2e/smoke.spec.ts` (home, platform, services, contact, 404, video); Chromium runs every spec; CI never reuses a server and installs all three engines |
| 9.2 axe | 33 pages × 2 widths | the same, plus the audit’s 12-page list × 2 widths with `reducedMotion: "reduce"` |
| 9.3 behaviour tests | most of the list covered by the phases; no test for the language switch with modifier keys or a hash, signature-stage resume, or the hero accent on `/zh-hans` | `tests/e2e/behaviour.spec.ts`. Two defects the audit had listed were fixed with their tests: the language switch now carries the safe query and the hash in its `href` (refreshed from the live address when used) and intercepts only plain primary clicks, so Ctrl/Cmd-click opens a new tab; pausing the signature stage holds the step’s progress (`animation-play-state`) and playing again resumes instead of restarting the 5 s step |
| 9.4 quality gate | — | `scripts/award-2/quality-gate.mjs`: typecheck, lint, `npm test`, Playwright in every project (axe and the cascade test included), Lighthouse mobile `/en` median of 5 (10 under the floor) against `quality-baseline.json`; writes the table above. CI runs its Lighthouse half against a CI baseline |
| 9.5 waits | — | the smoke set waits on elements, URLs and attributes (no `networkidle`, no fixed timeouts); the Chromium-only specs keep theirs |
| PR template | — | `.github/pull_request_template.md` with the brief’s gates; `tests/unit/ground-rules.test.ts` checks the mechanical ones (runtime dependencies, `app/fonts.ts`, where the award sheets are imported, an unchanged `content/legal.ts`) |

Checks: typecheck, lint, vitest 96/96 then the table and caption check, Playwright 260/260 + 1 skipped across five projects (new: `behaviour.spec.ts` 4, `smoke.spec.ts` 6 × 5 projects, 24 reduced-motion axe tests), `content/legal.ts` untouched.

CI Lighthouse baseline: 93, from this PR’s first green CI run (runs 93, 93, 93, 93, 94), so the CI gate fails below 91 from now on.

Not done (in the PR): the signature stage still collapses from four frames to one at hydration (the audit’s other half of that item; it shifts content below the fold only). Fixed after this PR; see “Signature stage hydration”.

## Signature stage hydration (follow-up to Phase 9)

The server renders the storyboard (all four frames), which no-JS and reduced-motion visitors keep. With JavaScript on and motion allowed, the stage then showed one frame, so everything below it moved up at hydration. Until the stage has read the motion setting, it is now marked `sig--pending`, and `.js .sig--pending` (motion allowed only) styles the storyboard as the stage will look: the first frame, the stage layout and empty step bars. That first frame also no longer replays its entrance when the stage takes over (`sig--moved`: entrances play once the stage changes frame or view).

Evidence: `before/signature-hydration/` (`red.log`, `red-entrance.log`) and `after/signature-hydration/` (`heights.txt`, the stage at 1440 and 390 before and after hydration).

| `.sig__frames` height, before → after hydration | Before | After |
| --- | --- | --- |
| 1440 × 900 | 469 → 363 px | 363 → 363 px |
| 390 × 900 | 1,495 → 428 px | 428 → 428 px |
| First-frame entrance animations replayed at hydration | 8 | 0 |

Tests: 4 new in `behaviour.spec.ts`, 3 red before the change (both widths, the entrance), plus a guard that no-JS and reduced-motion visitors still get all four frames.

The play and view button labels used to change width with their wording (“Step through” → “Show all four” at hydration, then Pause and Replay), moving the step bars 1–3 px sideways (1440: steps 234 → 231 px wide, the view button 131 → 128 px). Each button now stacks every label it can show in one grid cell and shows the current one (`.sig__opt.is-on`; hidden labels also leave the accessible name), and the pending storyboard already shows “Show all four”. The controls row is identical before and after hydration at 1440 and 390, and through Pause, Replay and Step through. Evidence: `before/signature-labels/red.log`, `after/signature-labels/` (`controls.txt`, the stage before and after hydration). Tests: 3 more in `behaviour.spec.ts`, all red before the change.

## Phase log

| Phase | PR | What changed | Before → after |
| --- | --- | --- | --- |
| 0 | — (first commit of the Phase 1 branch) | Baseline, scripts, axe gate (`tests/e2e/axe.spec.ts`), `@axe-core/playwright` devDependency | see above |
| 1 | feat/award-pass-2-craft | Locale 404, nav from 1024 px + sheet drawer, per-band intrinsic sizes, focus/contrast/targets, drawer and route-change coordination, badge/marquee/cue/video/poster, icons/titles/banner/leadership | drift /en 390 4,766 → 8 px; axe 0 → 0 (2 pages added); 40 new regression tests |
| 2 | feat/award-pass-2-enquiry | Enquiry API hardening (redirects, idempotency, guards, logs), contact form (no-JS safe, validation focus, status region, keys), CI with a production-build indexability check | forwarder 302 no longer reads as delivered; 21 new regression tests; release check catches a promoted preview |
| 3 | feat/award-pass-2-copy | Headline accents on inner pages (EN serif, zh emphasis dots, keep-all), the new hero line, microcopy and zh terms, one sample notice, case outcomes as observable states and the four-block case page | "Illustrative" outside photo pills 6 → 2; deny-listed outcomes 10 → 0; 12 new regression tests, all red on main, and 4 pages added to the axe spec |
| 4 | feat/award-pass-2-shell | Footer in four columns with an icon row and no prefetch, hover-intent mega menu with scrim and a featured column, contact disclosure and email card, per-template share images, two-line hero at 1920 | footer-only prefetches 96 → 0; hero 4 → 2 lines at 1920; share images 1 static → per page; 16 new regression tests (15 red on main, plus the href snapshot guard) |
| 5 | feat/award-pass-2-hubs | Editorial list on the four hubs (one row per record, headline link, one artefact), objective filter as a client island (`/services` static), 14 summaries cut to ≤ 15 words, object-specific link labels | card grids 4 hubs → 0; `/services` dynamic → static; summaries over 16 words 14 → 0; 7 new regression tests, all red on main |
| 6 | feat/award-pass-2-photo | Photo pipeline: 1280 / 2560 / wide 21:8 / portrait 1024 (skipped until larger masters), focus per crop, shared grade, content-hashed names, badge policy (pill on heroes, one caption per chapter, footer note), `/brand` cache header | homepage pills 5 → 1, "Illustrative" 7 → 3; R−B spread 0.5–36.8 → 9.5–12.6; 17 new regression tests, 16 red on main (+1 skipped by design) |
| 7 | feat/award-pass-2-signature | Option A: the hero sample card is live (fact chips underline the words they supplied in EN and zh; Approve stamps and exports, toggles back); server renders the finished state | island 1.9 KB gz; Lighthouse /en 93 / 93; 7 new regression tests, all red on main |
| 8.1 | feat/award-pass-2-seo | Chinese articles out of /en (308, zh-hant records), JSON-LD escape and site graph, BreadcrumbList from Crumbs, title/description fitting and service SEO titles, sitemap categories and x-default, single-hop redirects and 410s, events hidden from zh hubs, hreflang zh-Hant | /en article URLs 344 → 130; redirect chains → 0 over 1,268 URLs; long titles 36 → 0; 24 new regression tests, 21 red on main |
| 8.2 | feat/award-pass-2-perf | Static hubs (filter islands, static Knowledge Hub pages, contact context in the browser), prefetch on intent, CSS split by route, self-hosted fonts, 2× logos, CJK-first stacks on zh pages, shadow/progress/reduced-motion/header/print | dynamic hubs 4 → 0; `/en` full-scroll RSC 211 → 80 KB gz; `/en/services` CSS 111 → 50 KB; 31 new regression tests (17 + 2 axe red on `main`, plus the prototype-key test) |
| 8.3 | feat/award-pass-2-i18n | zh-Hans glossary (12 mainland words), escaped phrase pattern and empty-list guard, 著称/卓著, zh-Hans tags and 简中 labels on the homepage samples, generated Simplified captions as the default on /zh-hans, table check in `npm test` and `check-hans` in CI, listings mark the Traditional originals they show | Hong Kong words on zh-Hans pages (the audit’s top 7: 175 occurrences in the source copy) → converted by the glossary; unmarked Traditional lines on zh-Hans pages 73 → 0; 23 new regression tests, 21 red on main |
| 9 | feat/award-pass-2-tests | Firefox, WebKit, iPhone 14 and iPad-landscape smoke projects, reduced-motion axe pass, behaviour tests for the language switch (modifier keys, hash) and the signature stage (pause/resume) with their fixes, quality-gate script and CI Lighthouse gate, PR template, ground-rules test | browser projects 1 → 5; Playwright 202 → 260 tests; 3 new behaviour tests red on main |
| pass 3 | feat/award-pass-3 | Six self-critique rounds (record in `docs/redesign/award-3/README.md`): sector index instead of repeated photos, one closing CTA per page, row discs, chapter rail, 404 request record, opaque header, hero accent line, case and page job headlines, every display H1 accented, archive articles tidied (Explore Further links, retired blurb removed) | Lighthouse mobile /en 88 → 91, /en/services 85 → 88 (A/B vs main); H1s without accent 53 → 0 (bar legal and brand names); Playwright 273 → 274 + 7 new pass-3 tests, unit 96 → 104 |
| 9 follow-up | fix/signature-stage-hydration | The signature stage keeps its height through hydration (pending storyboard styled as the stage) and does not replay its first frame | `.sig__frames` shift at hydration 106 px → 0 (1440), 1,067 px → 0 (390); 4 new behaviour tests, 3 red before the change |
| t839s3994 notes | draft PR 21, `cursor/next-stage-t839-8cd3` | Ledger annotations removed outside legal bodies and locked heroes; `/zh-hans/solutions` services hint and mailto control restored. The quality-gate table above is the run on `79db715`. The following docs commit does not change the catalog. | Unit test red before the catalog edit: `before/t839s3994-notes/red.log`. Gate on `79db715`: typecheck, lint, unit + hans, Playwright 258 passed / 1 skipped, Lighthouse mobile `/en` median 76 of 5 (baseline 76, floor 74). Log: `after/t839s3994-notes/quality-gate.log`. A full historical red run of the suite on `main` was not repeated. |
| site audit 21 Nov | PR 49, `claude/intelligent-ramanujan-28evqc` | Audit fixes 1–7, 9–11 and 13 (working `/scan` and booking forms through `/api/scan` and `/api/contact`, real meta descriptions, Next 16.4.6, HSTS and cache rules, titles, structured data, share images, hero media, CJK subsets, menu dialog); R9 catalog → typed components (`docs/v52/R9-MIGRATION.md`); R10 script policy with per-page hashes; R12 v5.2 CSS pruned and split, route CSS inlined, home font preloads tuned. Post-build HTML steps resolve the Vercel adapter's `.next/output` layout (`bba7dfe`) | `npm audit` → 0; title-only meta descriptions 109 → 0; catalog 511 → 29 KB; v5.2 CSS on non-v5.2 pages 12.2 → 4.0 KB gz; LCP (Lighthouse mobile, DevTools throttling) `/en/products/geo` 2,159 → 1,001 ms, `/zh-hans` 3,755 → 2,745 ms; CI on `6754844`: Playwright 284 passed / 1 skipped in all five projects, Lighthouse mobile `/en` median 97 of 5 (CI baseline 94); unit tests 689 passed / 7 skipped |
| follow-up 24–25 Nov | PR after 49, `claude/intelligent-ramanujan-28evqc` | 您 instead of 你 on Chinese pages (121 places; 97 → 12 pages flagged); Chinese explainer poster; field monitoring R11 (`/api/rum`, `FieldMonitor`, `scripts/monitoring/rum-summary.mjs`, no new dependency); first photo on /services and /solutions loads with high priority (/solutions LCP 3.6 s → 2.3–3.0 s in most runs); last axe findings fixed (heading order on /about/our-story, focusable scrolling table) and `scripts/a11y/axe-all-pages.mjs`; content check decodes links. | axe over all 1,385 locale pages: 0 violations; 0 broken internal links; unit 719 passed; Playwright chromium 260 passed; Lighthouse sample of 10 page types in the PR body. |
