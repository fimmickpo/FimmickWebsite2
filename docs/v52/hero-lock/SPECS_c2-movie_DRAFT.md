# [FIMMICK] C2 movie — Motion SPECS (DRAFT)

Status: DRAFT, not approved. Owner: Vera. **Static baseline: Elle hero v0.2.5.2** (`/workspace/design/fimmick/web/hero-2026/v0.2.5.2/`). Script: Tess v0.3.2 DRAFT.
Engineering spec: Daphne feasibility §8.11 (file v0.3.5 = v0.3.7 content, 17:26 HKT). Decisions: Cleo, 31 Oct 2026 (HKT). CD 17:37 / 17:43 / 17:50 decisions applied (DRAFT). See `qc/CHANGELOG_v0.2.5.2-align.md`.
v0.2.2, `design/.../c2-movie-v0.1`, v0.2.4, v0.2.5 and v0.2.5.1 are void/superseded. "Scene line ≤22px" is void: lines are 24/48 px, one line.

## Timeline (10.75 s, unchanged)
| Segment | Time |
|---|---|
| Delay (static copy visible from frame 0) | 0.00–0.75 s |
| S1 | 0.75–3.25 s |
| S2 | 3.25–6.25 s |
| S3 | 6.25–9.25 s |
| Absorb into circle | 9.25–9.85 s |
| Scene-line slot particles return | 9.85–10.30 s |
| Controls fade out | 10.30–10.55 s |
| Control-area particles refill (only after controls are fully gone) | 10.55–10.70 s |
| Hold on end frame (= static v0.2.5.2, 0.0000% diff) | 10.30–10.75 s |

## Easing (brand curves only — no back.out, no elastic)
- **Enter: `power3.out`. Exit: `power2.in`. Moves between two on-screen states: `power2.inOut`.**
| Tween | Before | After |
|---|---|---|
| Particle canvas fade-in | linear | power3.out |
| Absorbed particles fade-out | linear | power2.in |
| Slot clear: particles leave / return | linear / linear | power2.in / power3.out |
| Controls autoAlpha fade (10.30–10.55) | power3.out | power2.in |
| Option cards in | back.out(1.3) | power3.out |
| Chosen card lift | power2.out | power3.out |
| Chosen card bg → #FFFFFF, bars | none (default) | power2.inOut |
| Check mark `.tk` | back.out(2.2) | power3.out |
| Scene line in / out | power3.out / power2.in | unchanged |
| Last-line absorb (9.25–9.85) / other cards out / chosen exit | power2.in | unchanged |
| Particle path | cubic in-out (= power2.inOut) | unchanged |
| **New (v0.2.5.2-align):** control-area particle refill 10.55–10.70 | — (particles were present under the fading controls) | power3.out, 0.15 s |
- The small sin/cos particle wobble is an oscillation, not a tween.

## Green rule (never animated)
- #8BC540, above the H1. **Desktop 120×16 px, mobile 64×10 px** (= Elle v0.2.5.2). No magenta rule. Below 1366 wide its box is a particle keep-clear zone (Elle v0.2.5.2 §3).

## Particles: 24 px gap rule
- No particle, moving or settled, comes within **24 px edge-to-edge** of any text line box, button, scene line (while visible) or control (while visible). Edge = distance from the rotated square to the rect, so the rule holds at any rotation.
- Static field = Elle v0.2.5.2 (field follows the circle; `.copy .rule` zone below 1366 wide; hard delete <24 px, 24–74 px smoothstep fade). Movie adds: free-start check, per-frame check against the visible scene spans and controls.
- **Control area (CD 17:37):** from 0 s until the controls are fully gone (10.55 s), no particle is drawn within 24 px of the fixed control button rects, even while they fade (10.30–10.55). After 10.55 those particles refill with power3.out over 0.15 s (10.55–10.70), so the end frame stays identical to the static.
- Measured min gaps (`qc/gap_check.py` → `qc/gap-24px_v0.2.5.2.json`, 10 sizes × 323 frames, + `_scope-1156-1365.json` / `_scope-1240.json`): moving ≥24.00 px (text 24.00, button 24.05, scene 24.00, controls / control area 24.01); settled ≥24.01 px. Control area checked on frames 0–316 (controls fully gone from frame 317, t 10.5667).

