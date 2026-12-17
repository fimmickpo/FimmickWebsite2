# Visual layer, PR 2: verification notes (9 Dec 2026)

Follows [visual-layer-pr1.md](visual-layer-pr1.md). This is the whole-site check of PR 2 of the visual layer, on the production build of commit `4c1f3c0` (branch `design/visual-layer`). It was built the way CI builds production: `SITE_ENV=production npx next build`, then the unstamped-nav check, stamp, `csp-meta`, `home-font-hints` and `mark-cp1-build --kind=production`, all exit 0.

**Result:** every gate and site check passed. No page is over a vitals budget; two pages had a five-run TBT near the line (/en 280 ms, /en/products/geo 277 ms) and measured 97 and 100 ms over nine runs. No code, test or gate was changed in this task.

## 1. What PR 2 adds

- **Product page heroes:** a product with a loop shows the silent loop in the hero; a product with an approved screen shows that screen; the rest keep their illustration.
- **Solution pages:** the same 12 px, transform-only section rise as the home, and approved product screens on the product cards.
- **Card links:** on the solution product cards the product name is the link; the screen sits outside it.
- **Process diagrams:** the step-diagram styling for solution pages is in place (see "Still for the owner").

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
| `site-sweep` | 1,233 pages, 0 problems |
| axe, all pages, desktop | 1,385 pages, 0 violations |
| axe, all pages, phone (`--mobile`) | 1,385 pages, 0 violations |
| Reflow at 320 px | 1,233 pages, 0 overflow |
| Keyboard, desktop | 45 pages, 0 findings |
| Keyboard, phone | 45 pages, 0 findings |

## 4. Vitals

`template-vitals`, phone profile (4x CPU, 1.6 Mbps, 150 ms RTT), 5 runs, median, all three locales (30 pages). CPU load was 25 % before and 19 % after the pass. CLS was 0 everywhere except zh-Hant SEO/AEO at 0.002. Budgets: LCP 2,500, CLS 0.1, TBT 300. All 30 pages are within budget.

**Marginal at five runs, re-measured at nine:**

| Page | 5 runs TBT | 9 runs TBT | 9 runs LCP |
|---|---|---|---|
| `/en` | 280 | 97 | 1,016 |
| `/en/products/geo` | 277 | 100 | 952 |

**Pages this PR changes, nine runs.** The LCP element is as the script reports it. CPU load was 29 % before and after.

| Page | LCP ms | LCP element | TBT ms | Transfer KB |
|---|---|---|---|---|
| `/en/products/geo` | 952 | p | 100 | 424 |
| `/zh-hant/products/crm-ops` | 1,428 | img.vl-loop__poster | 181 | 926 |
| `/zh-hans/products/content-calendar` | 1,344 | img.vl-loop__poster | 87 | 398 |
| `/en/products/ad-copilot` | 916 | p | 246 | 423 |
| `/en/solutions/content-production` | 904 | p.lead | 110 | 988 |
| `/zh-hant/solutions/customer-engagement` | 1,188 | img.solution-landing-art | 87 | 1,075 |
| `/zh-hans/solutions/property` | 1,204 | img.solution-landing-art | 90 | 1,270 |

Ad Copilot's TBT of 246 ms is a nine-run median, under the 300 ms budget, and was not re-measured.

**Before and after.** Before is the "now" column of the PR 1 notes. LCP and TBT in ms, five-run medians unless marked; transfer in KB.

| Page | LCP before | LCP now | TBT before | TBT now | Transfer before | Transfer now |
|---|---|---|---|---|---|---|
| `/en` (home) | 1,128 | 996 | 104 | 280 (97 at 9 runs) | 398 | 399 |
| `/en/services/seo-aeo` | 928 | 924 | 123 | 85 | 474 | 474 |
| `/zh-hant` (home) | 1,156 | 960 | 159 | 94 | 743 | 743 |
| `/zh-hant/products` | 1,436 | 1,200 | 176 | 117 | 787 | 787 |
| `/zh-hant/products/geo` | 1,748 | 1,620 (`img.vl-loop__poster`) | 183 | 156 | 793 | 897 |
| `/zh-hant/solutions` | 1,080 | 1,068 | 117 | 86 | 784 | 784 |
| `/zh-hant/solutions/content-production` | 1,264 | 1,196 (`img.solution-landing-art`) | 125 | 80 | 931 | 1,442 |
| `/zh-hant/services` | 1,764 | 1,768 | 130 | 115 | 816 | 816 |
| `/zh-hant/services/seo-aeo` | 1,252 | 1,252 | 97 | 89 | 927 | 927 |
| `/zh-hant/cases/property` | 1,016 | 892 | 169 | 107 | 773 | 774 |
| `/zh-hant/knowledge-hub` | 1,132 | 1,036 | 93 | 85 | 1,052 | 1,053 |
| `/zh-hant/contact` | 896 | 864 | 103 | 89 | 774 | 774 |

- **Pages this PR does not touch** are within run-to-run noise of PR 1 (transfer within 2 KB).
- **Product pages with a loop** (zh-Hant geo, zh-Hant CRM Ops, zh-Hans Content Calendar, zh-Hans geo) have the loop poster as the LCP element, at 1.3 to 1.6 s. Transfer on zh-Hant geo rose by 104 KB. English geo and Ad Copilot report a paragraph as the LCP element at about 0.9 s.
- **Solution pages** carry the product screen: zh-Hant content-production transfer rose from 931 to 1,442 KB. LCP stays near 1.2 s, with `img.solution-landing-art` as the element.

Raw per-page results for all 30 pages are in `.superpowers/sdd/2026-12-09-visual-layer/task-10-pr2-report.md`.

## 5. Screenshots

Full page, reduced motion, `next start` on the production build. Kept in the session scratch folder, not in the repository; attach them to the PR. Each at 1440 and 390 (`-1440.png`, `-390.png`):

- `pr2-en-geo`
- `pr2-hant-crm-ops`
- `pr2-hans-content-calendar`
- `pr2-en-ad-copilot`
- `pr2-en-content-production`
- `pr2-hant-customer-engagement`
- `pr2-hans-property`

Looked at: zh-Hant CRM Ops at 1440 (the loop sits in the hero, the approved screens appear in the screens section) and English content-production at 390 (the product card shows its screen above the product name). In the full-page 390 capture the card's screen is blank because it is lazy-loaded and the capture does not scroll; a scrolled viewport capture shows it loaded.

## Still for the owner

- **The four 1-minute films are not published on any page.** An earlier publish removed the demo slot on purpose, and a test pins it. So the loop caption "a short clip from the 1-minute demo" refers to a film visitors cannot open: publish the films lower on each product page, or reword the caption.
- **Ad Copilot's hero screen** is the same still as the first one in its own screens section further down.
- **No solution page currently has a steps list in its copy**, so the step-diagram styling is ready but not visible.
- **7 products have neither a loop nor an approved screen** and keep their illustration: ai-website, social-listening, ai-ops, aip, ai-gtm-os, ai-sme-solution, ai-creator-studio. Owner screen captures would let them join.
- **The hero loop poster is drawn 1 px larger than its box** so Chrome keeps it as the largest paint; no visible change.

**Track 1 follow-up (17 Dec 2026):** T1.3a replaced the unpublished "1-minute demo" reference with an explicit short-clip caption and subtitle disclosure. T1.4 uses the approved `WA-ADS-02` Conversational analysis still for the Ad Copilot hero so it no longer repeats the first still in its screens section. Remaining product captures are recorded in the [T1.4 intake record](../track-1/T1.4-visual-assets-review.md).
