# Visual layer, PR 3: verification notes (9 Dec 2026)

Follows [visual-layer-pr2.md](visual-layer-pr2.md). This is the whole-site check of PR 3 of the visual layer, on the production build of commit `6f51a87` (branch `design/visual-layer`). It was built the way CI builds production: `SITE_ENV=production npx next build`, then the unstamped-nav check, stamp, `csp-meta`, `home-font-hints` and `mark-cp1-build --kind=production`, all exit 0.

**Result:** every gate and site check passed. No page is over a vitals budget, and no page needed a nine-run re-measure (none had TBT above 250 ms or LCP above 2,200 ms at five runs). No code, test or gate was changed in this task. Playwright's `site.spec.ts` noindex check fails on a production build; that is a known local-only quirk, not a defect.

## 1. What PR 3 adds

- **Case pages, the `CaseVisual` mechanism:** it shows an owner-supplied, non-identifying, client-permitted photo, or the approved screen of a product the case names. The visual sits at the end of the case's "Products / capabilities used" section and loads lazily.
- **No figures on case pages:** screens that display a number are flagged (`showsFigure`) and never used on case pages, because case pages publish no figures. Both GEO screens carry an illustrative score, so they are excluded.
- **Today no case page shows a visual.** No case photos are supplied yet, so case pages look as they did before PR 3.
- **Solution cards:** the card link's own focus ring is kept where `:has()` is unsupported (also added to PR 2).
- **Loop posters:** they declare their true `srcset` widths (1280w / 640w), with correct `sizes` on the small catalogue cards. The WebM source carries the codecs string `av01.0.04M.08`.
- **LoopPlayer:** a stale play error no longer pauses a newer play, and a visitor's Play is no longer overridden.
- **Section reveal:** it no longer stacks with the site's own rise animation.

## 2. Gates (production build)

| Gate | Exit | Last line |
|---|---|---|
| Production build (CI steps above) | 0 | build, unstamped-nav, stamp, csp-meta, home-font-hints, mark all 0 |
| `assert-production-build` | 0 | 1385 prerendered pages without noindex |
| `assert-public-copy` | 0 | no internal markers in 1382 pages |
| `assert-cp1-build-output --expect=production --checks=nav,notes,routes` | 0 | 8 public-note markers, as inventoried |
| `assert-known-baseline --part=html` | 0 | 1385 pages, 8 marker rows, 0 raw 404 probes, 227 inventory rows |
| `prove-cp1-gates --fixtures` | 0 | negative proofs passed |
| `assert-kh-runtime-closure` | 0 | 0 failures |
| `csp-meta --check` | 0 | all 1387 pages carry a matching script policy |
| `build-hans-table --check` | 0 | up to date (530 characters) |
| `build-noto-subset --check` | 0 | covers all 4289 published CJK characters |
| `home-font-hints --check` | 0 | no site Roboto preload in /en, /zh-hant |
| `generate-kh-hans-pins --check` | 0 | no output |
| `check-hans` (`BASE_URL=http://localhost:3300`) | 0 | no Traditional characters outside marked elements |

## 3. Site checks (served with `next start -p 3300`, scripts run with `--base http://localhost:3300`)