## Scene-line slot
- Particles cleared in the slot from the first scene line until 9.85 s, return 9.85–10.30 s.
- Desktop 1440×900 x860–1360 y769–817; 1440×800 y719–767; 1366×768 x866–1286 y703–751; **1280×800 x780–1200 y699–747** (inside the Ø560 circle 764–1324). 24 px / 48 px line-height, one line.
- **Circle (Elle v0.2.5.2, width-dependent):** `--cd = min(600, max(560, 100vw−766), 100vw−596)`, `--cl = min(810, 100vw+44−cd)`, `--cx = cl + cd/2`. ≥1366: Ø600 at 810; 1326–1365: Ø vw−766 at 810; 1156–1325: Ø560 at vw−516; <1156: left 640, shrinks. Slot `--sw = clamp(420, 2×(100vw−80−cx), 500)`, left `min(cx−sw/2, 100vw−80−sw)`. Absorb (9.25–9.85) targets the circle as laid out.
- **Option-card row (S2/S3, desktop):** fits inside [circle left+16, min(circle right, vw−24)]: card size `min(160, floor((rb−lb−2·gap)/3))`, centre `min(cx, rb−(1.5·cs+gap))`. 1440: unchanged (854–1366); 1366: 830–1342 (24 px left of v0.2.5.1); 1280: 148 px cards, 780–1256.
- Mobile y508–556, 16/24, two lines; circle top y576.
- `.sub{text-wrap:balance}` (v0.2.5.1).

## Playback rules (§8.11)
- **Order (any true → no film):** 1. `prefers-reduced-motion: reduce` → 2. `SHORT_MQ` → 3. low-end triggers (§8.8.3, not in demo) → 4. localStorage.
- **Play once:** localStorage `fimmick:hero-film:v1`, permanent. Demo value `'played'` (CD 17:37: stays `'played'`; the §8.11 C3 example, which shows `'1'`, should follow the demo; any value counts).
- **Reduced motion (C3):** end frame only, no GSAP, no controls, **key IS written** at load, no catch-up later. `?capture=1` never writes. Turning on reduce during play → finish().
- **No-film viewport (#2; CD 17:37 + 17:50 + 17:58, DRAFT; supersedes the 1239.98 bound):** `SHORT_MQ = '(max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px)'` — no film at ANY height <744 (incl. 1280×720, 375×667, 390×640, 320×568, landscape phones) and at widths 601–1259 at any height (keeps the 24px rule: EN controls are only 12.9px from the S1 scene line at 1240, reach 24px at ~1257). Film plays at ≤600 wide (≥744 high) and ≥1260 wide (≥744 high). Web dev updates the demo and mirrors this string in production. Evaluated once at load. Short → end frame only; the key is neither read nor written; never starts later. While playing, a width or `screen.orientation.type` change (resize debounce 150 ms) → finish(); height-only changes are ignored.
- **Deferred to next version (CD 17:58):** particles keeping clear of the green rule above the H1 at all widths (currently only <1366).
- **Start (C2):** first LCP entry → `requestIdleCallback(go,{timeout:1000})`; no LCP → `load`; no rIC → `setTimeout(go,200)`; hard start by 4 s from navigation start. If hidden/off-screen at start, waits for C1.
- **Pause/resume (C1):** pause when the tab is hidden or the hero is <25% visible (IntersectionObserver `[0, .25]`); auto-resume on return unless the user pressed Pause; tab hidden >30 s → jump to end frame. Auto-pause does not change the button text.
- **No-JS (#7d):** every hidden-before-play rule is under `html.hero-film` (class added only when the film will play). No JS = end frame DOM, no controls, no particles (accepted). Scene lines are film-only and hidden in every state.
- Desktop <744 high (Elle v0.2.5.2): scroll cue hidden, QC label under the nav (left 80, top 96); end frame only.
- Circle 0° throughout.

## Controls (#3, #7b)
- Visible text is the accessible name: Pause toggles 「暫停動畫／播放動畫」 / "Pause animation／Play animation"; Skip 「略過動畫」 / "Skip animation". **No aria-label, no aria-pressed** (WCAG 2.5.3). Group `aria-label` 「開場動畫控制」 / "Intro animation controls" kept.
- Focus ring `3px solid #8BC540`, offset 3 px, plus 9 px #000 halo (10.16:1).
- Desktop: bottom row, left-aligned to grid column 5, `bottom:40px`. EN padding 14 px (繁中 18 px). 1440: EN x514.7–783.6 (≥26 px from the circle at x810). 1280×800: EN x461.3–743 (circle at 764).
- Mobile: `bottom:20px; right:20px` (unchanged).

## Accent (A1/A3)
- "AI" on #000 = #EB008B at every size (mobile included). Light backgrounds: text accent #C4007A. Other dark backgrounds (#2A2A29): white.

## Demo-only items (not for production)
- Fonts: Roboto TTF and `NotoSansTC-*-hero-v0.2.3.woff2` are demo only; production uses the site fonts. Unused `*-c2movie.woff2` + `subset-chars.txt` moved to `src/_unused/`.
- `#scan` is a placeholder href (production: real path or drop link + disclaimer). `#call` likewise.
- Review params `?capture=1`, `?rm`, `?fresh`, `?lang=zh`.

## Video export
H.264 High, yuv420p, Rec.709 (tv range), CFR 30 fps, 323 frames, 10.766667 s. `c2-movie_bg000_1440x900.mp4` (@2x capture) and `c2-movie_bg000_390x844.mp4` (zh, @3x capture).
