# Visual layer, PR 1: verification notes (9 Dec 2026)

Follows [phase-9.md](phase-9.md). This is the whole-site check of PR 1 of the visual layer, on the production build of commit `fea9858` (branch `design/visual-layer`). It was built the way CI builds production: `SITE_ENV=production npx next build`, then the unstamped-nav check, stamp, `csp-meta`, `home-font-hints` and `mark-cp1-build --kind=production`.

**Result:** every gate and site check passed. One page went over a vitals budget in the five-run pass (zh-Hant solutions hub, TBT 320 ms) and was within budget over nine runs (117 ms). No code, test or gate was changed in this task.

## 1. What PR 1 adds

- **Four silent 8-second loops** cut from the delivered films. The films themselves are untouched.
- **A loop player:** plays when in view, a visitor's Play pauses the other loops.
- **Home page:** a loop for each of the three jobs and for four of the catalogue cards, plus the process diagrams.
- **A section rise:** 12 px, transform only (no fade).
- **`ScreenFeature`:** one approved product screen, shown large. Built for later PRs; nothing on these pages uses it yet.

## 2. Gates (production build)

| Gate | Exit | Last line |
|---|---|---|
| Production build (CI steps above) | 0 | build, stamp, csp-meta, home-font-hints, mark all 0 |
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

## 3. Site checks (served with `next start -p 3300`)

| Check | Result |
|---|---|
| `site-sweep` | 1,233 pages, 0 problems |
| axe, all pages, desktop | 1,385 pages, 0 violations |
| axe, all pages, phone (`--mobile`) | 1,385 pages, 0 violations |
| Reflow at 320 px | 1,233 pages, 0 overflow |
| Keyboard, desktop | 45 pages, 0 findings |
| Keyboard, phone | 45 pages, 0 findings |

## 4. Vitals

`template-vitals`, phone profile (4x CPU, 1.6 Mbps, 150 ms RTT), 5 runs, median, all three locales (30 pages). CPU load was 23–26 % before and after. CLS was 0 everywhere except zh-Hant SEO/AEO at 0.002. Budgets: LCP 2,500, CLS 0.1, TBT 300.

**Over budget once, then within:**

| Page | 5 runs TBT | 9 runs TBT | 9 runs LCP |
|---|---|---|---|
| `/zh-hant/solutions` | 320 | 117 | 1,080 |
| `/en/services/seo-aeo` (283 at 5 runs) | 283 | 123 | 928 |
| `/en/products` (240 at 5 runs) | 240 | 105 | 876 |
| `/en/solutions/content-production` (237 at 5 runs) | 237 | 92 | 876 |

Same pattern as phase 8: a five-run TBT median swings by 100 ms or more on this machine.

**Before and after.** Before is the last recorded numbers: zh-Hant from phase 6 (the phase 5 to 6 "after" build), `/en` and SEO/AEO from phase 8. No earlier figures were recorded for zh-Hans or the other English pages. LCP and TBT in ms, transfer in KB.

| Page | LCP before | LCP now | TBT before | TBT now | Transfer before | Transfer now |
|---|---|---|---|---|---|---|
| `/en` (home) | 1,016 | 1,128 | 118 | 104 | – | 398 |
| `/en/services/seo-aeo` (9 runs) | 964 | 928 | 111 | 123 | – | 474 |
| `/zh-hant` (home) | 1,100 | 1,156 | 97 | 159 | 550 | 743 |
| `/zh-hant/products` | 1,256 | 1,436 | 122 | 176 | 786 | 787 |
| `/zh-hant/products/geo` | 1,536 | 1,748 | 154 | 183 | 790 | 793 |
| `/zh-hant/solutions` (9 runs) | 1,116 | 1,080 | 155 | 117 | 784 | 784 |
| `/zh-hant/solutions/content-production` | 1,172 | 1,264 | 87 | 125 | 926 | 931 |
| `/zh-hant/services` | 1,760 | 1,764 | 135 | 130 | 816 | 816 |
| `/zh-hant/services/seo-aeo` | 1,256 | 1,252 | 109 | 97 | 924 | 927 |
| `/zh-hant/cases/property` | 908 | 1,016 | 102 | 169 | 770 | 773 |
| `/zh-hant/knowledge-hub` | 1,088 | 1,132 | 86 | 93 | 1,050 | 1,052 |
| `/zh-hant/contact` | 876 | 896 | 105 | 103 | 774 | 774 |

- **Home:** the LCP element is still the hero poster (`img.c2-poster`), unchanged by this PR, at about 1.1 s in all three locales. No loop takes priority. Transfer: zh-Hant 743 KB (550 KB in the phase 6 record), English 398 KB, zh-Hans 641 KB.
- **Other pages:** transfer is within 5 KB of before; the LCP and TBT differences on them are within the run-to-run noise seen in phase 8, not a change to those pages.
- **All 30 pages are within budget** (after the nine-run re-measure above).

Raw per-page results for all 30 pages are in `.superpowers/sdd/2026-12-09-visual-layer/task-10-pr1-report.md`.

## 5. Screenshots

Full page, reduced motion (final state), `next start` on the production build. Kept in the session scratch folder, not in the repository; attach them to the PR.

- `pr1-en-1440.png`, `pr1-en-390.png`
- `pr1-zh-hant-1440.png`, `pr1-zh-hant-390.png`
- `pr1-zh-hans-1440.png`, `pr1-zh-hans-390.png`

Looked at: `/en` at 1440 and `/zh-hant` at 390. The three job rows each show a loop under the text, the catalogue shows loops on four cards, and nothing overflows.

## Still for the owner

- **Play/Pause pill vs subtitle band.** On the small catalogue cards the Play/Pause pill overlaps the loop's subtitle band.
- **Burned-in subtitle.** Every loop shows the Traditional Chinese subtitle from the film, in all three locales, because the films have no subtitle-free product scenes. A subtitle-free capture would be needed to change that.
- **Section reveal is transform-only.** It rises 12 px with no fade, following the site's existing rule that text never fades. This amends the spec's "fade and rise".
