# Visual layer for the home, product, solution and case pages: design

Date: 9 Dec 2026. Status: draft for the owner's approval. The owner's answers to the reviewer's four questions are in (section "Rules this design keeps").

## Intent

The site feels too text-heavy and lacks visual impact. The owner pointed to PRIZM Singapore (prizmgroup.com.sg) as the feel to move towards.

**What makes PRIZM's page visual:**
- a full-screen video hero;
- named client work shown large;
- a logo wall and team photos;
- scroll-triggered reveals.

**What FIMMICK's pages are:** mostly text. The home page has seven sections after the hero (jobs, two ways in, business loops, the 12-product catalogue, solutions, review process, final call to action). Its only moving image is the abstract orb in the hero.

**Goal:** add a visual layer that lets visitors *see* the work and the software, not only read about it. It goes on the home page and on the three main page types: products (12), solutions (6) and cases (6), in three locales.

## Goals, non-goals, anti-goals

**Goals:**
- Every page in scope shows real software or real work within its first two screens, and no section is text alone.
- Motion on every page in scope:
  - short silent loops of the real product;
  - CSS-animated diagrams for processes;
  - scroll reveals.
- The visual parts are reusable components, built once and used across the four page types.

**Non-goals:**
- **No showreel hero.** FIMMICK has no campaign footage. The home hero keeps its current motion graphic (`hero-orb-v2`).
- **No copy rewrite.** Text is shortened only where a visual now carries the point, and every remaining claim must already be on the site.
- **No new page types and no navigation change.** Other templates (about, events, Knowledge Hub) are out of scope.

**Anti-goals.** The work fails, even if it looks good, if it:
- **Shows anything not real.**
  - The generated photographs in `public/media/photography` (`content/photography.ts`: "ILLUSTRATIVE generated image") must never be presented as client work, a case photo or a product screen.
  - Only real screenshots, real product video and real case photos may appear as evidence.
- **Undoes the speed work.** Any page in scope goes over the lab budgets of `scripts/perf/template-vitals.mjs` (LCP 2,500 ms, CLS 0.1, TBT 300 ms, phone profile), or the Lighthouse gate in CI fails.
- **Breaks accessibility.** Any axe violation, sideways scrolling at 320 px, an invisible focus, motion that cannot be paused, or motion for a visitor who asked for reduced motion.
- **Adds an animation library** (GSAP, AOS, Lottie, sliders). These were rejected for their script weight; see Approaches.

## Constraints

- **Stack:** Next.js 16 App Router, React 19, the v52 CSS (`app/styles/v52-*.css`, `products.css`), three locales (en, zh-hant, zh-hans). The work goes through the same gates as audit phases 1–9:
  - **Build and tests:** the production build, unit tests and Playwright e2e;
  - **Scripts:** `assert-public-copy`, `csp-meta --check` and the other build gates;
  - **Site checks:** the site sweep, `check-hans`, `axe-all-pages` (desktop and `--mobile`), `reflow.mjs` and `keyboard.mjs`.
- **CSP:** `media-src 'self' blob:` and `img-src 'self' data: blob: …`. All media is served from the site itself.
- **Videos available:** four 60-second product videos in `public/media/product-videos`, each with posters: content calendar, content studio, CRM and GEO. Their subtitles are burned in and are Traditional Chinese. One explainer per locale (en, zh-hant) in `public/media/explainer`. `ProductVideoPlayer` and `ExplainerPlayer` play them click-to-play with `preload="none"`.
- **Screenshots available:** 16 real product screenshots in `public/media/product-screens`. They cover ads, calendar, CRM, GEO, the platform and Studio.
- **Case photos:** not in the repo. The owner has them and must supply them (see Dependencies).
- **Tooling:** ffmpeg is not installed on this machine. The builder needs it, or an equivalent, to cut loops.

## Rules this design keeps (owner's decisions, 9 Dec 2026)

The builder check found four places where the first draft ran into rules already in the repo. The owner decided as follows:

1. **The product films stay untouched; loops are new files.**
   - **The films:** `content/product-videos.ts` says the four 60-second films are of-record copies, "never re-encode, trim or overwrite". That still holds, as does `tests/unit/product-videos.test.ts`, which checks their sha256.
   - **The loops:** new, separate files cut from them, each recorded with its source film, start time and length.
   - **Subtitles:** use subtitle-free segments where they exist. Elsewhere, the Traditional Chinese subtitle is accepted on every locale, as the full film already shows it. Do not crop.
