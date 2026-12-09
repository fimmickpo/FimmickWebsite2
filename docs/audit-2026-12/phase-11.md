# Site audit, phase 11 (10 Dec 2026)

Follows [phase-10.md](phase-10.md). This phase is about how long the main thread is blocked on product, home and solution pages, and about downloads that nobody asked for.

**Result:** pages skip drawing the sections below the first screen until the visitor nears them, the home pages stop fetching the Roboto font twice, no page pre-loads the heroes of pages it links to, each video loop asks for one file, and the diagram code no longer ships to pages that do not draw it. Two illustrations were removed at the owner's request. No copy, figures, claims or names were added.

## 1. Why the old blocking number could not be trusted

`/en/products/geo` read about 100 ms of Total Blocking Time (TBT) in one run and 330 to 450 ms in the next, on the same code. The cause is in how the number is taken, not in the page:

- When the site's Roboto font arrives (about 1.2 s on the phone profile), Chromium lays out the whole page again, about 290 ms of the throttled main thread, mostly text shaping. It is not a script.
- If that work runs as a task the browser starts for the font, the Long Tasks API counts it. If it runs inside a drawing frame, the same work is invisible to the API. Which one happens depends on timing, so the column flips between two values.
- English product pages all pay it. zh-Hant product pages pay it four times, once for each Noto subset, and read as only about 180 ms.

So `template-vitals` now also reports **Long Animation Frame blocking** (LoAF), which includes drawing work, counted from first paint. In the same runs the TBT column swung 83 to 355 ms while LoAF stayed within about 15 percent. TBT is kept for continuity and the 300 ms budget is unchanged. **LoAF is reported, not gated.**

## 2. What changed, with its measured effect

"Before" figures come from the Task 2 report (production build of the code before that change, 5 runs, same phone profile) and from the Task 6 report; "after" is this phase's run on the final code (5 runs, production build on :3300, same profile: 390 by 844, 4x CPU, 1.6 Mbps).

| Change | Effect |
|---|---|
| **Illustrations removed** (owner request): the dark human-in-the-loop and GEO readiness illustrations, in 21 places across the home, products, hubs and forms content. The two SVGs are deleted. | The review-process blocks keep their text and are now one column. |
| **Long pages skip drawing below the fold** (`content-visibility: auto` with a reserved height) on product and home sections from the third on, and on the footer under them. Anchors, find-in-page, print, reload and Back are handled: a page opened at an anchor, reloaded, or reached by Back/Forward (a full load, or a soft Back within the app) draws everything; print forces every section visible. | LoAF falls on every page it touches (table below). `/zh-hant` transfers 953 KB then and 738 to 744 KB now, because Noto subsets used only by lower sections are fetched when those sections are drawn. |
| **Roboto preload kept off the home pages after hydration too.** The hint was also in the page's inline data and came back when the page woke up. `home-font-hints` now runs before `csp-meta` (build order changed in `package.json`, CI and the README). | Firefox and WebKit fetch the font once on `/en` and `/zh-hant` (it was twice) and no longer warn that it was preloaded but not used. |
| **No prefetching by default.** Every internal link goes through one `AppLink` that does not prefetch; an ESLint rule forbids importing `next/link` anywhere else. | After the first per-link fixes (4899cff), a sweep of 33 pages still found 7 that downloaded posters, the hero or fonts of the pages they link to, with 20 "preloaded but not used" warnings in all; with `AppLink`, 0 warnings on all 33. Cost: the first click on a link fetches a small page payload instead of finding it ready. |
| **One source per loop.** The browser asks `navigator.mediaCapabilities` whether it can decode the AV1 file smoothly; yes picks the WebM, no answer or no API picks the MP4. A source that fails is swapped once, and a loop that cannot play gives up its autoplay slot. | Playwright's WebKit no longer makes the cancelled WebM request. Chromium and Firefox still play the WebM. |
| **Diagram components shipped only where drawn** (`blocks-diagrams.tsx`, `blocks-examples.tsx`). | JS transfer on `/en` 181 to 174 KB, on `/en/products/geo` 179 to 177 KB. Output markup is identical on the 11 pages compared. |
| **Product context links given a 24 px target** (`display: inline-block`). The industry links in the "context" section were `display: inline`, so their box was the 19 px text box on every load. Axe's spacing exception happened to pass them until the mobile run below flagged them. | Pre-existing undersized target, surfaced by this phase's mobile axe run; fixed. |
| **The axe sweep audits rendered pages.** `scripts/a11y/axe-all-pages.mjs` now adds `content-visibility: visible` before it runs. | With sections skipped, axe measures links in them as collapsed boxes and reported overlaps that do not exist on a real page (the flagged links were about 2,000 px apart). Real pages are unchanged; the sweep just audits them with every section drawn. |

