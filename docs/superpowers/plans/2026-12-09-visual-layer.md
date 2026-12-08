# Visual Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the home, product, solution and case pages real visual weight:
- silent product loops;
- larger real screenshots;
- case photos;
- self-drawing process diagrams;
- scroll reveals.

All of it uses only material FIMMICK owns.

**Architecture:**
- **Visuals enter through the existing slot mechanism.** A `{ slot: "…" }` node in a content tree is filled by `ContentTree` (`components/v52/pages/ContentTree.tsx`). New pure functions insert slot nodes and CSS classes into the trees, so `content/v52/pages/*.json` is not edited.
- **Loops:** one small client island plays them while they are on screen.
- **Diagrams and reveals:** pure CSS (scroll-driven animations) in one new stylesheet.

**Tech Stack:**
- Next.js 16 App Router, React 19, TypeScript;
- CSS (`animation-timeline: view()`);
- vitest and Playwright;
- ffmpeg, on the builder's machine only, to cut loops. The outputs are committed.

**Spec:** `docs/superpowers/specs/2026-12-09-visual-layer-design.md`. Read its "Rules this design keeps" section first.

## Global Constraints

- **Lab budgets:** every page in scope stays within the `scripts/perf/template-vitals.mjs` budgets (phone profile): LCP 2,500 ms, CLS 0.1, TBT 300 ms. The Lighthouse gate in CI passes.
- **No animation or slider library** (GSAP, AOS, Lottie, slick, owl or similar). No new runtime dependency at all.
- **The four 60-second films stay untouched.** They are in `public/media/product-videos/*-60s.mp4`, and `tests/unit/product-videos.test.ts` keeps passing unchanged.
- **Loops:**
  - **Files:** new files, 6–10 s long, at most 1280 px wide, AV1 WebM plus H.264 MP4, no audio track. Budget about 300 KB per clip at 960 px.
  - **Subtitles:** prefer subtitle-free segments, and otherwise leave the Traditional Chinese subtitle. No cropping.
  - **Loading:** `muted playsinline loop preload="none"`, poster first.
  - **Playback:** a loop plays only while at least half in view, and only one loop plays per page.
  - **Controls:** a visible, keyboard-reachable pause/play button.
  - **Reduced motion:** never plays.
- **Screenshots:** only the allow-listed stills in `lib/v52/demos/screens.ts`, served as committed byte copies at their own aspect ratio.
  - **Not allowed:** a frame, hotspot, crop, mask, pan, zoom or spotlight, or a resized copy.
  - **Motion:** the card enters with 400 ms opacity and a 12 px rise.
  - **Captions:** the existing caption text is kept, including the form lines L148–L149 and L859.
- **Case photos:** they come only from `content/case-photos.ts`. Every entry is owner-supplied, marked non-identifying and client-permitted. Never use an image from `content/photography.ts`, which holds generated illustrations, as a case photo.
- **No new claims:**
  - **Copy:** no copy is rewritten. New UI strings are limited to the ones this plan fixes word for word.
  - **Solution and case links:** none is invented. Related-case slots stay out.
  - **Figures:** nothing on case pages shows figures.
- **Motion without loss:** diagrams and reveals are fully visible when scroll timelines are unsupported and under `prefers-reduced-motion: reduce`. Nothing is hidden waiting for an animation.
- **Gates:** every existing gate stays green:
  - `assert-public-copy`, `csp-meta --check`, `assert-known-baseline`, `check-hans`;
  - the site sweep;
  - `axe-all-pages` (desktop and `--mobile`), `reflow.mjs` and `keyboard.mjs`;
  - all e2e specs.

## Review Focus

1. **Slow or metered connection:** a loop below the fold downloads nothing but its poster until it scrolls into view. Pinned by Task 3, Step 5.
2. **iOS Safari or a browser that refuses autoplay:** `video.play()` rejects. The loop must stay on its poster with the button showing "Play", and must not throw. Pinned by Task 3, Step 6.
3. **A visitor who pauses a loop, scrolls away and comes back:** it must stay paused. Pinned by Task 3, Step 7.
4. **The tab is hidden while a loop plays:** it pauses, and resumes on return only if it is still in view and was not paused by the visitor. Pinned by Task 3, Step 8.
5. **zh-Hans pages:** some render the zh-Hant tree as a fallback (solutions), so captions and button labels must be Simplified there. Pinned by Task 3, Step 4 for labels, and Task 8, Step 1 for the fallback tree.

---

## File structure

