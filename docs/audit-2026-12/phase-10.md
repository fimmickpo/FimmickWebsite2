# Site audit, phase 10 (9 Dec 2026)

Follows [phase-9.md](phase-9.md) and the three visual-layer notes ([PR 1](visual-layer-pr1.md), [PR 2](visual-layer-pr2.md), [PR 3](visual-layer-pr3.md)). This phase hardens the site for browsers other than Chromium, and gives the home page's solution cards their product screens.

**Result:** the end-to-end suite now runs on Firefox and WebKit as well as Chromium, and every failure that showed up was fixed, or skipped with its reason where an engine cannot run the test. WebKit no longer downloads the home page's loop videos before anyone plays one. No copy, figures, claims or names were added.

## 1. Why: what WebKit showed

CI ran the full suite on Chromium only. Running the suite on Firefox, WebKit and the iPhone profile showed what that hid. The WebKit used was Playwright's build on Windows, which reported Safari 26.6. It is not real Safari, so everything below still needs a real device (see the owner list).

- **Before the fix**, WebKit and Mobile Safari had 38 and 32 failures out of 310 tests.
- **Root cause:** WebKit fetched all seven home-page loop sources even though the videos say `preload="none"`. It started the AV1 WebM, cancelled it, then fetched the MP4. That delayed the page's `load` event on `/en` and `/zh-hant`, or stopped it firing at all.
- **Fix:** a loop's sources are attached on its first play, so nothing is requested earlier.

Four of the tests assumed Chromium behaviour and were rewritten to be engine-aware:

| Assumption | What the other engines do |
|---|---|
| Scroll-driven animations exist | Firefox does not have them |
| Tab reaches links | Safari needs Option+Tab; Playwright's Windows WebKit reaches no links, even with Alt+Tab |
| A failed `<source>` falls through to the next one | WebKit does not |
| A 303 response can be mocked | Playwright's WebKit cannot |

Five tests are skipped on the engines that cannot run them, each with its reason in the skip.

**Refused autoplay.** When a browser refuses a first play (for example iOS in Low Power Mode), WebKit downloaded the whole clip after the refusal. The loop now returns to its empty state and fetches nothing until the visitor presses Play.

## 2. What CI runs now

- Chromium runs every spec, as before.
- Firefox, WebKit and iPhone 14 run six specs: smoke, visual-layer, reflow-focus, menu-a11y, enquiry and craft.
- iPad landscape stays on the smoke set.
- The WebKit projects have a 15 s budget for expectations that wait for playback to start.
- There are no retries.
- Firefox, WebKit, iPhone 14 and iPad run in a separate `browsers` job, in parallel with the main `checks` job (follow-up to PR 140), so the run takes as long as the slower job.
- Each browser-test step has its own timeout (20 minutes for Chromium, 25 for the others), so a hang fails that step and not the whole job.

**Measured:** locally, `CI=1 npx playwright test` on all projects: 608 passed, 5 skipped, 0 failed, in about 6.5 minutes. On the first Ubuntu CI run the step took 18.2 minutes (9.5 on main before this phase), and one test failed in WebKit and Mobile Safari: Playwright's Linux WebKit cannot decode these clips, so a wait for frames to advance never ended. That wait now runs only on Firefox, where it was needed. The merged run took 39 minutes in all (browser tests 22.8). The follow-up moves the other engines into a parallel job, and the main job's limit is back to 40 minutes.

## 3. Home solution cards show a product screen

Three of the six home solution cards now show the approved screen of a product, the same screen in every language:

| Solution | Screen |
|---|---|
| Property | GEO scan |
| Content production | Studio home |
| Customer engagement | CRM overview |

- **Management, website operations and market intelligence get none.** Market intelligence's only product with screens is GEO, which is already pictured on the property card, so it is not shown twice.
- The screens are byte copies of the originals, loaded lazily. They are below the fold and add about 800 KB in total.
- **Screen cards reserve their box before the image loads.** At 390 px wide, solution pages shifted by 210 px in Firefox, WebKit and the iPhone profile. They now shift by 0.
- The same change fixed the home solution cards' grid on phones.

## 4. Build and checks

All run against the production build of this branch's head. The production build and the gates follow the CI order.