### Before and after (phone profile, 5 runs, medians)

| Page | LCP ms | CLS | TBT ms | LoAF ms | JS transfer |
|---|---|---|---|---|---|
| `/en` | 1036 to 752 | 0 to 0 | 115 to 91 | 351 to 141 | 181 to 174 KB |
| `/zh-hant` | 940 to 1076 | 0 to 0 | 143 to 121 | 1669 to 322 | 174 KB (no earlier figure) |
| `/en/products/geo` | 960 to 788 | 0 to 0 | 330 to 151 | 335 to 161 | 179 to 177 KB |
| `/zh-hant/products/geo` | 1648 to 1096 | 0 to 0 | 147 to 89 | 618 to 222 | 177 KB (no earlier figure) |
| `/en/products/crm-ops` | 1016 to 796 | 0 to 0.002 | 90 to 247 | 345 to 257 | 177 KB (no earlier figure) |
| `/en/solutions/content-production` (not touched by the below-the-fold change; control) | 956 to 1404 | 0 to 0 | 103 to 270 | 308 to 292 | 179 KB (no earlier figure) |

Sources: "before" for LCP, CLS, TBT and LoAF is the Task 2 report's before column; JS "before" is the Task 6 report (only `/en` and geo were measured). Different runs on the same machine, so differences of a few hundred ms are within the spread seen all phase, for instance the control page's LCP read 912 ms and TBT 255 ms in a later 5-run repeat, and crm-ops read LoAF 163 ms right after the change. Read the table as: LoAF fell on the pages that skip rendering, most on `/zh-hant` (1669 to 322 ms); TBT swings both ways on pages that did not change, which is why it is not the number to trust. All six pages are within the 300 ms TBT, 2,500 ms LCP and 0.1 CLS budgets.

## 3. Build and checks

All run against the production build of this branch's head (`b927c0e` plus the later notes commit), served with `next start -p 3300`. The build follows the CI chain with the new order: `next build`, unstamped-nav, stamp, **home-font-hints, csp-meta**, mark-cp1-build.

**Gates (all passed):**
- `tsc --noEmit`; `eslint .` (0 errors, 1 warning that was already there); `npm test` (1,247 passed, 10 skipped; hans table up to date, 530 characters);
- `prove-cp1-gates --fixtures` and `--live`: negative proofs passed;
- `assert-production-build`: 1,385 prerendered pages without noindex;
- `assert-public-copy`: no internal markers in 1,382 pages;
- `csp-meta --check`: all 1,387 pages carry a matching script policy;
- `home-font-hints --check`: no site Roboto preload in `/en` or `/zh-hant`;
- `assert-cp1-build-output --expect=production --checks=nav,notes,routes`: 8 public-note markers, as inventoried;
- `assert-known-baseline --part=html`: 1,385 pages, 8 marker rows, 0 raw 404 probes, 227 inventory rows;
- `assert-kh-runtime-closure`: 0 failures;
- `build-hans-table --check`; `build-noto-subset --check` (all 4,289 published CJK characters covered); `generate-kh-hans-pins --check`;
- `check-hans`: no Traditional characters outside marked elements (150 zh-Hans pages).

**Site checks (`--base http://localhost:3300`):**

| Check | Scope | Result |
|---|---|---|
| `site-sweep` | 1,233 sitemap pages | 0 problems |
| axe `--all`, desktop | 1,385 pages | 0 violations |
| axe `--all --mobile` | 1,385 pages | 0 violations (after the two fixes in section 2) |
| Reflow at 320 px | 1,233 pages | 0 overflow |
| Keyboard, desktop | 45 pages | 0 findings |
| Keyboard, phone | 45 pages | 0 findings |

The first mobile axe run failed with 12 `target-size` violations on 33 nodes, on the product pages. The links were undersized (fixed); after that, axe reported them as "partially obscured" by links in later sections, which is the collapsed-box artefact (fixed in the script). Both are in section 2.

