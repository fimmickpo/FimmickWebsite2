# FIMMICK hero C2 movie 一個圓 — CHANGELOG v0.2.5.2-align (DRAFT, not approved)
Vera, 2026-10-31 (HKT), ~17:37–17:57 HKT. Renamed from `CHANGELOG_v0.2.5.1-align.md` (a copy plus all v0.2.5.1 results are in `qc/_void-v0.2.5.1/`). Everything is DRAFT. Nothing has been pushed, uploaded, published or sent.

## 0. Sources in force
- End-frame target: Elle **v0.2.5.2** `/workspace/design/fimmick/web/hero-2026/v0.2.5.2/` (12 PNGs, SPECS/CHANGELOG v0.2.5.2 block, QC.md B1–B7, `qc/geometry_v0.2.5.2.json`). v0.2.5.1 is superseded.
- CD decisions (DRAFT) 17:37, 17:43 and 17:50 HKT. Web dev confirmed (17:43): 390×640 = no play; key `'played'`; `.scn span` unscoped fix accepted; resize redraw, iOS max-height and Safari LCP are production work (web dev).

## 1. Changes
### 1.1 No-film media query (CD 17:37 + 17:50; replaces v0.3.7's string and the 17:43 768–1155 clause)
`SHORT_MQ = '(max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px)'`, evaluated once at load (CD 17:58 raised the bound from 1239.98; approved in guideline v0.3.4b, Willy card t431s2104 via Fiona). No film at any height <744, and at widths 601–1259 at any height (reason: EN controls cover the scene lines at ~1156–1220; at 1240 they sit only 12.9px from the S1 line, below the 24px rule; below 1156 the slot is outside the circle). **The web dev will mirror this exact string in production.**
- The v0.3.7 test-list entry "390×640 plays" is **VOID**: 390×640 must not play (passes).
- `qc/short_mq_check.py` → `qc/short-mq_v0.2.5.2-align.json`: 31 sizes, 0 fails. No film at 320×568, 375×600, 375×667, 390×639/640/743, 844×390, 932×430, 1024×640, 1280×720/743, 601×900, 767/768×1024, 1024×768, 1155/1156×800, 1200×900, 1220/1239×800. Plays at 390×744/844, 600×900, 1240/1280/1326/1365×800, 1280×744, 1366×768, 1440×800/900. No film = end frame, no GSAP request, no controls, key untouched (1280×720 existing key `x` untouched). Height-only resize during play keeps playing; rotate → ended.
### 1.2 Play-once key: stays `'played'` (CD 17:37). The §8.11 C3 example (`'1'`) should follow the demo. Reduced motion at 390×640 writes `'played'`.
### 1.3 Control-area particles (CD 17:37) — the option that keeps the end frame identical
From 0 s until the controls are fully gone (10.55 s), no particle is drawn within 24 px of the fixed control button rects, even during the 10.30–10.55 fade. After 10.55 they refill with **power3.out over 0.15 s (10.55–10.70)**. The end frame (10.75) is unchanged, so the diff stays 0%.
### 1.4 Port to Elle v0.2.5.2
- Circle: `--cd=min(600,max(560,vw−766),vw−596)`, `--cl=min(810,vw+44−cd)`, `--cx=cl+cd/2`; slot uses `--cx`. ≥1366 unchanged (600 @ 810); 1280: Ø560 x764–1324.
- Desktop <744 high: `.scroll` hidden, QC label to top 96.
- `.copy .rule` particle keep-clear zone below 1366 wide only.
- Option-card row fits inside [circle left+16, min(circle right, vw−24)]: 1440 unchanged; 1366 row 830–1342 (24 px left of v0.2.5.1, since the old row ran past vw−24); 1280 cards 148 px at 780–1256. Absorb into the 560 circle checked at 1280×800 (8.6/9.3/9.6/10.0 s).
- Labels read v0.2.5.2. QC scripts default to v0.2.5.2. v0.2.5.1 results moved to `qc/_void-v0.2.5.1/`.
- Both MP4s re-recorded (17:42/17:43 HKT, after the card and halo edits; the MQ edits do not affect `?capture=1`).

