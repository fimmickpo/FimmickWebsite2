# FIMMICK design review · 20 November 2026

**Keep the circle. Give the next screen a job.** On the phone, the promise, the decision-maker and the consultation link all fit above the fold. The following 10,062 pixels of English homepage ask a buyer to connect products, people and outcomes across several grids. The strongest material for that journey already exists in the three steps on the AI Platform product page.

## Scorecard

Editorial scores are on a ten-point scale. The weighted design jury estimate is **6.9/10** using Design 40%, Usability 30%, Creativity 20% and Content 10%. Performance is a separate engineering assessment.

| Criterion | Score | Evidence and judgment |
|---|---:|---|
| Design | 7 | The black hero, pink circle and green rule read at phone size. Roboto and the CJK fallback provide a common voice. The three job cards occupy equal columns despite markedly different text lengths. The product and case pages use almost the entire 1,120 px inner width for paragraphs. Typographic measure and whitespace would do more here than another accent colour. [Job grid](awwwards/baseline/grid-1440.webp) · [Case](awwwards/baseline/cases-1440.webp) |
| Usability | 7 | Both primary actions are visible at 390 px. The mailto consultation page explains what happens next. The advertised free scan has a disabled submit button in the baseline. The menu exposes `role="dialog"` and `aria-modal`, but keyboard opening leaves focus on the hamburger and Shift+Tab reaches the page behind it. Escape restores focus. [Mobile home](awwwards/baseline/hero-390.webp) |
| Creativity | 7 | The circle and incoming particles give FIMMICK a recognisable opening frame with motion disabled. On the platform product page, research, drafting and approval become three nearly identical outlined boxes. The change in responsibility deserves a change in composition. [Platform story](awwwards/baseline/story-1440.webp) |
| Content | 6 | The headline is broad. The following sentence names a specific boundary buyers care about. The property case identifies two separate client engagements and marks early rollout. The sign-off and qualitative outcome are easy to skim past. English technical terms sit within otherwise fluent Traditional copy. Simplified has distinct editorial structures and visible Markdown asterisks in the property case. In a browser, pausing the Simplified hero changes its button to English. [Interaction evidence](awwwards/baseline/interaction-before.json) |
| Performance | 7 | Mobile performance median 93. The headline paints at 3.061 s under simulation. A first eligible visit transfers 1.26 MB. The two largest requests are the film and poster. Layout remained stable. [Three cold runs](awwwards/baseline/mobile.json) |

## Baseline and reproducibility

`fimmickpo/FimmickWebsite2` at `d62416afc686116deb58394570660146d86f2f00`. Windows, Node 26.13, Playwright Chromium 1243, review-mode `next build` and a loopback `next start`. Screens at 1440 × 900 and 390 × 844. Local Lighthouse 13.5.0, default mobile simulation, three cold navigations to `/en`. Browser interaction samples used real clicks and key presses in unthrottled 390 px contexts.

| Measure | Result | Interpretation |
|---|---:|---|
| Lighthouse P / A / BP / SEO | 93 / 100 / 100 / 69 | `is-crawlable` was the only failing SEO audit. Review mode serves robots disallow, page noindex and an X-Robots-Tag. Measure indexable SEO separately on a loopback production-mode build. |
| LCP / CLS / TBT | 3,061 ms / 0 / 97 ms | The LCP element was `#c2-h1`. The four render-blocking stylesheets included the shared v52 sheet. |
| Interaction latency | 32 / 40 / 24 ms | Longest reported Event Timing duration across the sampled pause, menu-open and Escape interactions in EN / Hant / Hans respectively. Field p75 INP requires visitor data. |
| Transfer | 1,263,168 B | Mobile MP4 744,525 transfer bytes, PNG poster 226,310, first JS chunk 72,283. The hero already preloads a 32,352-byte subset font. CJK page fonts are self-hosted and use unicode ranges. |
| Mobile page heights | 10,906 / 10,299 / 8,810 px | EN / Hant / Hans. The English homepage contains 928 visible Latin tokens. Hant and Hans use different page structures. [Capture metrics](awwwards/baseline/metrics.json) |

