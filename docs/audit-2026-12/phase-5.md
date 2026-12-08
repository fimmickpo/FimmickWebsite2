# Site audit, phase 5 (8 Dec 2026)

Follows [phase-4.md](phase-4.md). It closes phase 4's one open speed item, the zh-Hant home page over its blocking-time budget, and extends the site sweep to the files written for AI assistants and feed readers.

No copy, figures, claims or names were added.

## 1. zh-Hant: the late font swap

**What phase 4 left:** after the Noto face rules were inlined, the zh-Hant home page was still at about 400 ms total blocking time (TBT), against a 300 ms budget.

**The cause.** Long-animation-frame attribution, phone profile (4× CPU), production build:
- The time went to style and layout, not to scripts.
- zh-Hant had one long frame that English did not have: 600–650 ms, starting at about 1.45 s.
- The two "core" Noto subsets (the most common Traditional characters, 112 KB and 87 KB) finished downloading at that exact moment.
- The browser asks for a web font only once its first style pass finds text that needs it. That pass is itself slow on a phone, so the fonts arrived late and the swap re-laid out the whole page during hydration.
- English avoids this because next/font preloads its Roboto file.

**The fix:** preload the two core files on the zh-Hant home page (`lib/noto.ts`, `app/[locale]/page.tsx`).
- The paths are read from the generated face rules, so a re-subset keeps them in step.
- `tests/unit/noto-preload.test.ts` fails if they go missing.
- It uses React's `preload()`. A rendered `<link rel="preload">` was also hoisted by React and appeared twice in the HTML.

**How the scope was chosen.** All runs used `template-vitals.mjs`, the phone profile, and builds measured one after the other on the same machine. Five runs per page unless noted.

1. **Preload on every Chinese page.** zh-Hant TBT improved everywhere: home 441 → 88 ms.
   - **zh-Hans:** in the lab run, its pages did not download those two files before the measurement ended. With the preload, they arrived about 200 KB earlier on every zh-Hans page, and its home LCP moved from 976 to 1,924 ms. *Corrected in phase 6:* the first version of this report said zh-Hans pages do not use the files. They do: a real browser fetches them later, as sections below the first screen are drawn. The cost was early competition with the hero, not bytes the pages never need.
2. **zh-Hant pages only.** The final all-locale check caught a layout shift on the zh-Hant SEO/AEO page, with CLS 0.157 against a 0.1 budget.
   - **What happened:** the heading there mixes Latin and Chinese, and its font stack starts with Roboto. The 200 KB of Noto now shared the connection with the 40 KB Roboto file, which arrived after the first paint. The heading then re-wrapped by one line, and everything below moved up 38 px.
   - **How it was confirmed:** twelve alternating loads of the same build:
     - with the preload, five of six shifted by 0.157;
     - with the preload stripped from the HTML, all six measured 0.002.
   - **A low-priority preload** (`fetchpriority="low"`) removed the shift but gave back the home gain, with home TBT at 666 ms.
3. **The zh-Hant home page only (what shipped).**
   - It was the only page over budget.
   - Its hero heading uses the hero's own fonts, not Roboto, so the earlier swap moves nothing. CLS was 0 in every run of every variant.
   - The other zh-Hant pages were already within budget without the preload.

| zh-Hant page | TBT, before | TBT, shipped | LCP, before | LCP, shipped | CLS, shipped |
|---|---|---|---|---|---|
| Home | **441** | **90** | 1,140 | 920 | 0 |
| Products hub | 123 | 95 | 1,272 | 1,196 | 0 |
| GEO product | 190 | 193 | 1,588 | 1,516 | 0 |
| Solutions hub | 163 | 97 | 1,272 | 1,072 | 0 |
| Content production | 126 | 83 | 1,240 | 1,172 | 0 |
| Services hub | 141 | 113 | 1,752 | 1,744 | 0 |
| SEO/AEO service | 125 | 92 | 1,428 | 1,212 | 0.002 |
| Property case | 123 | 88 | 904 | 876 | 0 |
| Knowledge Hub | 114 | 98 | 1,128 | 1,052 | 0 |
| Contact | 112 | 89 | 900 | 876 | 0 |

All times are in ms. Only the home page changed, so the differences on the other pages are run-to-run variation. All ten pages are within budget.

**Costs:**
- **The zh-Hant home page:** no extra bytes. It already downloaded both files; they now start earlier.
- **Every other page:** byte-for-byte unchanged by this phase.

## 2. Links in the files written for machines

`scripts/seo/site-sweep.mjs` now also resolves every link in:
- `/llms.txt` and `/llms-full.txt`, read by AI assistants;
- the three Knowledge Hub feeds.

It found one problem:
- **The problem:** `llms.txt` listed `/en/services/ai-training`, which redirects (308) to `/seminars`, the D13 decision.
- **The cause:** the catalog still holds that page's metadata. `llms-full.txt` and the hub lists already filter out catalog pages without their own route; `llms.txt` did not.
- **The fix:** it now applies the same filter. A test in `tests/unit/llms.test.ts` fails if `llms.txt` links any path in the redirect list. The test was checked to fail without the fix.

## 3. Also in this phase

The phone-menu end-to-end test retried its first press. It could fail when CI pressed the button before hydration. That was PR #131, merged separately.

## 4. Build and checks

- **Production build:** passes.
- **Type check and lint:** pass.
- **Unit tests:** 1,175 pass, 10 skipped.
- **Gates:** all pass.

  | Gate | Result |
  |---|---|
  | `assert-production-build` | 1,409 pages indexable |
  | `assert-public-copy` | no internal markers on 1,406 pages |
  | `assert-cp1-build-output` | pass |
  | `assert-known-baseline --part=html` | pass |
  | `prove-cp1-gates --fixtures` | pass |
  | `assert-kh-runtime-closure` | pass |
  | `csp-meta --check` | 1,411 pages |
  | `build-hans-table --check` | pass |
  | `build-noto-subset --check` | pass |
  | `home-font-hints --check` | pass |
- **Site sweep on the final build:** 1,254 sitemap pages, `llms.txt`, `llms-full.txt` and the three feeds, with no problems.
- **Lab vitals:**
  - **zh-Hant, on the shipped build:** all 10 pages are within budget (the table in section 1).
  - **The all-locale run** (3 runs) was taken while other applications held the machine at about 54% CPU. Blocking time rose across all three languages, including English pages this phase does not touch, so its TBT figures are not used here.
  - **Its one real finding** was the SEO/AEO layout shift, which led to the home-only scope.

## Still for the owner

Unchanged from phase 4:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- `font-display: optional`;
- whether to keep the inlined Noto faces.

After launch, compare zh-Hant INP and LCP against English in the field (`scripts/monitoring/rum-summary.mjs`). This shows whether the lab gain holds on real phones.