| File | Responsibility |
|---|---|
| `scripts/media/cut-product-loops.mjs` (new) | Cuts and encodes loops from the films with ffmpeg; writes files and prints sha256. Builder-run only. |
| `public/media/product-loops/*` (new) | The committed loop files and their posters. |
| `content/product-loops.ts` (new) | Loop registry: source film, start, length, files, sha256, size. |
| `components/v52/media/ProductLoop.tsx` (new) | Server part: markup, poster, caption, pause button. |
| `components/v52/media/LoopPlayer.tsx` (new) | Client island: in-view play and pause, one at a time, reduced motion, visibility. |
| `components/v52/screens/ScreenFeature.tsx` (new) | One allow-listed screen, shown large, in the approved Mode A card. |
| `content/case-photos.ts` (new) | Case photo registry (starts empty). |
| `lib/v52/case-products.ts` (new) | Case → products named in its "Products / capabilities used" section. |
| `components/v52/media/CaseVisual.tsx` (new) | Case hero: photo, or the screen of a product the case names, or nothing. |
| `lib/v52/visual-layer.ts` (new) | Pure tree transforms and lookups: `withHomeVisuals`, `withProductHeroVisual`, `screenForProduct`, `solutionScreen`. |
| `app/styles/visual-layer.css` (new) | Reveal, process diagram, loop and feature-screen styles. |
| `components/v52/V52PageBody.tsx`, `components/v52/pages/ProductDetail.tsx`, `components/v52/pages/SolutionLanding.tsx`, `components/v52/pages/CaseDetail.tsx` (modify) | Wire the slots and classes in. |
| `tests/unit/product-loops.test.ts`, `tests/unit/case-visuals.test.ts`, `tests/unit/visual-layer.test.ts`, `tests/e2e/visual-layer.spec.ts` (new) | Tests. |
| `tests/unit/r9-golden.json` (regenerate) | The golden fingerprint of rendered pages, which changes by design. |

**Rollout:** Tasks 1–6 are PR 1 (the parts and the home page), Tasks 7–8 PR 2 (products, solutions), Task 9 PR 3 (cases). Task 10 runs before each PR is opened.

---

### Task 1: Cut the loops and register them

**Files:**
- Create: `scripts/media/cut-product-loops.mjs`, `content/product-loops.ts`, `public/media/product-loops/`
- Test: `tests/unit/product-loops.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // content/product-loops.ts
  import type { ProductVideoKey } from "@/content/product-videos";
  export type ProductLoop = {
    id: ProductVideoKey;            // "geo" | "content-studio" | "content-calendar" | "crm-ops"
    film: string;                   // PRODUCT_VIDEOS[id].src, the source
    start: number;                  // seconds into the film
    duration: number;               // 6..10
    webm: string; mp4: string;      // /media/product-loops/<id>-loop.webm|.mp4
    poster: string; posterSmall: string; // /media/product-loops/<id>-loop-poster.webp, -640.webp
    width: number; height: number;  // encoded size, width <= 1280
    bytes: { webm: number; mp4: number };
    sha256: { webm: string; mp4: string };
    subtitled: boolean;             // true when the segment shows the burned-in zh-Hant subtitle
  };
  export const PRODUCT_LOOPS: Partial<Record<ProductVideoKey, ProductLoop>>;
  export const hasLoop: (key: string) => key is ProductVideoKey;
  ```
  Export `ProductVideoKey` from `content/product-videos.ts` if it is not already exported. This adds a type export only; the film data is unchanged.

- [ ] **Step 1: Write the failing test** `tests/unit/product-loops.test.ts`:
  - `"registers a loop for each of the four films"`: `Object.keys(PRODUCT_LOOPS).sort()` equals `["content-calendar","content-studio","crm-ops","geo"]`.
  - `"each loop is a 6–10 s cut, at most 1280 px wide"`: for each loop, `duration` is in [6, 10], `start + duration <= PRODUCT_VIDEOS[id].durationSeconds`, `width <= 1280`, and `film === PRODUCT_VIDEOS[id].src`.
  - `"files exist, match their sha256 and stay near budget"`: for each loop, each of `webm`, `mp4`, `poster` and `posterSmall` exists under `public/`. The sha256 of `webm` and `mp4` equals the registry's, and the byte size of each video is at most 450_000.
  - `"the films themselves are not touched"`: every `src` in `PRODUCT_VIDEOS` is outside `/media/product-loops/`. No loop path equals a film path.
