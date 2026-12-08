# Site audit, phase 3 (8 Dec 2026)

Follows [phase-2.md](phase-2.md). Scope from the owner: remaining performance, zh-Hans localisation, launch blockers, and the content gaps the phase 2 audit left open. No figures, claims or names were added; every content change reuses copy the site already publishes.

## 1. zh-Hans localisation

Character conversion (OpenCC, Hong Kong to mainland) left Hong Kong word forms on the Simplified pages. Six entries were added to the glossary in `scripts/i18n/build-hans-table.mjs`:

| Traditional | Was | Now |
|---|---|---|
| 帳戶 | 帐户 | 账户 |
| 紀錄 | 纪录 | 记录 |
| 部份 | 部份 | 部分 |
| 透過 | 透过 | 通过 |
| 營運 | 营运 | 运营 |
| 睇樓預約 (Cantonese) | 睇楼预约 | 看房预约 |

The same five Simplified replacements were applied to the stored Simplified copy: the `content/v52/pages/*.json` overrides, `catalog.json`, `meta-descriptions.json` and the 404 chrome, 129 strings in all. `部份` is spelt the same in both scripts, so the stored files were left alone for that one. Every context was checked and refers to accounts, records or operations.

**Product-context links** ("Where it fits" on product pages) showed English service names on Chinese pages without marking them as English. The site's menus deliberately use the English service names (`lang="en"`), so these links now carry the same marker rather than a new Chinese name.

**Left as is:** 掃描 (scanning, the action) and 體檢 (the health check, the deliverable) are both used, and each reads correctly where it appears. Choosing one is a call for a native reviewer.

## 2. Launch blockers

- **R1, the `Sitemap:` line:** `app/robots.ts` now writes `Sitemap: https://www.fimmick.com/sitemap.xml` on production builds only (`SITE_ENV=production`). Review builds still disallow everything and have no Sitemap line. `tests/unit/robots.test.ts` covers both cases. The launch runbook (B3) and the release runbook (R1, step 3a) are updated.
- **Gates on Windows:**
  - `scripts/v52/cp1b-lib.mjs` built fixture paths from `URL.pathname`, which gives `C:\C:\…` on Windows, so `assert-known-baseline` and `prove-cp1-gates` crashed there. They now use `fileURLToPath`.
  - The five unit tests that only failed on Windows now pass or skip correctly:
    - `fonts.test.ts`: the test now builds file paths with `/`.
    - `home-font-hints`: the script now prints paths with `/`.
    - Three `locale-html-artifacts` symlink tests now skip only when the machine cannot create symlinks (Windows without Developer Mode). They still run on CI.
- **Result on Windows:** every build gate runs, and the unit suite passes in full (1,170 pass, 10 skipped).

## 3. Content gaps

- **KOC service page:** AI Creator Studio describes itself as the "Brand-Side KOC Programme Studio", and the KOC page's copy already links it, but its "Related products" rail showed only AI Content Studio. The rail came from the legacy product registry, which does not list the newer products.
  - Service pages now also card any product page their copy links, using that product's published catalog title (name and strapline).
  - This applies to every service page in the same position.
- **Solutions hub:**
  - The "Creator teams" and "New market" entries are scenario headings with related products, not solution cards, so they need no landing page.
  - Writing new solution pages would mean new copy and claims, so this was left to the owner.

## 4. Performance

### Clean measurement

The measurement used `scripts/perf/template-vitals.mjs` (it now takes `--locales`) on the local production build: phone profile, 3 runs, with nothing else running on the machine.

- **EN and zh-Hans:** all 20 pages are within budget. Service pages:

  | Page | TBT |
  |---|---|
  | EN SEO/AEO service | 115 ms |
  | zh-Hans SEO/AEO service | 240 ms |

  Phase 2's 388 ms and 318 ms for these pages were noise. The extra JS on service pages is Next.js prefetching linked routes after load, not the page's own bundle.
- **zh-Hant:** 5 of 10 pages are still over the 300 ms TBT budget:

  | Page | TBT |
  |---|---|
  | Home | 908 ms |
  | Products hub | 432 ms |
  | Solutions hub | 371 ms |
  | Services hub | 382 ms |
  | SEO/AEO service | 473 ms |

  LCP is within budget everywhere.

### The Noto Sans TC investigation, corrected

Phase 2 put zh-Hant's extra blocking time down to parsing the font. This phase found otherwise:

- **The real cost is applying the stylesheet late.**
  - The Noto stylesheet (25 KB of `@font-face` rules with unicode ranges) loads without blocking render, through the `media="print"` swap.
  - On the throttled phone profile it arrives at about 1.7–1.9 s.
  - Applying it then makes the browser restyle and re-shape the whole page in the middle of hydration. That shows up as a single 600–900 ms task, with no script running in it.
- **The earlier `font-display: optional` result was an artifact.**
  - An A/B test that rewrote the stylesheet through Playwright's request routing suggested `optional` would fix it.
  - That routing skipped the network throttle, so the stylesheet arrived early and the late restyle never happened.
  - With `optional` actually shipped in the build, the home page still measured about 650 ms. The change was dropped and did not ship.
- **Results through an unmodified local proxy** (TBT in ms, median of 5; LCP in ms):

  | Strategy | Home | Solutions | Services | LCP, home |
  |---|---|---|---|---|
  | async, `swap` (as shipped) | 438 | 88 | 100 | 1,648 |
  | async, `optional` | 88 | 88 | 87 | 1,656 |
  | render-blocking, `optional` | 98 | 97 | 92 | 2,404 |
  | render-blocking, `swap` | 95 | 104 | 98 | 2,200 |

  Through the proxy, `optional` helped. Served directly, it did not. The outcome depends on exactly when bytes arrive, so the lab cannot show a reliable win. Making the stylesheet render-blocking removes the late restyle, but costs 500–750 ms of LCP.
- **Next step** (superseded: [phase-4.md](phase-4.md), section 2, inlined the faces, and zh-Hant hub TBT fell to about 110 ms):
  - Decide with field data after launch (`scripts/monitoring/rum-summary.mjs`: INP and LCP on zh-Hant against EN).
  - The candidates are a smaller core `@font-face` sheet inlined in the head, with the rest loaded later, or `font-display: optional`.
  - Either one changes what first-time visitors see, so it is a brand decision.

## 5. Build and checks

- **Production build** (`SITE_ENV=production`) passes.
- **Gates:** all pass, now on Windows too.

  | Gate | Result |
  |---|---|
  | `assert-production-build` | 1,409 pages indexable |
  | `assert-public-copy` | no internal markers on 1,406 pages |
  | `assert-cp1-build-output` | pass |
  | `assert-known-baseline --part=html` | pass |
  | `prove-cp1-gates --fixtures` | pass |
  | `assert-kh-runtime-closure` | pass |
  | `csp-meta --check` | pass |
  | `build-hans-table --check` | pass |
  | `build-noto-subset --check` | pass |
- **Unit tests:** 1,170 pass, 10 skipped.
  - The R9 golden snapshot was regenerated for the intended output changes: Simplified wording, the `lang="en"` marker, and the new product cards.
  - Four tests that hard-coded the old Simplified forms now expect the new ones.
- **In the browser:** the KOC page shows AI Creator Studio in its related products, and `robots.txt` on the production build lists the sitemap.

### Still for the owner

From phase 2: the product count (twelve), the NGO line, "Alert review", and the 掃描 / 體檢 naming. From this phase: the zh-Hant font strategy (section 4).