**Vitals** (`template-vitals`, phone profile): the six pages above, 5 runs, all within budget. The full 30-page run at 3 runs read 9 pages over budget (TBT on eight, plus LCP 2,504 ms on `/zh-hant/solutions/content-production`) right after the axe and keyboard sweeps; the same pages re-run at 5 runs were all within budget (highest TBT 255 ms, `/en/solutions/content-production`; highest LCP 1,788 ms, `/zh-hant/services`). As in phase 10, a first pass at few runs on a busy machine over-reads, and the TBT column is the noisy one. The LoAF column on zh-Hant pages is still the largest (up to 636 ms on `/zh-hant/services/seo-aeo` in the re-run).

**Full Chromium end-to-end run** (review build, `CI=1`): 367 passed, 1 skipped (the photo spec's own conditional skip), 0 failed, in 4.2 minutes. The axe spec's 86 tests took 451 s of worker time in all (longest 6.8 s). Phase 11 tasks ran only focused sets on the Windows host; this is the first full run of the final code. The Firefox, WebKit, iPhone and iPad set runs in CI's `browsers` job and was run per task, not in one pass at the end.

## Known and accepted

- **GEO reserved heights.** Skipped sections reserve one median height per section; GEO is longer than the median, so its scrollbar can grow by up to about 900 px (390 px wide) or 420 px (1440) on first scroll. The drift tests for it have wide budgets (1000, 480, 760 and 300 px). A real fix is a per-page height table, which is a component change.
- **`data-cv-off` stays for the document.** A page reloaded or reached by Back/Forward draws everything, and so does every page after a soft Back (an App Router popstate, the usual Back since `AppLink`): the flag is set then and stays for the rest of that document, so later pages draw in full. Only the saving is lost; the scroll position is kept.
- **`solutions/[slug]`** still ships the whole diagram module (about 33 KB) for the one before/after diagram it draws.
- **Linux WebKit loop behaviour** is first exercised by CI's `browsers` job; locally only Playwright's Windows WebKit was run. One Mobile Safari "home sections never fade" timeout passed on rerun and is worth watching.
- **Font count in the smoke test** is "at most one", not "exactly one", Roboto request per home page.
- A pre-existing race remains in iPhone WebKit: opening a URL with a fragment can overshoot by about 197 px when Roboto swaps in during the smooth scroll (3 of 8 runs, with or without this phase).

## Still for the owner

Unchanged from phase 8, 9 and 10:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- splitting the v52 page styles;
- the product schema;
- a screen reader session (VoiceOver on iPhone, NVDA on Windows) on the home page, a product page and the contact form;
- real-device checks of the loops on iPhone and macOS Safari, and keyboard navigation with Option+Tab;
- the three appearances of GEO, Studio and CRM on home;
- watching the two CI jobs' times;
- from the visual layer: (a) case photos, (b) a figure-free GEO capture, (c) a case visual at the end of the products section, (d) the AV1 codecs string `av01.0.04M.08`.

Carried over and sharpened by this phase:
- **`font-display: optional`** for the site Roboto. With the font preloaded at High priority and arriving at about 1.2 s on the phone profile, it would usually miss the block window, so there would be no swap and no whole-page layout on a first visit, at the cost of fallback text on that visit. A brand decision; `app/fonts.ts` is protected.
- **The inlined CSS repeated in the page data.** The same stylesheet text appears again inside the inline Flight data, about 40 KB gzip on every page, which also delays the font.
- **Whether to keep the inlined Noto faces** (from phase 10).

New in this phase:
- **Whether to gate on LoAF.** It is reported only. Gating it needs a budget decision; today's values run 140 to 640 ms on the pages above.
- **Fewer, larger Noto subsets for zh-Hant.** Four subsets arrive separately on a zh-Hant product page and each one lays the page out again (250 to 500 ms each in a trace). One or two larger files would cost bytes and save relayouts.
- **Confirm brotli on the host.** The numbers here are transfer sizes from `next start`; the production host should compress text with brotli.
- **A real Safari check of the AV1 choice.** Playwright's WebKit has no `navigator.mediaCapabilities`, so it takes the MP4 path; whether real Safari answers yes or no, and what it then plays, has not been seen.