- [ ] **Step 2: Run it.** Run: `npx vitest run tests/unit/product-loops.test.ts`. Expected: FAIL, cannot resolve `@/content/product-loops`.
- [ ] **Step 3: Write `scripts/media/cut-product-loops.mjs`.**
  - **Usage:** `node scripts/media/cut-product-loops.mjs <id> <startSeconds> <durationSeconds>`.
  - **Encoding:** it requires `ffmpeg` on PATH (Windows: `winget install Gyan.FFmpeg`) and writes into `public/media/product-loops/`:
    - `<id>-loop.webm`: `-ss <start> -t <dur> -i <film> -an -vf scale=960:-2 -c:v libsvtav1 -crf 40 -g 120`;
    - `<id>-loop.mp4`: `-an -vf scale=960:-2 -c:v libx264 -crf 28 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart`;
    - `<id>-loop-poster.webp` and `-640.webp`: the first frame at 1280 and 640 wide.
  - **Output:** it prints a ready-to-paste registry entry: sizes, sha256 and the subtitled flag left for the builder to set.
  - **Choosing segments:** use the film's `scenes` start times. Prefer a segment where the subtitle is absent or brief, and set `subtitled` truthfully.
- [ ] **Step 4: Cut the four loops and fill `content/product-loops.ts`.** Add a header comment that cites the spec's Rules 1 and states that the films are of-record and untouched.
- [ ] **Step 5: Run the tests.** Run: `npx vitest run tests/unit/product-loops.test.ts tests/unit/product-videos.test.ts`. Expected: both PASS.
- [ ] **Step 6: Commit.** `git add scripts/media content/product-loops.ts content/product-videos.ts public/media/product-loops tests/unit/product-loops.test.ts && git commit -m "Cut four silent product loops from the delivered films"`

### Task 2: Styles for reveals, process diagrams, loops and feature screens

**Files:**
- Create: `app/styles/visual-layer.css`
- Modify: `app/[locale]/page.tsx`, `app/[locale]/products/[slug]/page.tsx`, `app/[locale]/solutions/[slug]/page.tsx`, `app/[locale]/cases/[slug]/page.tsx` (one `import "@/app/styles/visual-layer.css";` each, after the existing style imports)
- Test: `tests/unit/visual-layer.test.ts` (CSS assertions)

**Interfaces:**
- Produces these class names, used by Tasks 3–9:
  - `vl-reveal`: section-level reveal;
  - `vl-diagram`: added to an existing `<ol>` of steps;
  - `vl-loop`, `vl-loop__video`, `vl-loop__poster`, `vl-loop__btn`, `vl-loop__caption`;
  - `vl-feature`: a large ScreenFeature card;
  - `vl-hero-visual`: wrapper in a hero.

- [ ] **Step 1: Write the failing test** `"visual-layer.css keeps motion optional"`. Read the file as text and assert:
  - every `animation-timeline` declaration sits inside `@supports (animation-timeline: view())` **and** `@media (prefers-reduced-motion: no-preference)`;
  - the reveal keyframes go from `transform: translateY(12px)` to `transform: none` and contain no `opacity` (amended 9 Dec 2026 to follow the site's existing rule that text never fades (app/styles/v52-pages.css));
  - no rule outside those blocks sets `opacity: 0` or `visibility: hidden`;
  - the file names none of `gsap`, `aos` or `lottie`.
- [ ] **Step 2: Run it.** Run: `npx vitest run tests/unit/visual-layer.test.ts`. Expected: FAIL, file not found.
- [ ] **Step 3: Write `app/styles/visual-layer.css`.**
  - **`.vl-reveal`:** a keyframe of 12 px rise (transform only, no fade) with `animation-timeline: view(); animation-range: entry 0% entry 60%`. This approximates the 400 ms card entry's rise (amended 9 Dec 2026 to follow the site's existing rule that text never fades (app/styles/v52-pages.css)).
  - **`.vl-diagram`:** numbered step chips joined by a 2 px connector, drawn with `::before`/`::after` on each `li`, using v52 tokens (`var(--c-magenta-700)` and similar). The connector grows with `scaleX`/`scaleY` from 0 to 1 on the same view timeline, horizontal at 900 px and up, vertical below.
  - **Without motion:** the connector is drawn full and the text is always visible.
  - **`.vl-loop`:**
    - **Box:** a relative box with its aspect ratio set from inline style.
    - **Video and poster:** `object-fit: contain` for both. No crop: the loop shows the whole frame.
    - **Button:** at the bottom right, at least 44×44 px, with a visible `:focus-visible` ring matching the site's.
  - **`.vl-feature`:** reuses the Mode A card look (white, 16 px radius, 1 px `#E6E6E4`, no shadow, no overflow clipping), at full container width up to 960 px.
  - **Wiring:** import the file in the four page files.
- [ ] **Step 4: Run it.** Run: `npx vitest run tests/unit/visual-layer.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add the visual layer stylesheet: CSS-only reveals and process diagrams"`