2. **Screenshots keep their approved treatment.**
   - **The approval:** the 30 Nov allow-list in `lib/v52/demos/screens.ts`, shown by `components/v52/screens/ProductScreens.tsx` as brand Mode A cards. These have a white card, a 16 px radius and no shadow.
   - **What it forbids:**
     - any change to the still's pixels: no crop, mask, pan, zoom or spotlight;
     - frames or hotspots;
     - anything that looks clicked, sent or approved;
     - resized copies (each file stays a byte copy).
   - **Entry motion:** 400 ms opacity and a 12 px rise.
   - **Captions:** required caption lines stay.
   - **What this design changes:** the screens are shown larger and in more places, nothing else.
3. **Case photos must not identify the client.** All six cases are published "Anonymised; no performance figures."
   - **Which photos qualify:** a photo is used only when the owner confirms it shows no storefront, logo, product, venue or person that identifies the client.
   - **Cases without one:** they use product screens, permanently if need be.
   - **No figures on case pages:** case pages publish no figures, so nothing shows performance numbers there.
4. **No solution–case link is invented.** None exists today. A "related case" appears on a solution page, or a case thumbnail on a home solution card, only where the owner later gives the pairing. Until then those slots use product screens or are left out.

## Approaches considered

1. **Still images first.** Large framed screenshots and case photos, CSS fade-in on scroll, and video only on click.
   - **For:** no speed risk.
   - **Against:** adds pictures but little sense of motion, so it doesn't answer "lacks visual impact".
2. **Motion everywhere.** Autoplaying product clips in most sections, and an animation library (GSAP plus ScrollTrigger, as PRIZM uses) for scroll effects.
   - **For:** the closest to PRIZM.
   - **Against:** the library's script and many concurrent videos would likely push phones back over the 300 ms TBT budget the audit brought pages under. It also works against the reduced-motion and accessibility checks now in CI.
3. **A mix (chosen by the owner).** Short silent loops cut from the existing product videos play only while on screen. Real screenshots are shown larger (later limited to their approved card treatment), case photos are used large, and diagrams and reveals are CSS-only. The full 60-second videos stay click-to-play.
   - **For:** real motion and visual weight from material FIMMICK owns, with no new library.

**Chosen:** approach 3, with scope B, meaning the home page plus the product, solution and case pages (owner's choices).

## The design

### The parts

Each part is one component, server-rendered where it can be. Client code is used only where noted.

1. **`ProductLoop`: a short silent loop of real software.**
   - **Source:** a new 6–10 s file cut from one of the four product films.
     - The film itself is not changed (Rules, 1).
     - Prefer segments with no burned-in subtitle. Otherwise the Traditional Chinese subtitle stays. No cropping.
     - Registry: `content/product-loops.ts` records each loop's source film, start, length and sha256, and a unit test checks them.
   - **Encoding:** AV1 WebM plus H.264 MP4, at most 1280 px wide, no audio track. Budget about 300 KB per clip at 960 px; the builder can adjust it by measurement.
   - **Initial HTML:** a `<video muted playsinline loop preload="none">` with a poster frame (WebP, about 640 and 1280 widths).
   - **Behaviour:** a small client island plays it when at least half of it is in view and pauses it when it leaves. Only one loop plays at a time on a page.
   - **Accessibility:**
     - **Reduced motion:** never plays; the poster stays.
     - **Pause control:** a visible, keyboard-reachable pause/play button on every loop (WCAG 2.2.2: motion over 5 s must be pausable).
     - **Screen readers:** the video is `aria-hidden`, and the visible caption below says what it shows.
   - **Link to the full video:** where a full 60-second video exists, a "Watch the 1-minute demo" link opens the existing click-to-play player on that product page.
2. **`ScreenFrame`: a real screenshot, larger and in more places.**
   - **The treatment:** the existing approved card (`ProductScreens`, Mode A) used as a single, larger still, within the 30 Nov allow-list (Rules, 2).
   - **The rules it keeps:**
     - no frame, no hotspots, and no change to the pixels;
     - the file served as committed (a byte copy);
     - explicit width and height (no CLS), lazy below the fold;
     - the required caption lines.
3. **`CaseVisual`: a case photo, used large.**
   - **Hero version:** a full-bleed photo with the case's existing headline over a scrim that keeps contrast at or above AA.
   - **Card version:** for lists of cases, with a 4:3 crop.
   - **Source:** only the owner-supplied case photos, each mapped to one case slug and marked non-identifying by the owner (Rules, 3). The photo's caption or alt text says what it shows, as the owner describes it.
   - **No photo for a case:** the case uses a `ScreenFrame` of the product it used. Never a generated photograph.
4. **`ProcessDiagram`: a CSS-animated diagram.**
   - **What it is:** an inline SVG of steps and connectors, such as draft → review → decide → act. It draws itself in as it enters the viewport, using CSS (`animation-timeline: view()` where supported).
   - **Content first:** the diagram is fully visible without the animation, including in browsers without scroll timelines and for reduced motion. Step labels are real text and translated.
5. **`Reveal`: a scroll reveal for section content, CSS only.**
   - **Motion:** a 12 px rise (transform only), matching the approved screen-card entry's rise, using `animation-timeline: view()` (amended 9 Dec 2026 to follow the site's existing rule that text never fades (app/styles/v52-pages.css)).
   - **Fallback:** where scroll timelines are unsupported, or motion is reduced, content shows normally. Nothing is ever hidden waiting for an animation.
