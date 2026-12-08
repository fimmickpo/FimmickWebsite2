# Site audit, phase 4 (8 Dec 2026)

Follows [phase-3.md](phase-3.md). The owner chose four areas:
- a sweep of the whole site instead of sample templates;
- the zh-Hant speed fix;
- internal linking for search engines and AI answers (SEO/GEO);
- real-browser checks on a phone.

No copy, figures, claims or names were added.

## 1. Full-site sweep

All checks ran against the local production build (`SITE_ENV=production`).

| Check | Tool | Coverage | Result |
|---|---|---|---|
| Status, one `<h1>`, canonical, hreflang (present where the sibling page exists, pointing at sitemap URLs, reciprocal), JSON-LD parses and is typed, `<img alt>`, every internal link and `#anchor` | `scripts/seo/site-sweep.mjs` (new) | every sitemap URL: 1,254 pages | no problems |
| axe-core, WCAG 2.0–2.2 A/AA and best practice | `scripts/a11y/axe-all-pages.mjs` | 321 locale pages | 0 violations |
| Keyboard: skip link, visible focus, no traps, the menu at 390 px | `scripts/a11y/keyboard-sweep.mjs` | 108 pages, 40 Tab stops each | no problems |
| Horizontal overflow at 360 and 720 px, console errors, link status | `scripts/qa-sweep.mjs` | 450 pages × 2 widths, 1,537 internal links | no problems |

About hreflang on archive articles:
- Many Knowledge Hub archive articles exist in only one or two languages.
- Their alternates correctly list only the languages that exist.
- `site-sweep.mjs` flags a missing alternate only when the same path exists in the other locale. None did.

The new script also counts each page's inbound links from other pages' `<main>`, leaving out the header and footer. Section 3 uses that count.

## 2. zh-Hant speed: Noto faces inlined

Phase 3 found the cause of zh-Hant's blocking time:
- The Noto `@font-face` sheet loaded asynchronously and arrived at about 1.8 s on the phone profile.
- Applying it then restyled the whole page in a single long task, in the middle of hydration.

This phase tried two ways of declaring the faces before first render:
- **B:** inline the whole 25 KB sheet in the head. It is 8 KB gzipped.
- **C:** inline only the two "core" faces and load the rest asynchronously.

**First test, through a local rewriting proxy.** The results were not usable:
- Setup A (the current site, passed through unchanged) varied widely from earlier runs.
- B and C produced 7–8 s LCP outliers, caused by the proxy holding back the HTML it rewrote.

**Second test, B built into the site and served directly.** This was measured back to back with a fresh build of A on the same machine, with nothing else running: `template-vitals.mjs`, phone profile, 5 runs.

| zh-Hant page | TBT, A (async sheet) | TBT, B (inlined) | LCP, A | LCP, B |
|---|---|---|---|---|
| Home | 581 | 394 | 1,652 | 1,028 |
| Products hub | 402 | 105 | 1,524 | 1,208 |
| GEO product | 127 | 141 | 2,000 | 1,548 |
| Solutions hub | 346 | 117 | 1,348 | 1,080 |
| Content production | 98 | 93 | 1,420 | 1,164 |
| Services hub | 413 | 105 | 1,608 | 1,740 |
| SEO/AEO service | 465 | 111 | 1,560 | 1,284 |
| Property case | 90 | 89 | 1,104 | 868 |
| Knowledge Hub | 80 | 174 | 1,408 | 1,068 |
| Contact | 89 | 80 | 1,060 | 872 |
| **Pages over budget** | **5** | **1** | | |

All values are in ms.

**What shipped:** B. The faces are now inlined on Chinese routes in `app/[locale]/layout.tsx`.
- It uses the same fonts with the same `font-display: swap`, so visitors see the same pages. The browser simply knows the faces from its first style pass.
- English pages carry none of it.
- The cost is about 8 KB of gzipped HTML on each Chinese page, which the browser cannot cache separately.
- The change is a separate commit, so it can be reverted alone.

**Not tried:** `font-display: optional`. It changes what first-time visitors see, so it is still the owner's call.

**Still over budget:** the zh-Hant home page, at about 400 ms TBT. Its hero animation and poster are the remaining cost.

*Update (phase 5):* the remaining cost turned out to be a late font swap, not the hero. A preload of the two core Noto subsets brought the zh-Hant home page to 90 ms. See [phase-5.md](phase-5.md).

**After launch:** compare zh-Hant INP and LCP against English in the field (`scripts/monitoring/rum-summary.mjs`).

## 3. Internal linking (SEO/GEO)

- **Related case studies:**
  - **The problem:** each case page listed "the first three cases that share an industry or service", in registry order. Cases near the top filled every rail, and 9 of the 20 case studies were linked from no other case page:
    - b2b-trading-supplier-intelligence
    - professional-services-proposal-drafting
    - finance-management-reporting
    - hr-knowledge-onboarding
    - restaurant-group-local-growth
    - automotive-lead-test-drive
    - property-management-resident-support
    - cross-border-market-expansion-desk
    - public-sector-community-feedback
  - **The fix:** `relatedCases` in `content/relations.ts` ranks the other cases by what they share with the one being read. A shared industry scores 3, each shared service 2, and each shared product 1.
  - **The result:** every case study is now linked from at least one other case page. `tests/unit/related-cases.test.ts` holds this.
- **Knowledge Hub categories:**
  - **The problem:** an article's section label (for example "CRM") was plain text, and each category page had a single inbound link, from the hub filter.
  - **The fix:** the label now links to the article's category page, but only when that page lists the article in the same language.
- **Not changed:**
  - The terms and search pages are reached from the footer and the header.
  - Pricing, Growth, Insights and Partners each have one link from the main content. Adding more would mean writing new copy, which this audit does not do.

## 4. Phone checks in a real browser

The journeys were walked at 375 × 812 in the browser pane, on the production build:
- **Menu:** opening the menu, expanding groups, and moving to a product page.
- **Language switch:** switching 繁 → 简 from a product page keeps the same page, sets `lang="zh-Hans"`, closes the menu, and adds no horizontal overflow.
- **Enquiry form:**
  - Inputs are 16 px, so iOS does not zoom on focus.
  - `autocomplete` and input types are correct (name, email, organization, tel), and fields are 52 px tall.
  - The honeypot field is off-screen, `aria-hidden` and out of the Tab order.
  - An empty submit moves focus to the first required field. It was not submitted with data.

No defects were found. The automated sweeps in section 1 cover the rest of the pages at phone widths.

## 5. Build and checks

- **Production build:** passes.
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
- **Final lab vitals** (`template-vitals.mjs`, 3 runs, all locales): 28 of 30 pages are within budget, and LCP is within budget everywhere.

  | Over budget | TBT | Note |
  |---|---|---|
  | zh-Hant home | 393 ms | Section 2 |
  | EN GEO product | 311 ms | Noise. English pages are unchanged by this phase, and this page measured 91 ms in phase 3. |
- **zh-Hans also improved,** since it shares the layout. Home LCP went from 1,316 to 972 ms, and its knowledge hub TBT from 236 to 109 ms.
- **The site sweep, rerun on the final build:** no problems.
  - The CRM category page now has 10 inbound links from article content.
  - The automotive and public-sector case studies are each linked from two case pages.
- **Unit tests:** 1,173 pass, 10 skipped. The three new tests are in `related-cases.test.ts`.

## Still for the owner

Unchanged from phase 3:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- `font-display: optional` (section 2).

New: whether to keep the inlined Noto faces, for their +8 KB of HTML per Chinese page. This audit recommends keeping them.