### Task 3: `ProductLoop` and its player island

**Files:**
- Create: `components/v52/media/ProductLoop.tsx`, `components/v52/media/LoopPlayer.tsx`
- Test: `tests/unit/visual-layer.test.ts` (render), `tests/e2e/visual-layer.spec.ts`

**Interfaces:**
- Consumes: `PRODUCT_LOOPS`, `hasLoop` (Task 1); the class names from Task 2; `PRODUCT_VIDEOS[id].product` for the name.
- Produces: `ProductLoop({ id, locale, priority = false }: { id: ProductVideoKey; locale: Locale; priority?: boolean }): JSX.Element | null`. It returns null when `!hasLoop(id)`.
- **Markup:**
  ```html
  <figure class="vl-loop" data-loop="<id>">
    <video muted playsinline loop preload="none" aria-hidden="true">  <!-- no poster attribute: the <img> below is the poster (amended 9 Dec 2026, so it is fetched once) -->
      <source type="video/webm" …>
      <source type="video/mp4" …>
    </video>
    <button class="vl-loop__btn" aria-label="Play the {product} clip" …>Play</button>  <!-- no aria-pressed: text and label carry the state (amended 9 Dec 2026) -->
    <figcaption class="vl-loop__caption">…</figcaption>
  </figure>
  ```
- **Poster:** `<img>` with `fetchpriority="high"` when `priority`, else `loading="lazy"`.
- **Strings, exact:**

  | String | en | zh-hant | zh-hans |
  |---|---|---|---|
  | Button, paused | "Play" | "播放" | `toHans` of zh-hant |
  | Button, playing | "Pause" | "暫停" | `toHans` of zh-hant |
  | Button `aria-label` | "Play the {product} clip" / "Pause the {product} clip" | "播放 {product} 片段" / "暫停 {product} 片段" | `toHans` of zh-hant |
  | Caption | "{product}: a short clip from the 1-minute demo." | "{product}：1 分鐘示範的片段。" | `toHans` of zh-hant |

  When `subtitled`, the caption adds " Subtitles in Traditional Chinese." in English only. The zh locales need no note.
- **`LoopPlayer` (client island, `"use client"`):** one instance per page, rendered by each page that has loops. It returns null.
  - **Setup:** in `useEffect`, it finds `[data-loop]` figures.
  - **Reduced motion:** if `matchMedia("(prefers-reduced-motion: reduce)")` matches, it never calls `play()`. The button still lets the visitor start a loop.
  - **In view:** an `IntersectionObserver` at threshold 0.5 plays the most-visible loop that the visitor has not paused, and pauses all others.
  - **Visitor pause:** sets `data-user-paused`, which in-view logic never overrides. Pressing Play clears it.
  - **Hidden tab:** `visibilitychange` pauses all loops when hidden. On visible, it re-runs the in-view choice.
  - **Failed play:** `play()` rejections are caught, the state stays paused, and the button shows "Play".
  - **Button state:** it keeps the label and text in sync with the real `paused` state, through the `play`, `playing` and `pause` events. The poster `<img>` is hidden on `playing` only (no blank frame). A play that is refused or fails leaves the video paused, so the button reads Play. (Amended 9 Dec 2026: no `aria-pressed`.)

- [ ] **Step 1: Write the failing unit test** `"ProductLoop renders poster-first, silent, labelled markup"`. Render with `renderToStaticMarkup` for `geo` in each locale and assert:
  - the video has `muted`, `playsinline`, `loop`, `preload="none"` and `aria-hidden="true"`;
  - it has two sources, webm before mp4;
  - the button text is "Play" (en), "播放" (zh-hant) and "播放" via toHans (zh-hans);
  - the caption has the exact strings above;
  - `ProductLoop({ id: "ai-ops" as never, … })` renders `""`.
- [ ] **Step 2: Run it.** Run: `npx vitest run tests/unit/visual-layer.test.ts -t ProductLoop`. Expected: FAIL.
- [ ] **Step 3: Implement `ProductLoop` and `LoopPlayer`** to the interfaces above.
- [ ] **Step 4: Run the unit test.** Expected: PASS, including the zh-hans label from `toHans` (Review Focus 5).
- [ ] **Step 5: e2e `"a loop below the fold loads only its poster until scrolled to"`.**
  - **Setup:** on `/en`, collect requests matching `/media/product-loops/.*\.(webm|mp4)`.
  - **Before scrolling:** none are made.
  - **After scrolling** the first `[data-loop]` into view and waiting until `video.paused === false`: at least one is made. (Review Focus 1)
