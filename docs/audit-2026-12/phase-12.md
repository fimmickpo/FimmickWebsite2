# Site audit, phase 12 (10 Dec 2026)

Follows [phase-11.md](phase-11.md). This phase removes weight that pages carried without using it, and makes the product pages' lazily drawn sections reserve their real height.

**Result:**
- Solution and product pages no longer ship diagram code or styles they never draw.
- Pages without video no longer ship the video players.
- Every page sends its inlined styles once instead of twice.
- Each product page reserves its own section heights.

A fifth change, fewer Chinese font files at load, was tried, measured slower and reverted. The 404 page no longer shows internal comments in its source.

No copy, figures, claims or names were added, and no page looks different.

## 1. What changed, with its measured effect

All figures are from production builds on :3300 with the `template-vitals` phone profile (390 by 844, 4x CPU, 1.6 Mbps) unless stated. "Gzip" is what `next start` serves; the host's compression for prerendered HTML is unknown (owner item below).

| Change | Effect |
|---|---|
| **Never-drawn diagrams removed from the solution and product routes.** All six solution slugs and twelve of the thirteen product slugs render the v5.2 page and return before the old body, so its diagram and example components never drew. `whatsapp-aigc`, the one product that still uses the old body, moved to its own route with the same URL, metadata and hreflang. | The 33 KB diagram chunk and 19.7 KB of diagram and example CSS leave the 18 solution pages and 36 v5.2 product pages. Raw HTML 29 to 40 KB smaller per page. Body markup and the whatsapp-aigc stylesheet set are identical to before. |
| **Media players only where media plays.** A new `V52MediaBody` renders the product and home bodies; routes without media no longer import the players. | Pages loading the loop-player chunk: 159 before, 45 after (home, the products hub, the twelve products, search). Services, contact, cases and legal pages drop a 16.8 KB chunk and load an 8.3 KB one (the image reveal they use). Markup identical on all 1,387 pages. |
| **Inlined styles sent once.** Next writes each inlined stylesheet into `<head>` and again into the page's inline data, where React never uses it (it matches the sheet already in the head by its address). A new post-build step, `scripts/v52/flight-css.mjs`, empties the second copy in the HTML; the `.rsc` files used by in-app navigation keep it. It runs before `csp-meta` and has a `--check` mode that fails if any page still repeats a sheet, if a page's data no longer decodes, or if the step silently did nothing. | `/en` 92.3 to 59.8 KB gzip (518 to 343 KB raw); `/en/products/geo` 86.7 to 54.5 KB; `/zh-hant/products/geo` 108.6 to 76.4 KB. In the discovery's interleaved test the HTML finished 0.7 to 0.95 s earlier on the phone profile; LCP did not move. Hydration clean in Chromium, Firefox and WebKit; in-app navigation to a page needing a new sheet still styles it (new smoke test, checked to fail when the step is left out). |
| **Each product page reserves its own section heights.** `scripts/v52/cv-heights.mjs` measures every v5.2 product's sections at ten widths (360 to 1280) into `lib/v52/cv-heights.json`; the product wrapper carries them as custom properties, and the media queries follow the layout's own breakpoints (700, 768, 901, 1024). The Phase 11 medians stay as the fallback. | Height change while scrolling, all 24 product pages, Chromium: at 390 and 1440 px from 16 to 1,753 px down to 0 to 6 px (also in Firefox and WebKit, except three Firefox pages at 31 to 41 px where it wraps one line differently); at 700 / 820 / 1000 px the medians went from 169 / 52 / 161 to 27 / 1 / 13 px. Between measured widths it is smaller but not zero (up to 172 px measured at 920 px, 81 to 164 px for GEO at 412 px). Cost: about 1.1 KB gzip per product page and 0.7 KB gzip of CSS on the 162 pages carrying the product sheet. |
| **No comments in the 404 page's source.** The 404 served by the proxy inlined its CSS with internal comments, including a draft label. The generator now strips comments, and a unit test fails if one returns. | No `<style>` in the built site carries a comment or an internal marker. |
| **Keyboard sweep sees rings drawn on the card.** On the solution pages the focus ring of a whole-card link is drawn on the card (`:has()`), which `keyboard-sweep.mjs` did not look for. It now accepts a ring on a near ancestor only if it is visible and disappears on blur. | The ring was always drawn (same findings on the pre-phase build). 0 findings on 108 pages. |

