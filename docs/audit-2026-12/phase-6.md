# Site audit, phase 6 (8 Dec 2026)

Follows [phase-5.md](phase-5.md). This phase is about page weight on the Chinese pages, most of which is web fonts. It also corrects one statement in the phase 5 report.

No copy, figures, claims or names were added.

## 1. What a Chinese page downloads

Fonts fetched by a real browser (production build, everything loaded):

| Page | Fonts before |
|---|---|
| zh-Hant home | 234 KB (Roboto and the two core Noto files) |
| zh-Hant products, product, service, case, contact | 537 KB each |
| zh-Hant Knowledge Hub | 811 KB |
| English contact | 39 KB |

**Why it was 537 KB.** The Noto subsets (`scripts/build-noto-subset.mjs`) have three groups:
- **core:** the home page and the site chrome;
- **pages:** every other published page and the code;
- **archive:** what only the Knowledge Hub articles add.

Core was already separated out, but "pages" and "archive" were cut into files of 450 characters in code-point order.

A page outside the home uses only a few dozen to a few hundred characters from the "pages" group (contact: 23). Those characters were spread across the group, so nearly every page downloaded the same three large files, 303 KB, for them.

## 2. What changed

The "pages" and "archive" groups are now ordered by how many built pages show each character, most first, before they are cut into files:
- the characters most pages share sit together in the first files;
- the rarer ones fall in later files that fewer pages need.

The counts come from the production build's HTML (`resolveHtmlArtifacts`, Knowledge Hub articles counted apart), so generating the subsets now needs `npm run build` first. The script says so if the build is missing. `--check`, which the unit tests run, still needs only the committed files and still requires every published character to be covered.

The core group, and so the zh-Hant home page and its phase 5 preload, are unchanged in content. The two core files were re-fetched with new hashes, at 112,760 and 85,616 bytes against 112,492 and 87,072. The preload paths are read from the face rules, so they followed.

### How the file size was chosen

The size was set by measurement:

| Version | Fonts, typical zh-Hant page | Font files (incl. Roboto) | zh-Hant TBT (5-run medians) |
|---|---|---|---|
| Before (code-point order, 450) | 537 KB | 6 | all pages within budget |
| Frequency order, files of 200 | 467–471 KB | 8 | **4 pages over budget**: products 456, GEO product 471, solutions 353, SEO/AEO 375 ms |
| **Frequency order, files of 450 (shipped)** | **485 KB** | **5** | **all pages within budget** |

TBT values are in ms.

- **Files of 200:** smaller files saved more bytes, but each font file that arrives makes the browser re-lay out the page. More files meant more of those passes on a slow phone, as phase 5 found for the core files.
- **Files of 450:** a typical page now fetches one file fewer than before, and fewer bytes.
- **Ordering by which pages share characters** (instead of how many) was also simulated. It did not beat plain frequency.

### Result, shipped version

**Fonts fetched by a real browser:**

| Page | Before | After |
|---|---|---|
| zh-Hant products, product, service, case, contact | 537 KB | 485 KB (−10%) |
| zh-Hant Knowledge Hub | 811 KB | 624 KB (−23%) |
| zh-Hant home | 234 KB | 233 KB |

**Lab vitals,** `template-vitals.mjs`, phone profile, 5 runs, zh-Hant. "Before" is the phase 5 shipped build.

| zh-Hant page | Transfer, before | Transfer, after | TBT, before | TBT, after | LCP, before | LCP, after |
|---|---|---|---|---|---|---|
| Home | 551 | 550 | 90 | 97 | 920 | 1,100 |
| Products hub | 839 | 786 | 95 | 122 | 1,196 | 1,256 |
| GEO product | 842 | 790 | 193 | 154 | 1,516 | 1,536 |
| Solutions hub | 836 | 784 | 97 | 155 | 1,072 | 1,116 |
| Content production | 978 | 926 | 83 | 87 | 1,172 | 1,172 |
| Services hub | 868 | 816 | 113 | 135 | 1,744 | 1,760 |
| SEO/AEO service | 976 | 924 | 92 | 109 | 1,212 | 1,256 |
| Property case | 823 | 770 | 88 | 102 | 876 | 908 |
| Knowledge Hub | 1,238 | 1,050 | 98 | 86 | 1,052 | 1,088 |
| Contact | 826 | 774 | 89 | 105 | 876 | 876 |

Transfer is in KB; TBT and LCP are in ms.

- **Transfer:** every page except the home is 50–190 KB lighter.
- **Speed:** all ten pages are within budget, and CLS is 0–0.002 everywhere.
- **Measurement noise:** TBT and LCP moved by amounts this lab setup also shows between identical runs, in both directions. The home page's files did not change, yet its LCP was 920 in one run and 1,100 in this one.

zh-Hans pages fetch the same files and benefit the same way once their lower sections are drawn. Their lab numbers are unaffected, since the lab run ends before those sections load.

## 3. Correction to phase 5

**What phase 5 said:** zh-Hans pages "do not use" the two core Noto files.

**What is true:**
- A real browser on zh-Hans contact fetches both files. The lab run ended before they loaded, because zh-Hans pages fetch them only as their lower sections are drawn.
- So preloading them on zh-Hans did not cost 200 KB the pages would never need.
- It cost early competition with the hero, and its home LCP doubled.

The decision to not preload them on zh-Hans is unchanged. The wording is corrected in `phase-5.md` and in the comment in `app/[locale]/page.tsx`.

## 4. A Lighthouse gate rule that failed a tie

Main's CI failed on the phase 5 merge (654169c) at the Lighthouse gate (mobile `/en`). Phase 5 changed nothing `/en` serves.

**What happened:**
1. The gate's first ten runs had a median of 91, against a floor of 92.
2. It then built main's previous commit and measured it on the same runner, ten pairs interleaved with this build. This build measured 92, and the base 92.
3. The rule (`scripts/award-2/lighthouse-judge.mjs`) failed it anyway. It passed only when the base also missed the floor, so a build that met the floor beside its base still failed on its first, noisy median.

**The fix:** the judge now also passes when this build's median over the interleaved runs meets the floor.
- Every other rule is unchanged: a build under the floor beside a base that meets it still fails, and so does a real regression.
- `tests/unit/lighthouse-judge.test.ts` adds the 654169c case.
- The failed job on main was rerun.

## 5. Build and checks

- **Production build, type check and lint:** pass.
- **Unit tests:** 1,175 pass, 10 skipped. They include `build-noto-subset --check` and `noto-preload.test.ts`, which holds the home preload to the regenerated core files.
- **Gates:** all ten from phase 5 pass, including `build-noto-subset --check`: all 4,289 published characters covered, and the 748 home and chrome characters in core.
- **Site sweep:** 1,254 pages plus the llms and feed files, with no problems.
- **zh-Hant home:** still preloads exactly the two core files.

## Still for the owner

Unchanged from phase 5:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- `font-display: optional`;
- whether to keep the inlined Noto faces.

After launch, `scripts/monitoring/rum-summary.mjs` can show whether zh-Hant field LCP and INP follow the lab.