`npm ci`, lint, typecheck, the review build and `capture-audit.mjs` passed. The capture ran with `OUT=before` in an isolated copy to preserve the historical cinematic evidence. The review assertion found all 1,385 prerendered pages noindex. Native Windows `npm test` returned 235 passed, eight existing skips and four failures. Three fixture setups require symlinks and one font test compares POSIX paths. Native `assert-known-baseline` also constructs a doubled drive prefix. Upstream Linux CI for the identical commit passed 239 unit tests, 273 browser tests, CP1, CP1b, the Hans scan and mobile Lighthouse (94 median of five). [Upstream run](https://github.com/fimmickpo/FimmickWebsite2/actions/runs/44111850411)

The requested motion recorder fails at line 34 because `.cine-hero__title` was retired. Use the current `.c2-hero`, `.c2-pause` and `.c2-skip` controls for new motion evidence. The dated award-pass screenshots and September verification register cover an earlier site. Chrome DevTools MCP was unavailable in the audit session. Lighthouse CLI, browser Event Timing, network requests, direct keyboard interaction and the source were used for this review.

## Ten gaps ranked by benefit and effort

| Rank | Gap and decision | Impact / effort | Implementation surface |
|---:|---|---|---|
| 1 | The main scan journey ends at a disabled submission. The contact journey does work. Preserve the approved capture boundary and resolve the scan service and fulfilment before advertising a working result. | High / high | `content/v52/catalog.json` (`scan`, `contact`), `components/v52/ChromeBehavior.tsx` |
| 2 | A modal menu allows focus into the background. Move focus to its close button, contain Tab in both directions and restore the trigger on dismissal. | High / low | `components/v52/ChromeBehavior.tsx` |
| 3 | Give the AI Platform's research → draft → decision sequence an actual reading order on screen, with the human handoff visible at rest. | High / medium | `components/v52/V52Screen.tsx`, `content/v52/catalog.json` (`products/aip`) |
| 4 | Simplified hero playback selects English captions and the English play label. Bind motion text to the current locale’s catalog record. | High / low | `public/hero-c2.js`, `content/v52/catalog.json`, `scripts/v52/` |
| 5 | Wide case paragraphs make two property engagements hard to distinguish. Use a label column, a readable text measure and a visible publication basis. | High / medium | `components/v52/V52Screen.tsx`, `app/styles/`, `content/v52/catalog.json` (`cases/*`) |
| 6 | Mobile LCP misses 2.5 s. Reduce early CSS and media contention, starting with the poster assignment before the motion guard. Re-measure the headline. | High / medium | `app/[locale]/layout.tsx`, `components/v52/V52Screen.tsx`, `public/hero-c2.js` |
| 7 | The three homepage jobs read like equally important tiles. Give the title its own column and the longest job enough space. | Medium / low | `app/styles/tokens.css`, `app/styles/`, `content/v52/catalog.json` (`home`) |
| 8 | Product browsing alternates between full-width cards and dense lists. Use the same heading measure, section rhythm and link affordance in both templates. | Medium / medium | `components/v52/V52Screen.tsx`, `public/v52/scoped.css` (generated reference), `app/styles/` |
| 9 | Catalog renderers differ across languages. Account for both `.prod-sec` and `.tess-body .sec` structure and check the physical mobile layouts. | Medium / low | `lib/v52/catalog.ts`, `lib/v52/routes.ts`, `components/v52/V52Screen.tsx` |
| 10 | Legacy capture tooling can report the wrong experience. Use v52 selectors and record the checked route, viewport, motion preference and build kind with each comparison. | Medium / low | `scripts/capture-motion.mjs`, `scripts/capture-audit.mjs`, `tests/e2e/signature.spec.ts` |

## Five Awwwards Site of the Day references

Comparisons use the award entries, credited interaction examples and product descriptions. Each suggests a specific decision for this site.

| Site and award date | Observed treatment | Application to FIMMICK |
|---|---|---|
| Heron AI · 12 Oct 2026 | The design agent proposes a fix and acts after approval. Featured products, storytelling and a hero interaction each have a credited example. | Put the reviewer at the end of one complete task. Preserve FIMMICK’s own circle and show the approval in readable HTML. [Award](https://www.awwwards.com/sites/heron-ai) |
| Cyera AI Guardian · 11 Nov 2026 | Three security planets each give the visitor a different task. The award identifies exploration and individual challenges. | Give each stage a different informational job. Scrolling to the next stage should explain who has responsibility. [Award](https://www.awwwards.com/sites/cyera-ai-guardian) |
| Cleo AI · 23 May 2026 | The jury entry distinguishes homepage entry, data and customer gallery. Financial information and customer experience get different visual registers. | Set case evidence in a quiet reading layout, visually distinct from the high-contrast product introduction. [Award](https://www.awwwards.com/sites/cleo-ai) |
| Fourmula AI · 2 May 2026 | Consistent visual assets are the product. The entry highlights seamless scroll, navigation and a dynamic hero. | Carry one visual element through the route change. The buyer can use the consultation link while the entry treatment runs. [Award](https://www.awwwards.com/sites/fourmula-ai) |
| Microsoft AI · 30 Nov 2025 | Landing-page scroll, team and about are separate features. Its restrained cream and brown palette lets the people carry the story. | Reserve the green decision marker for the human step. Keep the outcome and its limits together on paper-coloured case pages. [Award](https://www.awwwards.com/sites/microsoft-ai) |
