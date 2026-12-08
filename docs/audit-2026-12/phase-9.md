# Site audit, phase 9 (9 Dec 2026)

Follows [phase-8.md](phase-8.md). This phase is an accessibility audit of the whole site, not a sample, at desktop and phone sizes. It covers what axe checks, and three things axe does not: reflow at 320 px, visible keyboard focus, and the contact form's error handling.

**Result:** no accessibility defect was found, so no page changed. The phase adds the checks that showed it, and a CI test for the two that CI did not cover.

No copy, figures, claims or names were added.

## 1. What was checked

All runs were against the production build, with reduced motion so pages are in their final state.

| Check | Scope | Result |
|---|---|---|
| axe-core, WCAG 2.0/2.1/2.2 A and AA plus best practices, desktop | every page the build emits, archive included: 1,385 | 0 violations |
| The same, phone (390×844, touch) | 1,385 pages | 0 violations |
| Reflow (WCAG 1.4.10): sideways scrolling at 320 CSS px | every sitemap page: 1,233 | none |
| Keyboard (WCAG 2.4.7, 2.4.11, 2.1.2), desktop | 15 templates × 3 locales, up to 80 Tab presses each | 0 findings |
| The same, phone | 45 pages | 0 findings |
| Contact form by keyboard | en, zh-Hant | as below |

**What the keyboard pass checks, for every element Tab reaches:**
- **Focus visible:** focus must change something you can see, on the element, its contents, or one of its three nearest ancestors. Cards draw the ring on the card, with `:focus-within` or `:has()`.
- **Focus not hidden:** the focused element must be on screen and not hidden.
- **No trap:** focus must keep moving.

**The contact form, checked in English and zh-Hant:**
- every field has a label;
- the required fields carry `required`, and the optional ones say so in the label;
- an empty submission stops at the browser's check and moves focus to the first missing field;
- the error and thank-you messages (`role="alert"` and `role="status"`) stay hidden until needed;
- the spam-trap field is hidden from screen readers and skipped by Tab.

## 2. Two false alarms, and why they are not defects

The first keyboard run reported two things that turned out to be measurement errors. Both are fixed in the script.

- **Skip link off screen (43 pages).** The "Skip to content" link moves on screen when focused (`left: -9999px` → `left: 8px`, `position: fixed`).
  - **Why it was reported:** under reduced motion the site gives every element a 0.01 ms transition. The script read the position in the same instant focus arrived.
  - **What was confirmed:** the link sits at 8 px from the left once styles settle, with or without reduced motion.
  - **The script now** waits two animation frames before reading.
- **No visible focus on six card links.** The product and case cards draw their focus ring on the card around the link (`.pcard:focus-within`, `.ccard:has(.ccard-link:focus-visible)`), not on the link itself.
  - **The script now** also compares the link's three nearest ancestors.

## 3. What was added

- **`scripts/a11y/axe-all-pages.mjs --mobile`:** the existing whole-site axe run, at a 390×844 touch viewport.
- **`scripts/a11y/reflow.mjs`:** the 320 px sideways-scroll check over every sitemap page. It names the elements that reach past the edge, leaving out ones inside a container that scrolls or clips on its own.
- **`scripts/a11y/keyboard.mjs [--mobile]`:** the keyboard pass described above.
- **`tests/e2e/reflow-focus.spec.ts`, which runs in CI:**
  - reflow at 320 px on 15 pages across the templates and locales;
  - visible focus for the first 40 Tab stops on five pages.

  CI's existing axe spec already covered 31 pages at desktop and phone sizes, but neither of these.

  **Proved it fails:** a button with no focus style, added to the top of the contact page, fails the focus test.

## 4. Build and checks

- **No page source changed in this phase.** The build is phase 8's, which passed every gate.
- **New e2e spec:** 20 of 20 pass against that build.
- **Type check and lint:** pass.

## Still for the owner

Unchanged from phase 8:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- `font-display: optional`;
- whether to keep the inlined Noto faces;
- the inlined CSS duplication;
- splitting the v52 page styles;
- the product schema.

Automated checks cannot judge everything. A session with a screen reader user (VoiceOver on iPhone, NVDA on Windows) on the home page, a product page and the contact form would cover:
- whether the spoken order makes sense;
- whether the Cantonese, Traditional and Simplified text is read in the right voice.