- [ ] **Step 6: e2e `"a refused play leaves the poster and a Play button"`.**
  - **Setup:** `page.addInitScript` overrides `HTMLMediaElement.prototype.play` to return `Promise.reject(new DOMException("NotAllowedError"))`.
  - **Action:** scroll to a loop.
  - **Expect:** the button reads "Play" with the Play label, `play()` was called at least once (the player is wired), and no `pageerror` event. (Review Focus 2; amended 9 Dec 2026)
- [ ] **Step 7: e2e `"a paused loop stays paused after scrolling away and back"`.** Press its button (Pause), scroll it out of and back into view, and expect `video.paused === true`. (Review Focus 3)
- [ ] **Step 8: e2e `"hiding the tab pauses the playing loop"`.**
  - **Setup:** in view and playing.
  - **Hide:** dispatch `visibilitychange` with `document.hidden` stubbed true. Expect paused.
  - **Show:** stub false and dispatch again. Expect playing. (Review Focus 4)
- [ ] **Step 9: e2e, one loop at a time and reduced motion.**
  - `"only one loop plays at once"`: on `/en` at 1440×2400 so that two loops are in view, at most one `video` has `paused === false`.
  - `"with reduced motion no loop plays"`: `emulateMedia({ reducedMotion: "reduce" })`, scroll through `/en`, and every loop video stays `paused`.
  - `"the pause button is reachable by keyboard"`: Tab until the focused element is `.vl-loop__btn`, within 120 presses.
- [ ] **Step 10: Run the e2e tests against a production build.** Run: `npm run build` then `npx playwright test tests/e2e/visual-layer.spec.ts --project=chromium`. Expected: all PASS. These need Task 6's home wiring, so run them after Task 6 if executing in order.
- [ ] **Step 11: Commit.** `git commit -m "Add the in-view product loop and its player"`

### Task 4: `ScreenFeature`, one approved screen shown large

**Files:**
- Create: `components/v52/screens/ScreenFeature.tsx`
- Modify: `lib/v52/demos/screens.ts` (add a lookup only)
- Test: `tests/unit/visual-layer.test.ts`, `tests/unit/product-screens.test.ts` (must pass unchanged)

**Interfaces:**
- Produces:
  - `screenById(id: string): ProductScreen | undefined`, in `lib/v52/demos/screens.ts`, searching every group of `PRODUCT_SCREENS`;
  - `firstScreen(productKey: string): ProductScreen | undefined`, the first screen of the first group for that key;
  - `ScreenFeature({ screen, locale, priority = false }: { screen: ProductScreen; locale: Locale; priority?: boolean })`.
- **Rendering:**
  - a `<figure class="vl-feature" data-screen-card>` with `<img src={screen.src} width height alt>`;
  - `<figcaption>` with the existing `title` and `caption`, translated the way `ProductScreens` does: zh-hans via `toHans`;
  - `loading="lazy"` unless `priority`, in which case `fetchpriority="high"`;
  - a `<ScreenReveal />` alongside, as `ProductScreens` has.
- [ ] **Step 1: Write the failing tests.**
  - `"ScreenFeature shows the still whole, as committed"`: for `screenById("WA-CRM-03")`, the rendered `img` `src` equals the registry `src`, with no `srcset` and no `style`. The figcaption contains the L859 text "Approving a suggestion does not mean it has been carried out on an external channel." (en).
  - `"firstScreen covers exactly the four products with approved screens"`: `["geo","content-studio","crm-ops","ad-copilot"].every(k => firstScreen(k))` and `!firstScreen("ai-ops")`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** `screenById`, `firstScreen` and `ScreenFeature`.
- [ ] **Step 4: Run them.** Run: `npx vitest run tests/unit/visual-layer.test.ts tests/unit/product-screens.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add ScreenFeature: one approved product screen, shown large"`

### Task 5: Tree transforms and lookups

**Files:**
- Create: `lib/v52/visual-layer.ts`
- Test: `tests/unit/visual-layer.test.ts`