## 2. QC results
### 2.1 End-frame diff vs Elle v0.2.5.2 (`qc/pixel-diff_end-vs-static-v0.2.5.2.json`, `…_scope-1240-1365.json`), % pixels differing
| Size | A capture | B live/skip | C reduced | D last frame | E MP4 PSNR (baseline) |
|---|---|---|---|---|---|
| 1440×900 | 0 | 0 | 0 | 0 (f00322, 323 fr) | 40.22 dB (38.76) |
| 1440×800 | 0 | 0 | 0 | 0 | n/a |
| 1366×768 | 0 | 0 | 0 | 0 | n/a |
| 1280×800 EN | 0 | 0 | 0 | 0 | n/a |
| 1280×800 繁中 * | 0 | 0 | 0 | 0 | n/a |
| 1240×800 EN / 繁中 * | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | n/a |
| 1340×800 EN * | 0 | 0 | 0 | 0 | n/a |
| 1280×720 (no film) | 0 ref | 0 (end frame) | 0 | 0 ref | n/a |
| 1024×640 (no film) | 0 ref | 0 (end frame) | 0 | 0 ref | n/a |
| 390×844 EN / 繁中 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 (zh f00322) | zh 38.06 dB (37.26) |
| 375×812 EN / 繁中 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | n/a |
| 320×568 EN / 繁中 (no film) | 0 / 0 | 0 / 0 (end frame) | 0 / 0 | 0 / 0 | n/a |
\* Elle ships no PNG at this size: the target was rendered from Elle's v0.2.5.2 `src/c2/index.html` at the same size and @2x (`qc/diff/elle-src-render_*`).
### 2.2 Min particle-edge gap, px (moving / settled), 323 frames (`qc/gap-24px_v0.2.5.2.json`, `_scope-1156-1365.json`, `_scope-1240.json`)
| Size | text | button | scene | controls + control area (fr 0–316) |
|---|---|---|---|---|
| 1440×900 | 24.04 / 37.20 | 24.88 / 31.94 | 24.01 / 24.36 | 24.14 / 25.17 |
| 1440×800 | 24.05 / 31.64 | 24.34 / 28.01 | 24.02 / 24.36 | 24.05 / 24.06 |
| 1366×768 | 24.23 / 31.68 | 24.18 / 36.87 | 24.02 / 24.33 | 24.04 / 26.19 |
| 1365×900 | 24.04 / 36.97 | 24.12 / 25.97 | 24.07 / 24.03 | 24.05 / 24.08 |
| 1340×800 | 24.27 / 30.77 | 24.08 / 29.99 | 24.02 / 24.01 | 24.11 / 24.67 |
| 1280×800 EN | 24.03 / 32.26 | 24.20 / 31.67 | 24.01 / 24.08 | 24.14 / 25.68 |
| 1280×800 繁中 | 24.00 / 35.46 | 24.17 / 31.48 | 24.01 / 24.15 | 24.17 / 25.68 |
| 1240×800 EN | 24.03 / 28.65 | 24.18 / 31.67 | 24.01 / 24.08 | 24.13 / 26.24 |
| 1240×800 繁中 | 24.01 / 35.27 | 24.12 / 31.48 | 24.01 / 24.15 | 24.20 / 25.68 |
| 390×844 EN | 24.20 / 34.64 | 24.44 / — | 24.03 / 24.22 | 24.01 / 46.14 |
| 390×844 繁中 | 24.15 / 50.47 | 24.05 / — | 24.02 / 24.08 | 24.10 / — |
| 375×812 EN | 24.12 / 37.50 | 25.32 / 51.51 | 24.03 / 24.22 | 24.04 / 27.15 |
| 375×812 繁中 | 24.12 / 32.56 | 24.23 / — | 24.01 / 24.22 | 24.02 / — |
| 320×568 EN (capture only) | 24.02 / 40.40 | 24.07 / — | 31.05 / 24.47 | 24.05 / 25.38 |
| 320×568 繁中 (capture only) | 24.05 / 37.03 | 50.49 / — | 24.00 / 24.47 | 24.01 / 24.46 |
Refill into the control area happens only after the controls are fully gone (frame 317, t 10.5667 s), as allowed. 1156×800 was also measured (all ≥24.01) but is now a no-film width.
### 2.3 Other checks (all re-run)
spotcheck_sizes (0% at all 12 sizes; 1280×800 circle 764,123→1324,683, slot 780–1200 y699–747), slot_clear (1440/1366/1280/390 zh: slot empty until 9.85 s), live_8-11 (C1/C2/A1/no-JS pass), a11y/font/contrast, font_coverage (no missing rendered glyphs), focus_shots (PNGs now in `qc/`). MP4s: h264 High yuv420p bt709 tv, 30/1, 323 frames, 10.766667 s. Contact sheets rebuilt.

## 3. Easing / durations
Only new tween: the control-area refill, power3.out, 0.15 s (10.55–10.70). All other eases are unchanged (see §1.2 of the v0.2.5.1 entry below). Timeline 10.75 s; MP4 10.766667 s / 323 frames.

## 4. 待確認 (open)
1. 1240 wide EN: the controls are **12.9 px** from the S1 scene-line text (no overlap; ≥24 px from about 1257 wide; 1280: 39.6; 繁中 ≥130). `qc/ctl-vs-scene-text_1240-1300_v0.2.5.2.txt`. Keep the 1240 threshold, or raise it to ~1260?
2. 1024×640 disclaimer below the fold (Elle B6.1, pre-existing; no film there).
3. 1366 card row is 24 px left of v0.2.5.1 (inside the margin now; the end frame is unaffected).
4. Elle's `.copy .rule` zone is scoped to <1366 (Elle recommends making it global in the next visual change).
5. Low-end / Save-Data triggers are not in the demo (§8.8.3).
6. Production items belong to the web dev: mirror SHORT_MQ, resize redraw, iOS max-height, Safari LCP.

---
(v0.2.5.1-align history follows)
# FIMMICK hero C2 movie 一個圓 — CHANGELOG v0.2.5.1-align (DRAFT, not approved)
Vera, 2026-10-31 (HKT); v0.2.5.1 alignment + §8.11 implementation ~17:16–17:35 HKT. Renamed from `CHANGELOG_v0.2.5-align.md` (a copy of that file and all v0.2.5 results are in `qc/_void-v0.2.5/`). Everything is DRAFT. Nothing has been pushed, uploaded, published or sent.
Folder: `/workspace/creative/web/hero-v1/motion/c2-movie/`. v0.2.2 and `design/.../c2-movie-v0.1` are void and were not used.

## 0. Sources in force (v0.2.5.1-align)
- End-frame target: Elle **v0.2.5.1** `/workspace/design/fimmick/web/hero-2026/v0.2.5.1/` (9 PNGs). v0.2.5 is superseded.
- Engineering: Daphne `/workspace/dev/hero-v1-feasibility_v0.3.5.md` §8.11 (the file now holds v0.3.7 content, 17:26 HKT; same as `_v0.3.7.md`) + `/workspace/dev/c2-qc-decisions-notice.md`.
- CD decisions 17:16 HKT: 24 px gap, brand eases, reduced-motion key, re-record, SPECS.

## 1. Changes in this version
### 1.1 Port to Elle v0.2.5.1
- `.sub{text-wrap:balance}`; draft label "DRAFT v0.2.5.1 · C2 一個圓 One Circle · static frame". `<title>` has no version, unchanged.
- QC scripts default to v0.2.5.1; v0.2.5 results moved to `qc/_void-v0.2.5/`.