**Gates (all passed):**
- the build chain: build, unstamped-nav, stamp, csp-meta, home-font-hints, mark-cp1-build;
- `assert-production-build`: 1,385 prerendered pages without noindex;
- `assert-public-copy`: no internal markers in 1,382 pages;
- `assert-cp1-build-output --expect=production --checks=nav,notes,routes`: 8 public-note markers, as inventoried;
- `assert-known-baseline --part=html`: 1,385 pages, 8 marker rows, 0 raw 404 probes, 227 inventory rows;
- `prove-cp1-gates --fixtures` and `--live`: negative proofs passed;
- `assert-kh-runtime-closure`: 0 failures;
- `csp-meta --check`: all 1,387 pages carry a matching script policy;
- `build-hans-table --check`: up to date, 530 characters;
- `build-noto-subset --check`: covers all 4,289 published CJK characters;
- `home-font-hints --check`: no site Roboto preload in `/en` or `/zh-hant`;
- `generate-kh-hans-pins --check`: no output;
- `check-hans`: no Traditional characters outside marked elements.

**Site checks (`--base http://localhost:3300`):**

| Check | Scope | Result |
|---|---|---|
| `site-sweep` | 1,233 sitemap pages | 0 problems |
| axe `--all`, desktop | 1,385 pages | 0 violations |
| axe `--all --mobile` | 1,385 pages | 0 violations |
| Reflow at 320 px | 1,233 pages | 0 overflow |
| Keyboard, desktop | 45 pages | 0 findings |
| Keyboard, phone | 45 pages | 0 findings |

**Vitals** (`template-vitals`, phone profile, 3 runs, 30 pages, budgets LCP 2,500 ms, CLS 0.1, TBT 300 ms): LCP and CLS are within budget on all 30 pages (highest LCP 2,008 ms, zh-Hant GEO; highest CLS 0.002). TBT was over on three English pages in the first run: `/en/products` 398 ms, `/en/products/geo` 425 ms and `/en/solutions/content-production` 330 ms. A re-run at 5 runs put the first and third back within budget (155 and 146 ms). `/en/products/geo` stayed over: 449 ms at 5 runs, 346 ms at 9.

That page is not a regression from this phase. The base of this phase (`4d67f40`) was built and measured the same way on the same machine and also reads 424 ms at 9 runs, against about 100 ms when visual-layer PR 2 measured it. Its transfer size is unchanged (424 KB then, 425 KB now). A long-task trace of the page shows one 170 to 230 ms task about half a second in. The cause of the difference from the earlier measurement is not known; it is listed below.

**WebKit spot check** (production server, Playwright WebKit 26.6, five fresh contexts, `/en`): the `load` event fired in 174 to 546 ms, and no `-loop.webm` or `-loop.mp4` request was made before a loop was played, in all five.

## Known and accepted

- A loop whose source genuinely fails is stripped, and fetched again on each later play.
- The refused-then-Play end-to-end test could flake if autoplay succeeds before the click.

## Still for the owner

Unchanged from phase 8 and phase 9:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- `font-display: optional`;
- whether to keep the inlined Noto faces;
- the inlined CSS duplication;
- splitting the v52 page styles;
- the product schema;
- a screen reader session (VoiceOver on iPhone, NVDA on Windows) on the home page, a product page and the contact form.

From the visual layer ([PR 3](visual-layer-pr3.md)):
- **(a)** case photos: non-identifying and client-permitted, under `public/media/case-photos/`; until then no case page shows a visual;
- **(b)** a figure-free GEO capture, so b2b-exporter can show a product screen;
- **(c)** keep a case visual at the end of the products section, not the top;
- **(d)** the AV1 codecs string `av01.0.04M.08`, checked against the files but not on a real iPhone.

New in this phase:
- **Real devices.** Confirm loop behaviour on a real iPhone and on macOS Safari, and keyboard navigation with Option+Tab. Everything above was run on Playwright's WebKit.
- **Unused-preload warnings.** WebKit reports the Roboto woff2 and the content-studio poster as preloaded but not used.
- **Source order.** AV1 comes first, so Safari makes one cancelled request for each loop that is played.
- **Three appearances on home.** GEO, Studio and CRM now appear as job loops, as catalogue loops and as solution-card screens. Whether that is too many is a design call.
- **CI time.** Watch the two jobs' times; the `browsers` job is not a required check unless branch protection is added to `main`.
- **`/en/products/geo` TBT.** It reads 350 to 450 ms on this machine now and about 100 ms earlier, and the same on the code from before this phase. Worth a re-measure on another machine before treating it as a budget miss.