**Interfaces:**
- Consumes: `TreeNode` and `isSlot` from `lib/v52/pages/tree.ts`; `hasLoop` (Task 1); `firstScreen` (Task 4).
- Produces, all pure. None mutates its input.
  - `withHomeVisuals(tree: TreeNode[]): TreeNode[]`:
    - **Jobs:** in `section.jobs`, appends `{ slot: "job-visual-1" | "-2" | "-3" }` as the last child of the 1st, 2nd and 3rd `li.job`.
    - **Reveal:** adds `vl-reveal` to the `cls` of every top-level `section` except `hero` and `final`.
    - **Diagrams:** adds `vl-diagram` to every `ol.loop-steps` (3 per locale), and to `ol.hitl-flow` in the untitled review-process section (between `section.solutions` and `section.final`).
    - **Catalogue:** in `section.catalog`, for each `article.pcard` whose `h3 > a.card-title` links to `/<locale>/products/<key>` with `hasLoop(key)`, inserts `{ slot: "catalog-loop-<key>" }` right after that `h3`. The card's 96 px emblem (`img.infographic`) stays.
  - `withProductHeroVisual(tree: TreeNode[], slug: string): TreeNode[]`:
    - **Hero image:** in the first `section`, replaces its `img.infographic` with `{ slot: "product-hero-visual" }` when `hasLoop(slug) || firstScreen(slug)`. Otherwise the tree is unchanged.
    - **Reveal:** adds `vl-reveal` to every other top-level `section` except `final`.
  - `HOME_JOB_LOOPS = ["geo", "content-studio", "crm-ops"] as const`: job 01 is the AI-age brand (GEO), 02 on-brand creative production (Content Studio), 03 enquiry follow-up (AI CRM).
  - `solutionScreen(productHrefs: string[]): ProductScreen | undefined`: the `firstScreen` of the first `/products/<key>` among the hrefs the solution page already lists.
- [ ] **Step 1: Write the failing tests**, each over all three locales of `home.json` and of `products.json` for `geo` and `ai-ops`:
  - `"withHomeVisuals adds one visual slot to each of the three jobs"`.
  - `"withHomeVisuals marks loop steps and the review steps as diagrams"`.
  - `"withHomeVisuals adds a loop slot only to the four catalogue cards with one"`. Counts `catalog-loop-*` slots equal 4, and the `img.infographic` count is unchanged.
  - `"withHomeVisuals leaves every text node unchanged"`. The concatenated strings of input and output trees are equal.
  - `"withProductHeroVisual adds a hero slot for geo and leaves ai-ops unchanged"`.
  - `"solutionScreen picks only a product the solution lists"`. `solutionScreen(["/products/ai-ops","/products/crm-ops"])?.id === "WA-CRM-01"`, and `solutionScreen(["/products/ai-ops"]) === undefined`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** them in `lib/v52/visual-layer.ts`.
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add the visual layer tree transforms"`

### Task 6: Home page

**Files:**
- Modify: `components/v52/V52PageBody.tsx`, in the `home` branch at the line `if (home) return …`
- Modify: `tests/unit/r9-golden.json` (regenerate)
- Test: `tests/e2e/visual-layer.spec.ts`, plus the existing suites

**Interfaces:**
- Consumes: `withHomeVisuals`, `HOME_JOB_LOOPS` (Task 5); `ProductLoop` and `LoopPlayer` (Task 3).

- [ ] **Step 1: Write the failing e2e test** `"the home page shows three job loops, four catalogue loops and the diagrams"`. On `/en`, `/zh-hant` and `/zh-hans`, expect:
  - `section.jobs [data-loop]` count 3, `section.catalog [data-loop]` count 4;
  - `ol.vl-diagram` count 4 (three `loop-steps`, one `hitl-flow`);
  - all visible with reduced motion.
- [ ] **Step 2: Wire it.** Pass `withHomeVisuals(home)` to `ContentTree`. Add slots:
  - `job-visual-N`: `<ProductLoop id={HOME_JOB_LOOPS[N-1]} locale={locale} />`;
  - `catalog-loop-<key>`: `<ProductLoop id={key} locale={locale} />`;
  - render `<LoopPlayer />` once in the home branch.

  The hero is unchanged, and no loop takes `priority`, because the hero poster is the LCP.
- [ ] **Step 3: Regenerate the golden file.** Use the update mode documented in `tests/unit/r9-golden.test.ts` (read its header). Check in the diff that only home entries changed.
- [ ] **Step 4: Build and run.** `$env:SITE_ENV='production'; npm run build`, then `npx vitest run` and `npx playwright test --project=chromium`. Expected: all PASS, including `axe.spec.ts`, `reflow-focus.spec.ts` and Task 3's e2e tests.
- [ ] **Step 5: Measure.** `node scripts/perf/template-vitals.mjs --base http://localhost:3100 --runs 9 --paths /en,/zh-hant,/zh-hans`. Expected: "all pages within budget". If TBT fails, check whether a loop starts before LCP.
- [ ] **Step 6: Commit.** `git commit -m "Home: product loops for the three jobs and four catalogue cards, diagrams and reveals"`

### Task 7: Product pages

**Files:**
- Modify: `components/v52/pages/ProductDetail.tsx`
- Test: `tests/e2e/visual-layer.spec.ts`