### 1.2 Easing (brand curves; back.out removed) — timeline still 10.75 s
| Tween | Before | After |
|---|---|---|
| Particle canvas fade-in | linear | power3.out |
| Absorbed particles fade-out | linear | power2.in |
| Slot clear leave / return | linear / linear | power2.in / power3.out |
| Controls fade (10.30–10.55) | power3.out | power2.in |
| Option cards in | back.out(1.3) | power3.out |
| Chosen lift | power2.out | power3.out |
| Chosen bg #FFFFFF + bars | none | power2.inOut |
| `.tk` check mark | back.out(2.2) | power3.out |
| Unchanged | scene in power3.out; scene out, absorb, others out, chosen exit power2.in; particle path cubic in-out (= power2.inOut) | |

### 1.3 24 px gap rule (moving + settled particles)
- Free-start check vs text, controls, slot, circle; per-frame check vs visible scene spans (Range rects, follow transforms) and visible controls.
- `qc/gap_check.py` → `qc/gap-24px_v0.2.5.1.json` (re-run after the §8.11 control move). Min gaps px:

| Size | text mov | btn mov | scene mov | ctl mov | text set | btn set | scene set | ctl set |
|---|---|---|---|---|---|---|---|---|
| 1440×900 | 24.04 | 24.88 | 24.01 | 24.14 | 37.20 | 31.94 | 24.36 | 25.17 |
| 1440×800 | 24.05 | 24.34 | 24.02 | 24.05 | 31.64 | 28.01 | 24.36 | 24.06 |
| 1366×768 | 24.23 | 24.18 | 24.02 | 24.04 | 31.68 | 36.87 | 24.33 | 26.19 |
| 390×844 en | 24.20 | 24.44 | 24.03 | 24.01 | 34.64 | — | 24.22 | 46.14 |
| 390×844 zh | 24.15 | 24.05 | 24.02 | 24.10 | 50.47 | — | 24.08 | — |
| 375×812 en | 24.12 | 25.32 | 24.03 | 24.04 | 37.50 | 51.51 | 24.22 | 27.15 |
| 375×812 zh | 24.12 | 24.23 | 24.01 | 24.02 | 32.56 | — | 24.22 | — |
| 320×568 en* | 24.02 | 24.07 | 31.05 | 24.05 | 40.40 | — | 24.47 | 25.38 |
| 320×568 zh* | 24.05 | 50.49 | 24.00 | 24.01 | 37.03 | — | 24.47 | 24.46 |
\* capture mode only (the film does not play there live). "—" = no settled particle near that zone.

### 1.4 Reduced motion writes the key
- `if(!play&&!CAPTURE) localStorage.setItem('fimmick:hero-film:v1','played')` before the SHORT check → no catch-up later.

### 1.5 §8.11 mapping
| §8.11 item | Done in demo | Verified (`qc/live-8.11_v0.2.5.1.json`, `qc/short-mq-v0.3.7_check.json`) |
|---|---|---|
| #2 SHORT_MQ (v0.3.7: `…639.98px), (max-height: 743.98px)`), once at load, no key r/w; width/orientation change → finish(), height-only ignored | yes | 320×568, 375×600, 390×639, 390×640, 844×390, 932×430, 1280×720, 1280×743: end frame, no key, no GSAP, no class; 1280×744, 1366×768, 1440×800/900, 390×844: play. Existing key untouched. 844→760 high keeps playing; rotate to 844×390 → ended |
| #3 Pause: no aria-label, no aria-pressed, text toggles; focus ring + halo kept | yes | ARIA snapshot: button "Pause animation" → "Play animation" (暫停動畫 → 播放動畫); focus stays on button; ring 10.16:1 |
| #7a `#scan` placeholder comment | yes | — |
| #7b controls bottom row col 5, bottom 40, left-aligned; EN padding 14 | yes | 1440: bPause x514.66 (col 5 = 514.67), bSkip right 783.58 (≥26 px from circle x810); 繁中 padding 18 |
| #7c fonts: demo-only comment; unused files → `src/_unused/` | yes | no references to moved files |
| #7d no-JS: hidden-before-play under `html.hero-film` | yes (+ scene lines hidden in all states, see 1.6) | JS off: H1 + CTA visible, no controls, no particles (accepted) |
| A1 accent: "AI" #EB008B on #000 at every size; base.css line-39 comment + mobile white rule deleted | yes | rgb(235,0,139) at all 10 checks; = Elle v0.2.5.1 |
| B baseline v0.2.5.1; "≤22px" void | yes | 9-size diff 0.0000% (below) |
| C1 hidden / <25% pause, auto-resume unless user paused, hidden >30 s → end | yes | all pass |
| C2 LCP → rIC (else load; no rIC → setTimeout 200); hard 4 s | yes | LCP h1 44 ms → start 88 ms; no LCP/no rIC → start 292 ms |
| C3 RM writes key | yes | key 'played', end-frame, 0 GSAP; reload without RM → end-frame |

### 1.6 Fix found by the re-run
- Scoping `.scn span{opacity:0}` under `html.hero-film` showed the scene lines in the slot when the film does not play (diff C 0.36–0.87%, B at 320×568). Scene lines are film-only, so `.scn span{opacity:0}` is now unscoped. Re-run: 0.0000% everywhere.

