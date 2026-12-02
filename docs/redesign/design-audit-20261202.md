# Design audit · 2 Dec 2026

Thirteen templates captured at 1440 and 390 px from a production build, with computed-style metrics per page (scratch tooling, not committed). Framework: first impression, usability, hierarchy, consistency, accessibility.

## Overall impression

The brand system is strong: a single magenta, a green marker, Roboto at weight 900, generous white space, and a product voice ("AI prepares the work, your people decide") that every page repeats. The biggest gap was **consistency between templates**. The site is built from four generations of templates (v5.2 content trees, the older `u-v52` page-hero pages, the service detail article, and the redesigned products), and each set its own headline size and hero layout. Moving from Products to a solution page to Platform felt like moving between three sites.

## Findings

| Finding (before) | Severity | Fix in this pass |
| --- | --- | --- |
| Page headlines at 1440 px ran **five sizes**: 40 px (solutions, service detail, Platform, Industries, case studies), 46, 60 (services), 62 (about, contact, cases), 72 (products). Section titles ran 28–44 px in weights 700–900. | 🔴 | One type scale in `tokens.css`: `--fs-display` (34→64 px) and `--fs-title` (26→40 px), with Chinese variants (looser line height, no negative tracking). Every template's headline and section-title rule now uses it. After: one headline size (63 px at 1440) on every template. |
| Solution pages: the eyebrow and the headline both said the solution's name (18 of 18 pages), and the actual promise sat below as a smaller `h2`. The banner art filled the full column under the copy. | 🔴 | The product pages' split hero: the name becomes a small magenta label (still the `h1`), the promise becomes the display line, the art sits beside the copy. The duplicated eyebrow is hidden. |
| Service detail pages (`/services/*`, `/ai-transformation`): all content in a 760 px column, 47 % of the row empty, while every other long-form page uses a label column. | 🟡 | The same label column from 1024 px; the scope note, headline, lead and closing panel stay full width. |
| Static pages had no motion at all, while the homepage hero is cinematic. | 🟢 | A CSS-only entrance: cards, steps and screens rise 24 px as they scroll into view (`animation-timeline: view()`). Transform only, so text never fades and contrast never dips; off under reduced motion and in browsers without scroll timelines; nothing loops or hijacks scroll. |

## Hierarchy, usability, accessibility (checked, no change needed)

- **First screen:** every template now leads with one display headline, one lead paragraph and one primary action (Book a 20-minute call), in that order.
- **Navigation:** four top-level items, products grouped by job (menu reorganised 1 Dec), the booking button always visible; the phone has a sticky booking bar.
- **Contrast:** body #343434 and muted #6B6B6A on white pass WCAG AA; magenta #C4007A on white passes AA for text. The axe sweep in the Playwright suite reports zero violations on every page it covers.
- **Touch targets:** buttons are 44–60 px tall; product and job cards are whole-card links.
- **Line length:** prose is capped at 65ch (EN) / 36em (zh) everywhere except the service detail lead, now also capped.

## Still open (bigger than a CSS pass)

1. **Platform, Industries, Functions and the 21 case studies** still use the older `u-v52` components: tabs, before/after toggles and editorial rows with their own card styles (radius 6/8/16/999, five button heights). They now share the type scale, but their components should move onto the v5.2 card and button set.
2. **Buttons:** primary buttons are 60 px on v5.2 pages, 52 px on contact, 48/44 px on the older templates. One size per context (hero 60, inline 48) would finish the consistency work.
3. **Photography** appears only on Services and the case studies; Products, Solutions, About and Contact are illustration-only. A small set of real team or workshop photographs on About and Contact would add the human proof the copy promises.
4. **About and Contact** are the shortest pages on the site (about 2,000 and 1,500 px) and carry little proof: no faces, numbers or client names. That needs content, not layout.

## Verification

Production build; CP1 build-output and CP1b baseline (html and 404) gates; `npm test` (914 passed); Chromium Playwright 274 passed, 1 skipped, including the CSS budget, first-scroll drift and axe specs. Screens checked in EN, 繁 and 简 at 1440 and 390 px.