**Interfaces:**
- Consumes: `withProductHeroVisual` (Task 5), `ProductLoop`, `LoopPlayer`, `ScreenFeature`, `firstScreen`.
- **The hero slot `product-hero-visual`:**
  - `hasLoop(slug)`: `<ProductLoop id={slug} priority />`;
  - otherwise: `<ScreenFeature screen={firstScreen(slug)!} priority />`.
- **The existing `product-demo` slot** (all screens plus the 60-second video) is unchanged. It is the page's "what it does" section.
- **Pages with no loop and no screen** keep their infographic. That is 7 products: ai-website, social-listening, ai-ops, aip, ai-gtm-os, ai-sme-solution, ai-creator-studio.

- [ ] **Step 1: Write the failing e2e test** `"product heroes show the loop or an approved screen"`:
  - `/en/products/geo`, `/zh-hant/products/crm-ops`, `/zh-hans/products/content-calendar`: the first section has a `[data-loop]`;
  - `/en/products/ad-copilot`: the first section has a `.vl-feature`;
  - `/en/products/ai-ops`: the first section has `img.infographic` and no `[data-loop]` or `.vl-feature`.
- [ ] **Step 2: Wire it** in `ProductDetail`: `content` becomes `withProductHeroVisual(withContext, slug)`. Add the slot, and render `<LoopPlayer />`.
- [ ] **Step 3: Build, test and measure.** Golden regeneration as in Task 6, Step 3, with only product entries changing. Then the vitest and Playwright runs, and `template-vitals --runs 9 --paths /en/products/geo,/zh-hant/products/crm-ops,/zh-hans/products/content-calendar,/en/products/ad-copilot`. Expected: PASS and within budget. The hero loop poster is now the LCP candidate, with `fetchpriority="high"`.
- [ ] **Step 4: Commit.** `git commit -m "Product pages: loop or approved screen in the hero"`

### Task 8: Solution pages

**Files:**
- Modify: `components/v52/pages/SolutionLanding.tsx` (en and zh-hant layout)
- Modify: the zh-hans fallback branch in `components/v52/V52PageBody.tsx`, at `if (solution) { … }`
- Test: `tests/e2e/visual-layer.spec.ts`

**Interfaces:**
- Consumes: `solutionScreen`, `ScreenFeature`.
- **`SolutionLanding`:**
  - add `vl-diagram` to `ol.journey.solution-landing-steps`;
  - add `vl-reveal` to each `section` after the hero except the last call to action;
  - in the products grid, each product card whose href is `/products/<key>` with `firstScreen(key)` gets that screen above its `h3`, as `<ScreenFeature screen=… />` with a compact class `vl-feature--card`. Add it to Task 2's CSS: max 320 px tall area, still whole.
- **zh-hans fallback tree:** a transform `withSolutionVisuals(tree)` in `lib/v52/visual-layer.ts`, following Task 5's pattern. It adds `vl-diagram` to the tree's process `ol` and `vl-reveal` to its sections. It inserts no screens, because the fallback has no product-card structure to map.
- **No related-case section** (spec Rules, 4).

- [ ] **Step 1: Write the failing tests.**
  - **Unit:** `"withSolutionVisuals keeps text and marks the steps"` over the zh-hant trees of `solutions.json`.
  - **e2e:** `"solution pages draw their steps and show approved screens only for listed products"` on `/en/solutions/content-production`, `/zh-hant/solutions/customer-engagement` and `/zh-hans/solutions/property`. Each has an `ol.vl-diagram`. Every `.vl-feature img` `src` is a screen of a product linked on that page. There is no "related case" section. (Review Focus 5)
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Build, test and measure** as in Task 7, Step 3, on those three paths.
- [ ] **Step 4: Commit.** `git commit -m "Solution pages: process diagrams and product screens"`

### Task 9: Case pages

**Files:**
- Create: `content/case-photos.ts`, `lib/v52/case-products.ts`, `components/v52/media/CaseVisual.tsx`
- Modify: `components/v52/pages/CaseDetail.tsx`, both layouts, inserted right after the `h1`'s `sec-head`
- Test: `tests/unit/case-visuals.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // content/case-photos.ts
  export type CaseSlug = "property" | "b2b-exporter" | "education" | "food-and-beverage" | "hospitality" | "cross-border-ecommerce";
  export type CasePhoto = { case: CaseSlug; src: string; width: number; height: number; alt: { en: string; "zh-hant": string }; nonIdentifying: true; clientPermission: true; suppliedBy: string; suppliedOn: string };
  export const CASE_PHOTOS: CasePhoto[] = []; // filled only from owner-supplied photos

  // lib/v52/case-products.ts
  export const CASE_PRODUCTS: Partial<Record<CaseSlug, string[]>> = { "b2b-exporter": ["geo"], property: ["ai-ops"] };

  // components/v52/media/CaseVisual.tsx
  export function CaseVisual({ slug, locale }: { slug: CaseSlug; locale: Locale }): JSX.Element | null;
  ```