6. **`ProofStrip`: a row of real figures already on the site.**
   - **What it is:** a few counts taken from existing copy, each with a small icon or loop.
   - **Rule:** no new figure, and every number must trace to text already published. If no figure qualifies on a page, the strip is not used there.
   - **Case pages:** never used there, since they publish no figures.

### Where they go

Text sketches. The current section order stays; visuals are added to or replace the text-only blocks.

**Home (`app/[locale]/page.tsx`):**

    [ Hero: orb motion (unchanged) | headline | CTAs ]
    [ Three jobs: each job gets a ProductLoop or ScreenFrame beside its text  ]
    [ Two ways in: two cards, each with a ScreenFrame                         ]
    [ Business loops: ProcessDiagram per loop instead of the text list       ]
    [ Products: catalogue cards gain a poster thumbnail; four have a loop    ]
    [ Solutions: cards gain a ScreenFrame thumbnail (CaseVisual only once     ]
    [   the owner pairs that solution with a case; Rules, 4)                  ]
    [ Review process: ProcessDiagram (draft → review → decide → act)         ]
    [ Final CTA (unchanged)                                                   ]

**Product page (`products/[slug]`):**

    [ Hero: headline + ProductLoop (if the product has video) or ScreenFrame ]
    [ What it does: alternating text / ScreenFrame rows                       ]
    [ 1-minute demo: existing click-to-play player (the four with video)      ]
    [ Existing sections, each opening with a Reveal                           ]

- **Products with video (4):** loop in the hero, full demo further down.
- **The other 8:** the screens they have, in `ScreenFrame`. A product with no screenshot keeps a text hero and is listed for the owner.

**Solution page (`solutions/[slug]`):**

    [ Hero: headline + ProcessDiagram of the solution's flow                  ]
    [ Products involved: cards with ProductLoop / ScreenFrame thumbnails      ]
    [ Related case: CaseVisual card, only where the owner has given a pairing ]

**Case page (`cases/[slug]`):**

    [ Hero: CaseVisual (owner photo) with the case headline                   ]
    [ The work: ScreenFrame of the product used, ProcessDiagram of the steps  ]
    [ Results: as published today (no figures, no ProofStrip)                 ]

### Rollout

The work is one project in three PRs, so each can be checked and merged on its own:
1. **The parts:** the six components, their CSS and tests, and the loops cut and encoded. Used first on the home page.
2. **Products and solutions.**
3. **Cases:** needs the owner's photos.

### Checks

- **Existing checks:** every gate and test listed in Constraints, run on every PR.
- **Lab vitals:** `template-vitals.mjs` on the home page and one page of each type, in all three locales, at 9 runs (`--paths`). Every page within budget.
- **New e2e tests:**
  - a loop pauses when scrolled out of view;
  - only one loop plays at once;
  - with reduced motion, no loop plays and no reveal hides content;
  - every loop has a keyboard-reachable pause button;
  - diagrams and revealed content are visible with animations off.
- **`assert-public-copy`:** keeps holding, so no draft markers appear in new captions.
- **Photo provenance:** a unit test that every image used by `CaseVisual` comes from the owner-supplied case-photo registry, never from `content/photography.ts`, and that every entry is marked non-identifying.
- **Existing tests stay green unchanged:**
  - `product-videos.test.ts` (film sha256);
  - the screen tests (allow-list, byte copies).

## Dependencies on the owner

1. **Case photos:** one or more per case, at least 1,600 px wide.
   - **For each case:** which case it belongs to, and what it shows (for the caption and alt text).
   - **Confirmations:** that it does not identify the client, and that the client allows its use on the website.
   - **Until then:** case pages use `ScreenFrame` instead (rollout step 3 waits for the photos).
2. **Solution–case pairings, optional:** only if real ones exist. Without them, the related-case slots stay out.
3. **Screens for products without any:** which of the 8 products without video have real screens that can be captured. This could be from a demo account with no client data.

## Left to the builder

- **Clip choice:** which segment of each product video becomes the loop. Avoid subtitles; show the product doing something recognisable.
- **Visual details:** spacing, and diagram animation timings and easing, within the existing v52 tokens and colours.
- **Encoding settings and per-clip size:** as long as the lab budgets hold.
- **Which screenshot goes in which section:** where a page has several candidates.
