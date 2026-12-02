# Content fixes applied, and the Products redesign · 2 Dec 2026

The content-fixes doc (drafts for the content owner, 2 Dec) was approved in full, as written, with "What stays with your team" as the product-page limits heading. Everything in it is now on the site in all three languages, together with a redesign of the Products hub and the product page template. Findings that led here: `review-20261202.md`.

## What changed

| Doc section | Change | Pages |
| --- | --- | --- |
| 1, Product drafts tab | Each product page is five sections (who it's for, the problem, how it works, what it does, what stays with your team) plus its screens; the writing-team notes are gone. A unit test keeps them out. | 12 products × 3 |
| 2 | Solutions hub Pains, By role intro and the case-study FAQ reworded. | /solutions × 3 |
| 3 | The stray "Caption / Sample data" heading removed. | 5 solution pages × 3 |
| 4 | Products under each situation listed as one line of name links; their repeated descriptions removed. | /solutions × 3 |
| 5 | "Five products" wording updated. | Platform, Industries, About › Our story, Ecosystem › FIMMICK AI Platform |
| 6 | zh-Hans: products-used lists filled (property, B2B exporter); scan's duplicate headline, empty section and 5./6./7. numbering removed; About headings unnumbered. | zh-Hans |
| 7 | Seminars: who it's for, formats and what you leave with; button "Ask about a workshop"; the partner-panel note removed. About › Team: headquarters and contact points. | Seminars × 3, About EN/繁 |
| 8 (A + C) | Chinese hero headline breaks 為 AI 時代而設的 / AI 方案; the scan link sits under the button with its disclaimer below. | Home 繁 and 简 |

## Products redesign (`app/styles/products.css`, loaded only on the products routes)

- **Hub:** the twelve cards grouped under the menu's six job groups (numbered, the group name beside its cards from 1024 px), each card leading with the menu's benefit line; the whole card is the link; a jump index to the groups in the hero. No new copy: names, groups and benefit lines come from the menu.
- **Product page:** split hero (copy beside the brand plate); a display "who it's for" sentence; problem cards on a tinted band; numbered steps across the row (a rail on phones); a two-column checklist; a dark "what stays with your team" panel; the captured screens as framed plates.

## Where the site differs from the doc, and why

- **Bracketed gaps were left out, not filled.** Seminars has no "Where" or "Next dates" rows; "Leadership teams of [size]…" reads "Leadership teams deciding where AI should start."; the one-day format is not listed; About › Team names only the CEO; AI Social Listening has no sources or cadence line.
- **Chinese for Seminars was translated here.** The doc drafted Seminars in English only; the 繁 lines are a translation of the approved English and need a native check.
- **zh-Hans for all new copy is machine conversion** of the approved zh-Hant with `lib/hans.ts` (the repo's route for new Chinese copy). The previous zh-Hans product pages had been edited natively; the new ones need the native review the release runbook (B3) calls for.
- **The FAQ "case examples" mention is not a link.** FAQ answers are plain text in the content model; the sentence is kept.
- **Platform heading: new wording, not in the doc.** The approved "What runs on the platform" was already the section's eyebrow, so the heading was changed to "Each business job, and the products behind it" (繁 每項業務工作，以及背後的產品). Needs the content owner's approval.
- **Simplified hero:** the line-break hint (option A, no wording change) was applied to zh-Hans as well, which had the same lone-word break.
- **Release baseline:** the AI Platform's 繁/简 limit "未經批准，不會對外發出" contains a watched phrase; it was added to the CP1b baseline as a retained limitation (NAP), like the four existing Platform rows, with the generator.

## Verification

Lint (one existing warning), typecheck, `npm test` (914 passed), production build, CP1 build-output, CP1b baseline (html and 404), the zh-Hans scan (149 pages), the Noto subset check (rebuilt for one new character, 匣), and Chromium Playwright (274 passed, 1 skipped, axe included). Firefox, WebKit and the device projects run in CI only.