- **`CaseVisual` picks:**
  1. the first `CASE_PHOTOS` entry for `slug`, shown with `fetchpriority="high"`, explicit size, alt from the entry, and zh-hans via `toHans`;
  2. else the `ScreenFeature` of the first product in `CASE_PRODUCTS[slug]` with a `firstScreen`;
  3. else `null`.

  So today only b2b-exporter shows a visual (the GEO screen). property names AI Ops, which has no approved screen.
- **Not used on case pages:** a figures strip or a related solution.

- [ ] **Step 1: Write the failing tests.**
  - `"case photos are owner-supplied, non-identifying, and never generated"`: every `CASE_PHOTOS` entry has `nonIdentifying === true` and `clientPermission === true`. Its `src` file exists under `public/`. Its `src` does not start with `/media/photography/` and is not any `src` in `content/photography.generated.json`.
  - `"case products are the ones each case names"`: for each `[slug, keys]` in `CASE_PRODUCTS`, the en case content's section headed "Products / capabilities used" contains each product's display name. The names are `PRODUCT_VIDEOS[key]?.product` or the `v52MetaDoc` title for the key, for example "GEO" and "AI Ops".
  - `"CaseVisual shows the GEO screen for b2b-exporter and nothing for education"`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** the registry, the map and the component. Wire it into `CaseDetail`.
- [ ] **Step 4: Build, test and measure** as in Task 7, Step 3, on `/en/cases/b2b-exporter`, `/zh-hant/cases/education` and `/zh-hans/cases/property`.
- [ ] **Step 5: Commit.** `git commit -m "Case pages: owner photo or the named product's screen in the hero"`
- [ ] **Step 6: When the owner supplies photos**, add entries to `CASE_PHOTOS` (files under `public/media/case-photos/`), rerun Step 4, and commit.

### Task 10: Whole-site verification before each PR

**Files:** none new. Notes go to `docs/audit-2026-12/visual-layer-pr<N>.md`.

- [ ] **Step 1: Run the gates on the production build.** All exit 0:
  - `assert-production-build`, `assert-public-copy`;
  - `assert-cp1-build-output --expect=production --checks=nav,notes,routes`;
  - `assert-known-baseline --part=html`;
  - `prove-cp1-gates --fixtures`, `assert-kh-runtime-closure`;
  - `csp-meta --check`, `build-hans-table --check`, `build-noto-subset --check`, `home-font-hints --check`;
  - `generate-kh-hans-pins --check`;
  - `check-hans` with `BASE_URL`.
- [ ] **Step 2: Run the site checks.**
  - `node scripts/seo/site-sweep.mjs`: 0 problems;
  - `node scripts/a11y/axe-all-pages.mjs --all` and `--all --mobile`: 0 violations each;
  - `node scripts/a11y/reflow.mjs`: 0;
  - `node scripts/a11y/keyboard.mjs` and `--mobile`: 0.
- [ ] **Step 3: Measure every template.**
  - **Command:** `template-vitals --runs 5` (all locales), then `--runs 9 --paths` for any page over budget.
  - **Expected:** within budget everywhere.
  - **Record:** before and after numbers in the PR notes.
- [ ] **Step 4: Visual check.** Screenshots at 1440 and 390 of the pages changed in this PR, attached to the PR.

---

## Calls this plan makes (for the reviewer)

- **Home "Two ways in" gets no screen.** The spec sketched one per card, but no approved screen shows the SME offer, and giving only one of the two cards a screen would look unbalanced. Its cards get `vl-reveal` only.
- **The product page's "what it does" row layout** is the existing `product-demo` section (all approved screens and the 60-second video). A second set of rows would repeat the same stills.
- **Products without a loop or approved screen (7) keep their current infographic hero.** These are listed in Task 7 for the owner's screen-capture follow-up (spec dependency 3).
- **The figures strip (`ProofStrip`) is not built.** Case pages publish no figures, the home already has `ProofSection`, and the spec allows leaving it out where no figure qualifies.
- **Approximating the 400 ms entry:** the reveal uses a scroll-linked range (entry 0–60 %), not a timed 400 ms animation, so no script is needed. The 12 px rise matches the approved entry.