### Tried and reverted: fewer Chinese font files at load

The Noto core group was merged into one file and the characters zh-Hant pages draw at load were moved to the front of the "pages" group. Fewer files arrived, but the larger core file arrived after the first "pages" file and its swap ran as one long task:

| Page | Fonts at load | TBT ms | LCP ms |
|---|---|---|---|
| `/zh-hant/products` | 451 to 449 KB | 137 to 664 | 1,292 to 1,428 |
| `/zh-hant/services/seo-aeo` | 451 to 449 KB | 165 to 566 | |
| `/zh-hant/products/geo` | 451 to 343 KB | | |
| `/zh-hant` | 321 to 343 KB | | |

Two pages went over the TBT budget, so the font files are unchanged. The measurement of which characters zh-Hant pages draw at load (1,026 characters over 45 pages) is kept in `scripts/fonts/` for a future re-cut that does not merge the core.

## 2. Final checks (head of this branch, production build)

- Lint 0 errors, `tsc` clean, vitest 1,284 passed.
- Every post-build check passes: `flight-css`, `csp-meta`, `home-font-hints`, `cv-heights`, `assert-cp1-build-output`, `assert-known-baseline` (1,385 pages), `assert-kh-runtime-closure`, `build-hans-table`, `build-noto-subset` (4,289 characters), `generate-kh-hans-pins`, `check-hans` (150 pages).
- `site-sweep` 1,233 pages, 0 problems; axe desktop and mobile 1,385 pages, 0 violations; reflow at 320 px 1,233 pages, 0 overflow; keyboard 108 pages, 0 findings.
- Chromium e2e 443 passed; the one failure expects the review build's `noindex` header and was run against the production build (CI runs it on the review build).
- `template-vitals`, all 30 template pages, 5 runs: all within budget. Highest LCP 1,684 ms (`/zh-hant/services`), highest TBT 300 ms (`/en/contact`, on the budget), CLS 0 except 0.002 on `/zh-hant/services/seo-aeo`. Highest LoAF (reported, not gated): `/zh-hant/solutions` 859 ms, `/zh-hant/services/seo-aeo` 681, `/zh-hant/products` 656.
- Transfer, compared with the discovery's run before this phase: `/en` 393 to 362 KB, `/en/products/geo` 423 to 380 KB, `/en/solutions/content-production` 828 to 779 KB.
- The product drift rows were first written with a 24 px limit from Windows measurements. On Linux (CI) Chromium measured 26 to 41 px on nine of the 72 rows, a line wrapped differently, and the emulated iPhone needed over 60 s for one long page at 1440 px, pushing the browsers job past its 25-minute limit. The limit is now 57 px (the largest Linux reading plus 16 px), Chromium checks all twelve products while Firefox, WebKit and the emulated iPhone check the five longest and most engine-sensitive ones (the iPhone at phone widths only); with all twelve in four projects the browsers job ran past its 25-minute limit and unrelated tests failed on the busy runner, and `cv-heights --check` still fails at 16 px per section.

## 3. Not done, and why

- **Lazy 404 body** (about 3 KB gzip per page): the 404 recovery shell renders it on the client, so it needs its own test of `notFound()` on full and in-app loads. Medium-low confidence; left.
- **Sheets as links in `.rsc` files**: in-app navigation downloads every sheet's text again. Untested, low confidence.
- **content-visibility on hubs, services and solutions**: these zh-Hant pages now lead the LoAF column. Not measured yet; it needs its own reserved heights.
- **The zh `noto-faces` style** is still repeated in the inline data (25 KB raw on zh pages). Untested.
- **Search pages** still load every route's client code, including the loop player, because the search index imports every page module.

## 4. Owner items (unchanged from phase 11 unless noted)

- Confirm the host's compression for prerendered HTML: with brotli at its highest setting the styles-once saving is about 2.5 KB per page instead of about 32 KB.
- `font-display`, grouping the Chinese fonts differently, and splitting the page styles remain owner decisions.
- Real-device checks of the loops on iPhone and macOS Safari.