### 1.7 9-size diff vs v0.2.5.1 (`qc/pixel-diff_end-vs-static-v0.2.5.1.json`)
| Size | A stepped end | B skip (state) | C reduced motion | D pre-encode last frame | E MP4 PSNR (floor) |
|---|---|---|---|---|---|
| 1440×900 | 0.0000% | 0.0000% (ended) | 0.0000% | 0.0000% | 40.24 dB (38.76) |
| 1440×800 | 0.0000% | 0.0000% (ended) | 0.0000% | 0.0000% @1x | n/a |
| 1366×768 | 0.0000% | 0.0000% (ended) | 0.0000% | 0.0000% @1x | n/a |
| 390×844 zh | 0.0000% | 0.0000% (ended) | 0.0000% | 0.0000% | 38.07 dB (37.18) |
| 390×844 en | 0.0000% | 0.0000% (ended) | 0.0000% | 0.0000% @1x | n/a |
| 375×812 zh | 0.0000% | 0.0000% (ended) | 0.0000% | 0.0000% @1x | n/a |
| 375×812 en | 0.0000% | 0.0000% (ended) | 0.0000% | 0.0000% @1x | n/a |
| 320×568 zh | 0.0000% | 0.0000% (short: end frame) | 0.0000% | 0.0000% @1x | n/a |
| 320×568 en | 0.0000% | 0.0000% (short: end frame) | 0.0000% | 0.0000% @1x | n/a |
- MP4s re-recorded: both H.264 High, yuv420p, bt709 tv, 30/1, 323 frames, 10.766667 s. Contact sheets `qc/c2-movie_frames_{1440x900,390x844}.png`. Focus shots `qc/c2-movie_focus-ring_paused_{desktop_en,mobile_zh}.png`.