| Check | Result |
|---|---|
| `site-sweep` | 1,233 pages, 0 problems (6 pages have no inbound link from another page's main; informational) |
| axe, all pages (`--all`), desktop | 1,385 pages, 0 violations |
| axe, all pages (`--all`), phone (`--mobile`) | 1,385 pages, 0 violations |
| Reflow at 320 px | 1,233 pages, 0 overflow |
| Keyboard, desktop | 45 pages, 0 findings |
| Keyboard, phone | 45 pages, 0 findings |

## 4. Vitals

`template-vitals`, phone profile (4x CPU, 1.6 Mbps, 150 ms RTT), 5 runs, median, all three locales (30 pages). CLS was 0 everywhere except zh-Hant SEO/AEO at 0.002. Budgets: LCP 2,500, CLS 0.1, TBT 300. All 30 pages are within budget. The highest five-run TBT was 162 ms (zh-Hant geo) and the highest LCP 1,760 ms (zh-Hant services), so nothing was re-measured.

**Nine runs on the pages this PR concerns.** The LCP element is as the script reports it.

| Page | LCP ms | LCP element | TBT ms | Transfer KB |
|---|---|---|---|---|
| `/en/cases/b2b-exporter` | 756 | p | 98 | 302 |
| `/zh-hant/cases/b2b-exporter` | 964 | p | 129 | 644 |
| `/zh-hans/cases/property` | 924 | p | 121 | 325 |
| `/en` | 1,060 | img.c2-poster | 135 | 399 |
| `/zh-hant/products/crm-ops` | 1,776 | img.vl-loop__poster | 227 | 926 |
| `/zh-hans/products/content-calendar` | 1,456 | img.vl-loop__poster | 116 | 399 |

All within budget. zh-Hant CRM Ops has the highest TBT of the six, at 227 ms.

**Before and after.** Before is the "now" column of the PR 2 notes. LCP and TBT in ms, five-run medians unless marked; transfer in KB.

| Page | LCP before | LCP now | TBT before | TBT now | Transfer before | Transfer now |
|---|---|---|---|---|---|---|
| `/en` (home) | 996 | 1,072 | 280 (97 at 9 runs) | 106 | 399 | 399 |
| `/en/services/seo-aeo` | 924 | 932 | 85 | 84 | 474 | 474 |
| `/zh-hant` (home) | 960 | 960 | 94 | 134 | 743 | 744 |
| `/zh-hant/products` | 1,200 | 1,256 | 117 | 123 | 787 | 787 |
| `/zh-hant/products/geo` | 1,620 | 1,424 (`img.vl-loop__poster`) | 156 | 162 | 897 | 897 |
| `/zh-hant/solutions` | 1,068 | 1,140 | 86 | 131 | 784 | 784 |
| `/zh-hant/solutions/content-production` | 1,196 | 1,192 | 80 | 86 | 1,442 | 1,442 |
| `/zh-hant/services` | 1,768 | 1,760 | 115 | 125 | 816 | 816 |
| `/zh-hant/services/seo-aeo` | 1,252 | 1,244 | 89 | 81 | 927 | 928 |
| `/zh-hant/cases/property` | 892 | 920 | 107 | 86 | 774 | 774 |
| `/zh-hant/knowledge-hub` | 1,036 | 1,048 | 85 | 93 | 1,053 | 1,053 |
| `/zh-hant/contact` | 864 | 864 | 89 | 97 | 774 | 774 |

- **Transfer is unchanged** (within 1 KB) on every page listed, as expected: no case page shows a visual yet.
- **LCP and TBT differences** are within run-to-run noise; the largest LCP change is zh-Hant geo, down 196 ms.
- **Case pages** report a paragraph as the LCP element, at 0.7 to 1.0 s.

## 5. Screenshots

Full page, reduced motion, `next start` on the production build. Kept in the session scratch folder, not in the repository; attach them to the PR. Each at 1440 and 390 (`-1440.png`, `-390.png`):

- `pr3-en-b2b-exporter`
- `pr3-hant-home`
- `pr3-hans-content-calendar`

Looked at: English b2b-exporter at 1440 and zh-Hans Content Calendar at 390. The b2b-exporter page shows the headline, the "Anonymised; no performance figures." note, then the Client, Challenge, What we did, Outcome and "Products / capabilities used" rows, which end with two bullets and then the call-to-action button. No image or screen appears anywhere in the case, as intended. The Content Calendar page at 390 is a single column with the product screen in the hero, followed by the text sections, the steps and the footer, with no horizontal overflow visible.

## Still for the owner

- **(a) No case photos yet.** Each photo must be non-identifying (no storefront, logo, product, venue or person) and client-permitted. Files go under `public/media/case-photos/`. Until then no case page shows a visual.
- **(b) Product screens on case pages.** The only product screens a case names are GEO's, and both show an illustrative score, so they are excluded under the no-figures rule. A figure-free GEO capture would let b2b-exporter show one. property names AI Ops, which has no approved screen.
- **(c) Placement.** A case visual goes at the end of the products section, not the top. Measured: a 131 KB screen at the top put the zh-Hant b2b-exporter LCP at 3.7 s, over the 2.5 s budget.
- **(d) AV1 codecs string.** `av01.0.04M.08` was checked against the files but not on a real iPhone.

**Track 1 follow-up (17 Dec 2026):** The case-photo and figure-free GEO capture decisions remain deferred in the [T1.4 intake record](../track-1/T1.4-visual-assets-review.md); no placeholder or unapproved visual was added.