### 1.8 待確認
- **SHORT_MQ conflict in §8.11 v0.3.7:** the string makes every viewport <744 px high short, so 390×640 and 375×667 phones get no film, but the §8.11 #2 test list still says 390×640 plays. Implemented the string as written; Cleo/Daphne to confirm (e.g. `(min-width:768px) and (max-height:743.98px)` if only desktop was meant).
- 简中 labels; group label copy; `#scan`/`#call` destinations; production fonts; particle redraw after resize finish() (demo does not redraw); iOS `max-height`; production md breakpoint; Safari LCP support; key value `'played'` vs `'1'`; 1280×720 static overlap (#2a, Cleo/Elle); particles near the controls appear at 10.55 when the controls hide.

---

## Previous version (v0.2.5-align) — kept for history
Vera, 2026-10-31 (HKT); v0.2.5 alignment ~16:50–17:15 HKT. Renamed from `CHANGELOG_v0.2.3-align.md` (the v0.2.4-era copy is in `qc/_void-v0.2.4/`). Everything here is DRAFT. Nothing has been published or sent.
Folder: `/workspace/creative/web/hero-v1/motion/c2-movie/`. v0.2.2 and `design/.../c2-movie-v0.1` are void and were not used.

## 0. Sources (in force)
| What | Source |
|---|---|
| Script (scene lines, timings, landing) | `/workspace/content/copy/fimmick-website/hero-c2-movie-script_v0.3.2_DRAFT.md` (Tess, 16:45 HKT). Replaces v0.3.1. |
| End-frame target (final diff) | Elle **v0.2.5**: `/workspace/design/fimmick/web/hero-2026/v0.2.5/` (src/c2/index.html 16:52 HKT, 9 PNGs re-rendered 16:52, SPECS/QC/CHANGELOG 16:54–16:55, qc/layout.json). v0.2.4 is superseded; its movie results are in `qc/_void-v0.2.4/`. Elle's v0.2.3 is void; its artefacts are in `qc/_void-v0.2.3/`. |
| Engineering rules | Daphne `/workspace/dev/hero-v1-feasibility_v0.3.1.md` §8.8 (slot rules), §8.8.2 (control labels), §8.8.6 (14 fix items), §8.8.7 (pre-prod, noted only). Where Daphne's slot geometry conflicts with Elle's, **Elle's geometry wins** (CD steering). Desktop slot 500×48, not the old 34 px. |
| CEO decisions | card t213s779 (relayed by Cleo); card **t224s835** (relayed by the Creative Director): official EN tagline in Title Case everywhere, "AI Solutions for the AI Age". See §2. |
| H1 size approval | Willy card t218s804 (relayed by Cleo, 16:41), quoted in script v0.3.2 |

## 1. Changes in this version (v0.2.5-align, vs the movie aligned to v0.2.4)
- **Tagline (card t224s835)**: EN H1 is now "AI Solutions / for the AI Age" (Title Case, same authored line break; the first "AI" stays #EB008B). 繁中 「為 AI 時代而設的 AI 方案」 unchanged. The tagline appears on screen only in the H1 (no scene line, control, aria-label or `<title>` contains it). Case-insensitive grep of `src/`, `qc/*.py` and this CHANGELOG: no other casing left.
- **Mobile EN H1** = Elle v0.2.5 (Cleo overflow fix): `clamp(2.75rem, 15vw, 4.5rem)` / 1.02 (was 15.5vw) → 48 / 56.25 / 58.5 px at 320 / 375 / 390. 繁中 unchanged (36.8 / 43.125 / 44.85 px).
- **Desktop scene-line slot width** = Elle v0.2.5 (Cleo 1): `--sw: clamp(420px, 2 × (100vw − 80 − 1110), 500px)`, `left: min(1110 − sw/2, 100vw − 80 − sw)`. 1440: x860–1360 (unchanged); **1366: x866–1286, 420 wide**. Measured fit at 1366 (24 px bold): longest EN line S1 "Data, requests, deadlines, everywhere." = 411 px (x870–1281) in 420; longest 繁中 S1 = 326 px. Both fit on one line; EN has ~4.5 px each side.
- **Grid ticks** hidden at `max-height: 799px` (Elle v0.2.5, Cleo 2): none at 1366×768; shown at 1440×800 / 1440×900.
- **Particle field ported 1:1 from Elle v0.2.5**: real text line-box keep-clear zones (nav, H1, sub, disclaimer, DRAFT label + button, link, logo, nav items, icons), hard delete when the particle edge is < 24 px, 24–74 px smoothstep fade with a fixed per-particle hash (no RNG draws), first row 2 px off the circle (no black ring), no copy box / top cut / slot rectangle. Measured in `init()` after `document.fonts.ready`, the same point as the static. The v0.2.4 parse-time `L0` boxes and their quirk note are removed.
- **Slot during the film** (Elle SPECS "Particles": "the scene slot is NOT cleared in the static … Vera/Daphne clear it only while the film plays"): particles under the slot box (+12 px) are hidden from the first scene line until the last line is absorbed (9.85 s), then ease back in over 9.85–10.30 s, so the end frame shows the slot particles exactly as the static. Moving / scattered particles still never pass within 24 px of text or 20 px of the controls. Measured (`qc/slot_clear_check.py` → `qc/slot-clear_v0.2.5.json`, scene text hidden for the count): 0 particle px in the slot at t = 2.0–9.85 s at 1440×900, 1366×768 and 390×844; 3,364 / 3,104 / 757 px at the end frame (= static).
- **Short mobile viewports (new 320×568 still)**: the mobile slot (y508–556) sits on the 44 px controls (y504–548 at 568 high) and the circle (top 576) is fully below the fold. Rule (confirmed by the Creative Director, 31 Oct 17:11 HKT; for guideline v0.3.4): when `innerWidth ≤ 600 && innerHeight < 640` the film does not play; the end frame is shown (no GSAP, no controls) and the play-once key is not written. Resolved (§9-15).
- Draft label "DRAFT v0.2.5 · C2 一個圓 One Circle · static frame" (= Elle).
- Unchanged from the v0.2.4 alignment: script v0.3.2 (lines, timings 0.75 + 2.5 + 3 + 3 + 1.5 = 10.75 s, no magenta rule), controls, focus ring + halo, LCP/idle start, rAF gating, lazy GSAP, play-once key, record.py, base.css and fonts.

### Previous version (v0.2.3-align, movie aligned to Elle v0.2.4) — kept for history

- **End frame**: ported 1:1 from Elle v0.2.4 C2 static. Circle 600 px at left 810, `top = max(80px, (100vh − 10 + 80 − 664)/2)`, `transform:none` (**4° tilt removed** for the whole film). Desktop H1 EN 72/1, 繁中 64/1.18. Mobile H1 is fluid clamp per v0.2.4. Mobile `.ai` is magenta. Mobile circle top 576. Copy width is `100vw − 40`.
- **Scene-line slot** (white, `aria-hidden`):
  - Desktop: 500×48 at x860, top = circle top + 600 + 16. Text 24px/48px, bold.
  - Mobile: x20, y508, width `100vw − 40`, height 48. Text 16px/24px (mobile line-height 24px per §8.8). Up to 2 lines; the optional "/" break is used on mobile.
  - Slot particles are cleared on arrival, as in the static.
- **Landing (script v0.3.2)**: the scene-3 line is absorbed into the circle (9.25–9.85 s), then the film holds on the static end frame until 10.75 s. **There is no magenta rule.** The only rule is the existing green #8BC540 rule above the H1. It is never hidden or animated, and it is in its final state from first paint, so it can't flash (§8.8.6-2).
- **Controls** (Daphne §8.8.2):
  - Labels: 「略過動畫」「暫停動畫」/「播放動畫」 and "Skip animation", "Pause animation"/"Play animation".
  - 44 px high, native `<button>`, keyboard-operable.
  - Pause button: fixed accessible name plus `aria-pressed`. Visible text toggles to Play.
  - Container: `role="group"` with aria-label "Intro animation controls" / 「開場動畫控制」.
  - No replay button.
  - Focus ring: 3 px #8BC540 with a black halo, so the ring keeps 10.16:1 on both sides even over the magenta circle on mobile. Without the halo, #8BC540 on #EB008B is 2.07:1.
- **CTA / copy**: primary CTA "Book a 20-minute call" / 「預約 20 分鐘諮詢」 (#call). Text link "Scan your site for free" / 「免費體檢您的網站」 (#scan placeholder). Draft label (then) "DRAFT v0.2.4 · C2 一個圓 One Circle · static frame", as in Elle's static.
- **Fonts**: `src/base.css` now loads Elle's `fonts/NotoSansTC-{Regular,Bold}-hero-v0.2.3.woff2`. The file is identical to v0.2.4 `_shared/base.css` apart from the font paths.
- **Player**:
  - Start is gated on LCP (PerformanceObserver) plus `requestIdleCallback`, with a load fallback and a 4 s cap. There is a 0.75 s delay after that.
  - GSAP 3.12.5 is loaded with a dynamic `<script>` only when the film will play. It is not requested for replay, reduced motion or no-JS.
  - rAF stops when paused, off-screen (IntersectionObserver) or the tab is hidden. `gsap.ticker.sleep()` is used because GSAP's own ticker otherwise kept rAF alive.
  - Focus is never moved while playing. If focus is on a control when the controls fade (10.3–10.55 s) or on Skip, it is moved to the hero `<section tabindex="-1">`.
  - At the end: `ctl.hidden`, canvas backing store released (`width=height=0`).
- ~~Particle keep-clear boxes measured at parse time~~ — replaced in v0.2.5-align (fonts.ready, Elle v0.2.5).
- **Play-once**: localStorage key `fimmick:hero-film:v1`, permanent, no expiry (card t213s779). Low-end, Save-Data and the storage policy belong to Daphne. They are TODO hooks only.
- **record.py**:
  - Uses the bundled Chromium with `--font-render-hinting=none` (Elle's renderer). It steps `window.seek(t)` under `?capture=1`; the last frame is `seek(10.75)`.
  - ffmpeg libx264 High, yuv420p, CFR 30, BT.709 tagged through `-x264-params colorprim/transfer/colormatrix=bt709:range=tv`. The CLI flags alone left transfer and primaries "unknown".
- **Review-only URL params**, documented in the page header and the record.py docstring; to be removed before prod (§8.8.7):
  - `?capture=1`: deterministic stepping for the recorder; it bypasses LCP, idle and storage.
  - `?fresh`: ignores the play-once key.
  - `?rm`: forces reduced motion.
  - `?lang=zh`
- **Launch date**: 待確認. There are no launch-date references in any file or comment in this folder (grep for the old date strings is clean).

## 2. CEO decisions — source: card t213s779 (relayed by Cleo); mobile H1 superseded by t218s804
| Decision | Applied |
|---|---|
| Background #000 | yes (`--c-black`) |
| CTA 繁中 「預約 20 分鐘諮詢」 | yes; glyphs present in the subset (§6) |
| H1 option B: desktop EN 72 / 繁中 64 | yes |
| H1 option B: mobile EN 36 / 繁中 32 | **Superseded — RESOLVED** (Creative Director, 31 Oct 17:11 HKT): mobile H1 is fluid per CEO card t218s804, which supersedes 36/32. EN `clamp(2.75rem, 15vw, 4.5rem)`, 繁中 `clamp(2.25rem, 11.5vw, 4rem)`. src already uses exactly these values (c2-movie.html lines 91–92), so the code, the 0.0000 % diff at all 9 sizes (§7) and the MP4s are unchanged. |
| Play-once localStorage `fimmick:hero-film:v1`, permanent, no expiry | yes |

Card **t224s835** (relayed by the Creative Director): official EN tagline "AI Solutions for the AI Age", Title Case everywhere → applied to the H1 (only on-screen occurrence); 繁中 unchanged.

## 3. Script v0.3.1 → v0.3.2 diff (copy and timing)
| Area | v0.3.1 | v0.3.2 | Effect on movie |
|---|---|---|---|
| Scene lines S1–S3 (EN / 繁中) | S1 "Data, requests, deadlines, / everywhere." 「資料、需求、限期，/ 散落各處。」 · S2 "AI prepares the work." 「AI 負責準備。」 · S3 "Your people decide." 「決定權在您的團隊。」 | **unchanged** (checked verbatim by `qc/font_coverage.py`: all 6 match the HTML) | none |
| Timings | 0.75 delay · S1 0.75–3.25 · S2 3.25–6.25 · S3 6.25–9.25 · landing 9.25–10.75 | **unchanged** | none (total 10.75 s) |
| Landing | "absorbed into the circle, then a magenta rule settles under the H1" | "absorbed into the circle; no new rule (only the existing green rule #8BC540 above the H1)" | no magenta rule exists or is animated |
| End frame | "pixel-identical to the [dated] static" (date wording removed here) | "pixel-identical to the static C2 (launch date 待確認)" | the date is removed from all comments |
| Desktop scene type | 16–24 px, "24 px needs two lines" | 24 px, one line fits | 24px kept; measured: one line within 500 px at all 3 desktop sizes |
| New section | — | "H1 size (approved)", card t218s804: 「H1 72/64 只用喺 desktop，手機縮細到 EN 約 58px、中文約 43px」 | matches v0.2.4 fluid H1 (58.125 / 43.125 px at 375) |
| Type table | — | still lists desktop line-height 34 / slot 34 | **Elle v0.2.4 (48 px slot) wins**; noted §9-5 |
| 简中 column, appendix 未採用 | — | unchanged | out of scope (简中 not built) |

## 4. Contrast (scene lines, rendered; `qc/a11y-font-contrast_v0.2.5-align.json`)
Worst case of glyph-ink colour vs the darkest/brightest non-ink pixel in each line's ink bbox, at mid-scene (slot particles are hidden while lines play).
| View | S1 | S2 | S3 |
|---|---|---|---|
| Desktop 1440×900 EN / 繁中 | 21.0 / 21.0 | 21.0 / 21.0 | 21.0 / 21.0 |
| Desktop 1440×800 EN | 21.0 | 21.0 | 21.0 |
| Desktop 1366×768 EN / 繁中 (420 slot) | 21.0 / 21.0 | 21.0 / 21.0 | 21.0 / 21.0 |
| Mobile 390×844 繁中 / EN | 21.0 / 21.0 | 21.0 / 21.0 | 21.0 / 21.0 |
| Mobile 375×812 EN / 繁中 | 21.0 / 21.0 | 21.0 / 21.0 | 21.0 / 21.0 |
- All ≥ 4.5:1. Ink boxes at 1366 EN: S1 x870–1281, S2 x961–1189, S3 x969–1180 (inside 866–1286).
- Controls 21:1; focus ring #8BC540 on its #000 halo 10.16:1 (unchanged). Static copy per Elle SPECS (button 5.79:1).
- Hidden tab: 0 rAF ticks in 1 s hidden, 64 in 500 ms after visible.

## 5. ffprobe (recorded 2026-10-31 16:52 HKT, after the v0.2.5 port)
| File | Codec | pix_fmt | Colour (space/transfer/primaries/range) | fps | Frames | Duration |
|---|---|---|---|---|---|---|
| `c2-movie_bg000_1440x900.mp4` (EN) | h264 High | yuv420p | bt709 / bt709 / bt709 / tv | 30/1 CFR | 323 | 10.766667 s |
| `c2-movie_bg000_390x844.mp4` (繁中) | h264 High | yuv420p | bt709 / bt709 / bt709 / tv | 30/1 CFR | 323 | 10.766667 s |
| `*_prev-v0.2.1.mp4` (kept) | h264 High | yuv420p | unknown (untagged) | 30/1 | 323 | 10.766667 s |
- 323 frames = t 0 … 10.75 s inclusive (f00322 = seek(10.75)); container 323/30 = 10.7667 s.
- The later mobile EN H1 change (15.5vw → 15vw) and the short-viewport rule do not affect either recorded view (desktop EN, mobile 繁中); D = 0.0000 % against the current static confirms the recorded last frames.

## 6. Font coverage (`qc/font_coverage.py` → `qc/font-coverage_v0.2.5-align.json`)
Fonts actually loaded (base.css): `fonts/NotoSansTC-Regular-hero-v0.2.3.woff2` and `fonts/NotoSansTC-Bold-hero-v0.2.3.woff2` (Elle's subset, Noto Sans CJK TC 2.004, 518 cmap entries). Latin uses Roboto.
| Group (CJK chars) | n | Missing (Regular / Bold) |
|---|---|---|
| Scene lines v0.3.2 (from the script table, rows 1–3) 、。備各團在定您散料期權求決準的落處負責資限隊需， | 25 | none / none |
| Rendered control labels 停動播放暫略畫過 | 8 | none / none |
| All rendered hero text (H1 option B incl. Title Case EN tagline, sub, CTA 「預約 20 分鐘諮詢」, link, disclaimer, nav, draft label) | 74 | none / none |
| Group aria-label 開場動畫控制 (**not rendered**) | 6 | 制控 / 制控 — no render impact (accessible name only, read by AT) |
- No re-subset was needed. The old c2movie subset files and `subset-chars.txt` remain in `src/fonts/` but are unused (待確認: delete or keep).
- **No fallback** (CDP `CSS.getPlatformFontsForNode`, every scene line in 4 views): EN lines are 100% Roboto; 繁中 lines are 100% "Noto Sans CJK TC" (the subset's family name), plus Roboto for "AI". No system fonts were used.
- v0.2.5 adds no new glyphs: the tagline change is Latin case only (S, A — Roboto; also present in both TC subsets, cmap checked); 繁中 text unchanged (74 chars, 0 missing).
- 简中 is out of scope.

## 7. End-frame pixel diff vs Elle v0.2.5 (`qc/endframe_diff.py` → `qc/pixel-diff_end-vs-static-v0.2.5.json`)
Renderer = Elle's (bundled Chromium headless, `--font-render-hinting=none`), DPR-matched (@2x desktop, @3x mobile). No mask; full frame. A–C vs Elle's PNG; D vs Elle's static rendered @1x.
| Size | A stepped end (seek 10.75) | B live + Skip | C reduced motion | D last frame @1x | E decoded MP4 (PSNR) |
|---|---|---|---|---|---|
| Desktop 1440×900 EN | 0.0000 % | 0.0000 % | 0.0000 % | 0.0000 % (pre-encode f00322) | 40.35 dB (baseline 38.76; exact px 35.69 %) |
| Mobile 390×844 繁中 | 0.0000 % | 0.0000 % | 0.0000 % | 0.0000 % (pre-encode f00322) | 38.12 dB (baseline 37.24; exact px 43.25 %) |
| Desktop 1440×800 EN | 0.0000 % | 0.0000 % | 0.0000 % | 0.0000 % (stepped) | n/a (no MP4) |
| Desktop 1366×768 EN | 0.0000 % | 0.0000 % | 0.0000 % | 0.0000 % (stepped) | n/a |
| Mobile 390×844 EN | 0.0000 % | 0.0000 % | 0.0000 % | 0.0000 % (stepped) | n/a |
| Mobile 375×812 繁中 | 0.0000 % | 0.0000 % | 0.0000 % | 0.0000 % (stepped) | n/a |
| Mobile 375×812 EN | 0.0000 % | 0.0000 % | 0.0000 % | 0.0000 % (stepped) | n/a |
| Mobile 320×568 繁中 | 0.0000 % | 0.0000 % ¹ | 0.0000 % | 0.0000 % (stepped) | n/a |
| Mobile 320×568 EN | 0.0000 % | 0.0000 % ¹ | 0.0000 % | 0.0000 % (stepped) | n/a |
¹ Short-viewport rule: the film does not play, so the live path lands directly on the end frame (no Skip needed).
- B (all others): state `ended`, focus → hero `SECTION`, controls `hidden`.
- E can't be bit-exact (yuv420p chroma subsampling + RGB→YUV quantisation); baseline = the static through the same encode. MP4 ≥ baseline at both sizes.
- Spot check (`qc/spotcheck_sizes.py` → `qc/spotcheck-sizes_v0.2.5.json`): 0 px at all 9 sizes. Circle y153–753 / 103–703 / 87–687; slot x860–1360 y769–817 / x860–1360 y719–767 / **x866–1286 y703–751**; mobile slot y508–556, circle top 576; circle transform `none`.
- Note: Elle re-rendered the PNGs at 16:52 (after the 15vw fix). A first run against the 16:48 PNGs also passed at the then-7 sizes; the table above is against the final 16:52 PNGs.
- Images: `qc/diff/{A,B,C,D,E}_*_v0.2.5.png`, `qc/diff/spot_*_end_v0.2.5.png`, `qc/c2-movie_end-frame_*`, `qc/c2-movie_reduced-motion_*`, contact sheets `qc/c2-movie_frames_{1440x900,390x844}.png`, focus `qc/c2-movie_focus-ring_paused_{desktop_en,mobile_zh}.png`. v0.2.4 results: `qc/_void-v0.2.4/`.

## 8. Daphne feasibility v0.3.1 — checklist
### §8.8.6 (14 items)
| # | Item | Status | Evidence / reason |
|---|---|---|---|
| 1 | End frame aligned to static | **done** | §7: A–D 0.0000 % at all 9 Elle v0.2.5 sizes |
| 2 | Rule must not flash | **done** | Green rule never touched by JS/CSS animation; opacity 1 and transform none at load (live test). No magenta rule (script v0.3.2). |
| 3 | Start after LCP + idle | **done** | live (v0.2.5-align): LCP h1 at 120 ms → start 173 ms (desktop); IMG 92 → h1 108 → start 108 ms (mobile) |
| 4 | fps cap | not-demo-scope | TODO hook in controller; capping would change recording timing. Daphne's call. |
| 5 | DPR cap | not-demo-scope | TODO hook. Capping canvas DPR breaks pixel identity with Elle's @2x/@3x PNGs. Daphne to decide for prod. |
| 6 | Focus: don't steal; rescue only from a vanishing control | **done** | live: focus stays on bSkip while playing → hero `SECTION` on end/skip |
| 7 | aria-pressed on pause | **done** | live: false → true (text 「播放動畫」/"Play animation") → false; name fixed |
| 8 | Group name | **done** | `role=group`, aria-label "Intro animation controls" / 「開場動畫控制」 (copy 待確認 §9-3) |
| 9 | Low-end / Save-Data / hidden-at-start | not-demo-scope (hooks) | `TODO(Daphne)` hooks only, per steering. The hidden-tab and off-screen stop is covered by #10. |
| 10 | Stop rAF when paused / off-screen / hidden | **done** | paused → 0 rAF; off-screen → 0; hidden 1 s → 0 ticks, visible 500 ms → 64 |
| 11 | No-JS field | 待確認 | No-JS shows the static HTML/CSS end frame without canvas particles. Whether a CSS/SVG particle fallback is needed is Daphne's/Elle's call. |
| 12 | GSAP lazy | **done** | Dynamic load only on the play path; replay and reduced-motion make no GSAP request (live) |
| 13 | Canvas memory | **done** | Canvas set to 0×0 at end; mobile ≤ 800 particles |
| 14 | Tilt | **done** | 4° removed; `circle_transform: none` at all sizes and every live sample |
### §8.8.7 pre-prod (noted for Daphne, not done in the demo)
Remove review params (`?capture`, `?fresh`, `?rm`, `?lang`) · lang.js / grid integration · remove the draft label · remove test hooks (`window.seek`, `__film`, `__lcp`) · don't deploy record.py or qc/ · placeholder hrefs (#call, #scan) and logo · bilingual DOM strategy · GSAP licence check and production lazy load · head-script ordering · low-end device tests.

## 9. Open items 待確認
1. ~~Mobile H1 conflict~~ — **RESOLVED** (Creative Director, 31 Oct 17:11 HKT): fluid per CEO t218s804 (supersedes t213s779's 36/32). EN `clamp(2.75rem, 15vw, 4.5rem)` = 48 / 56.25 / 58.5 px at 320 / 375 / 390; 繁中 `clamp(2.25rem, 11.5vw, 4rem)` = 36.8 / 43.125 / 44.85 px. Verified: src uses exactly these clamps; no code change, so no re-run or re-record needed (§7 stands at 0.0000 %).
2. **SPECS table mismatch — resolved by v0.2.5**: Elle's SPECS now has a v0.2.5 H1 table matching her src. The old mobile table is labelled "v0.2.4 values, SUPERSEDED for EN" and still shows the pre-t224s835 sentence-case tagline (history only; Elle's file, not changed by me).
3. Pause button: fixed name "Pause animation" while the visible text reads "Play animation" may raise WCAG 2.5.3 (Label in Name). Follows Daphne §8.8.2.
4. Group label 「開場動畫控制」 / "Intro animation controls" (aria-label only): **kept as DRAFT** (Creative Director, 31 Oct 17:11 HKT) pending copy-editor confirmation of the 繁中 and the EN version. 「制控」 aren't in the subset; never rendered.
5. Script v0.3.2's type table still lists desktop slot/line-height 34 px; Elle's 48 px is used.
6. 1366×768: circle still cropped 44 px on the right (Elle SPECS v0.2.5; matched). The 420 slot now stays inside the 80 px margin.
7. Scan link href `#scan` is a placeholder (Elle QC: still 待確認).
8. Desktop controls at grid column 5 (bottom 40): my placement, for Elle/Daphne to confirm. With ticks hidden at 1366×768 nothing else shares that row.
9. A DPR cap (§8.8.6-5) would make the film diverge from the @2x/@3x static.
10. The decoded MP4 can't be bit-exact (§7 E).
11. ~~Parse-time keep-clear quirk~~ — **resolved by v0.2.5** (both measure after fonts.ready).
12. Old c2movie font subset files and `subset-chars.txt` in `src/fonts/` are unused (keep or delete).
13. Launch date and arrangement: 待確認 (no dates in files).
14. No-JS particle fallback (§8.8.6-11).
15. ~~Short mobile viewports~~ — **RESOLVED, confirmed design rule** (Creative Director, 31 Oct 17:11 HKT; to be added in brand guideline v0.3.4): on mobile with viewport height < 640 px the film does not play and the end frame (= static) is shown. Implemented as `innerWidth ≤ 600 && innerHeight < 640` → no film, no controls, no GSAP, play-once key not written. Verified at 320×568 en/zh (§7, A–D 0.0000 %).
16. **New — slot fade-back timing**: slot particles return over 9.85–10.30 s (my choice, inside the 1.5 s landing). SPECS only says the slot is cleared "while the film plays"; Cleo / Daphne to confirm.
17. 简中: no SC subset (Elle QC 待確認; out of scope here).

### Update 2026-10-31 17:11 HKT (Creative Director)
- §9-1 mobile H1: resolved, fluid clamps per t218s804 (src already matches; no change).
- §9-15 short mobile (< 640 px high): confirmed design rule, end frame only; to go into guideline v0.3.4.
- §9-4 group label: kept as DRAFT pending copy editor + EN version.
- Brand-guide v0.3.3 motion review: `qc/brand-guide-v0.3.3_motion-review_DRAFT.md`.

## 2026-10-31 17:58 HKT — CD update (DRAFT)
- No-film upper width bound raised 1239.98 → 1259.98 to keep the 24px rule (EN controls 12.9px from S1 line at 1240). Final string: `(max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px)`.
- Web dev updates the demo src; I updated SPECS and the test list (`qc/short_mq_check.py`: expected rule + new sizes 1257/1259/1260×800). Test not re-run until the demo src carries the new string.
- No re-render: end frames unchanged (1260+ already verified at 1280/1340/1365).
- Deferred to next version: green-rule particle clearance at all widths.
