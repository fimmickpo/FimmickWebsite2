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

1. ~~Older templates' components~~ and 2. ~~button sizes~~: done, see "Items 1 and 2" below.
3. **Photography** appears only on Services and the case studies; Products, Solutions, About and Contact are illustration-only. A small set of real team or workshop photographs on About and Contact would add the human proof the copy promises.
4. **About and Contact** are the shortest pages on the site (about 2,000 and 1,500 px) and carry little proof: no faces, numbers or client names. That needs content, not layout.

## Items 1 and 2: controls and corners (follow-up, same day)

Inventory across 18 pages (v5.2 and legacy) from computed styles. Hover was already unified (border to magenta, no lift). What differed:

| Before | After |
| --- | --- |
| Base button heights 60, 56, 52, 48 and 44 px: v5.2 heroes 60, contact and service-detail CTAs 52, legacy heroes and closing bands 48, demo controls 44. | Three sizes as tokens (`tokens.css`): **56** for the page's primary action (hero, closing band, form submit, service CTA), **48** default, **44** compact controls inside demos and filters. The homepage hero's 60 px pill is spec-locked and unchanged. |
| Corner radii 6, 8, 10, 12, 16, 24 and 28 px: photographs 28, form fields 10 (some 8), notes and tiles 10, product screens 12, the product team panel 24. | Three values: **8** (`--r-field`: fields, FAQ rows, small notes and tiles), **16** (`--r-card`: cards, panels, photographs, screens), and a pill only for chips and toggles. Twelve hard-coded 10 px radii moved to the token. |

The Platform and Industries selector cards (73–95 px tall) are tab lists, not buttons, and keep their card shape on the 16 px radius. `tests/e2e/system.spec.ts` holds the scale on 15 pages (button heights, boxed-surface radii, one headline size per script); it was shown to fail when the old 52 px padding and a 28 px radius are injected.

## Round 3: page endings, menus and footer (same day)

Captured the header menus (desktop dropdowns, phone drawer), the footer and the last screen of six templates.

| Finding (before) | Fix |
| --- | --- |
| Pages ended four ways: a boxed centred panel (About), a boxed split band (Platform, case studies), a full-bleed band with a headline (Services), and a full-bleed band with only a sentence and a button (Products, solutions, product pages). The full-bleed bands ran straight into the dark footer, so the call to action and the footer read as one slab. | One closing panel on every page: dark with the brand line art, 16 px corners, inside the page grid, with white space before the footer. The heading (or, where there is none, the closing sentence as the title) on the left; the actions on the right from 1024 px, stacked full width on phones. The legacy band and the service-detail panel use the same panel. |
| Phone footer: the decorative line art ran through the link text (a magenta stroke across "Partners"). | No line art in the footer below 700 px; it stays on wider screens. |
| Header dropdowns and the phone drawer. | Checked; consistent, no change. |

The 320 px fit test caught one regression during the change (the "Get your free AI-readiness scan" label widening /en/cases by 20 px); panel buttons now wrap. `tests/e2e/system.spec.ts` also holds the closing panel (inside the grid, 16 px, at least 40 px before the footer) on eight templates.

## Round 4: articles and the homepage FAQ (same day)

Captured the article template (about 1,000 pages across three languages), the Knowledge Hub and the homepage below the hero.

| Finding (before) | Fix |
| --- | --- |
| Articles: some section headings printed as body text ("What Is an AI Agent?" two lines above a real heading): the WordPress export flattened them to paragraphs. | Promoted to headings at render (`isFlattenedHeading` in `lib/resources.ts`; the stored archive stays verbatim): a paragraph is a heading when the article has real headings, it is followed by body text or a list, and it reads as a title (≤ 80 characters, ≤ 12 words, Title Case, no sentence-ending punctuation but "?"). Every match was listed and read: 46 paragraphs in 31 of 344 English articles, all headings. The test holds the count and a set of non-headings. |
| Homepage: the review-process diagram (rebuilt in #62) sat between "Questions" and its questions. | Shown above the heading (CSS order; content order unchanged). |
| Article sidebar. | Checked: it already stays in view while reading; no change. |

## Round 5: tablets, tall windows and keyboard focus (same day)

Captured eight templates at 820 and 1024 px; measured the homepage hero at ten window shapes; tabbed through eight templates.

| Finding (before) | Fix |
| --- | --- |
| Homepage hero, tall windows: the Orb v2 plate covers the hero by its height, so on windows narrower than 4:3 it scaled up and its centred solid disk slid under the copy: 69 px at 1024×1366 (iPad Pro portrait), 24–37 px at 901×1000. The hero spec's one rule for v2 is that the copy does not cover the solid disk. | From 901 px on windows narrower than 4:3, the plate (poster and film together) is anchored at 40 % instead of 50 %. After: the copy clears the disk by 39–86 px at every tall and tablet size measured; windows wider than 4:3 (1280×800, 1440×900, 1920×1080 …) are unchanged. **Hero owner to confirm**: this changes the plate's position on tall windows only. |
| Tablet layouts (820, 1024) for home, products, a product page, a solution page, a service page, About, Platform, Contact. | Checked; split heroes stack below 1024, the label columns start at 1024, no overflow. No change. |
| Keyboard focus: every focusable element across eight templates (header, menus, cards, forms, FAQ, footer). | Checked: all 41 tab stops on the sampled pages change visibly on focus (the check flags every one when focus styles are stripped). No change. |

`tests/e2e/system.spec.ts` now also holds the hero clearance (≥ 16 px) at six window shapes in EN and 繁.

## Round 6: how the first screen arrives on a phone (same day)

Measured cold loads at 390 px with 4× CPU slowdown and a 1.6 Mbps, 150 ms link (median of three): largest paint (LCP), layout shift (CLS), bytes, with each shift traced to the elements that moved.

| Finding (before) | Fix |
| --- | --- |
| The headline block jumped 36 px when Roboto arrived (CLS 0.147 on Platform, 0.045 on Products, 0.044 on Services). The v5.2 font stacks named "Roboto" first: that matches the web font but skips next/font's metric-matched "roboto Fallback" (Arial with Roboto's metrics), so text was first set in Segoe UI or San Francisco and re-wrapped on the swap. | The stacks start with the next/font variable, which carries both names. With Arial-metric fallback emulated (this test machine has no Arial; Mac and Windows do): CLS 0 on Platform and Services, 0.012 on Products. |
| The banner art at the top of every product and solution page (and the readiness scan) was lazy-loaded, so the browser fetched it only after layout: LCP 1.52 s on /en/products/geo. | Eager (57 trees in three languages); React now also preloads it. LCP 0.65 s. |
| Everything else: LCP 0.6–0.8 s on Products, Platform, solution and Chinese pages; Services 1.4 s (its photograph, already eager and high priority, 37 KB). | No change. The Chinese pages carry about 550 KB of Noto Sans TC subsets; that is the existing font strategy and a separate decision. |

`tests/unit/first-screen-loading.test.ts` holds both: no page lazy-loads the image in its first section, and the v5.2 stacks start with the next/font variable.

## Round 7: forms, the closing contact line, section rhythm (same day)

Submitted the booking and scan forms empty and with a bad email (EN and 繁, 1440 and 390 px); measured the white space between sections on 13 templates; captured every closing panel.

| Finding (before) | Fix |
| --- | --- |
| Forms: after a failed submit only the field the browser's bubble pointed at looked different; the other empty required fields and the unticked consent looked untouched. | After a submit attempt (or once a field is left wrong) every failing field shows a red edge and red label, and an unticked required consent turns red (`:user-invalid`, so nothing is marked before the visitor acts). Optional fields stay neutral. The select menus now take the same magenta focus ring as the text fields. |
| Desktop forms: in the two-column grid the consents took the left cell and the buttons the right, so the required consent read after the submit button. | Consents and actions each span the row: consent first, then the buttons (as on phones). |
| The closing line "business@fimmick.com · fimmick.com" on 21 pages (home, hubs, 12 products, solutions; three languages) was plain text. | The address is a `mailto:` link with the same words, underlined on the dark panel. |
| Section rhythm: gaps between sections run about 128 px on the older templates (Platform, Industries, case studies) and 190–260 px on the v5.2 pages. | Checked; no change. The older templates are dense reference pages (tab lists, numbered rows) and read well at that spacing; widening them adds length, not clarity. |

**Product closing lines (approved and applied the same day):** the 12 product pages were the only pages whose closing panel had no sentence (just the button and the email line), so the page ended without saying what the call is for. Each now opens its panel with one line in the solution pages' pattern ("To discuss …, book a call." / 「如需商討…，歡迎預約諮詢。」), claiming nothing beyond the page's own hero; drafted in the content-fixes doc ("Product closing lines" tab), approved as written, Simplified by the site's converter. The panel takes the solution pages' layout: the sentence as its title, the button beside it from 1024 px. `product-longform-shape.test.ts` holds a sentence before the button on all 36 trees.

`tests/e2e/system.spec.ts` holds the form order and marking on /en/contact, /en/scan and /zh-hant/contact (it failed while the red edge was being out-ranked by an older rule), and the closing email link on four pages.

## Round 8: the pages outside the main menus (3 Dec)

Captured Partners, Seminars, the Knowledge Hub, Industries, Privacy and the 404 page at 1440 and 390 px.

| Finding (before) | Fix |
| --- | --- |
| Partners ended on a white outlined "Apply" box, the one page left that did not end on the closing panel. | The same dark panel (a form-less `.lead` with a button joins the panel's selector list): heading and sentence left, button right from 1024 px, stacked on phones. The first build showed it 558 px wide with its text one word per line (the `.lead` paragraph cap); it now spans the panel width. |
| Seminars (the AI Transformation Workshop): the hero copy took the left half and the right half of the first screen was empty. | The split hero the product and service pages use, with the workshop-wall photograph (the only workshop scene in the library; it also appears on Services). Eager and high priority, as the first photograph on the page. |
| Knowledge Hub, Industries, the 404 page. | Checked; no change. |
| Privacy: about 5,000 px of numbered sections in one column with the right half empty, and no way to see the sections or jump to one ("Your Rights", 7.6 "How to request deletion"). | A section index ("On this page" / 本頁內容), built at render from the existing headings (`lib/v52/pages/section-index.ts`; `legal.json` and its copy unchanged): beside the text and sticky from 1024 px, before section 1 on phones. Each heading gets an anchor from its number (`#s7-6`), the same in English and 繁, so a link to a section works in both. Approved 4 Dec; Terms (10 sections, `#s1`–`#s10`) and Cookies (6 sections, whose headings sit in a nested container) got the same index on 5 Dec. zh-Hans privacy still showed the older seven-section English policy from `content/legal.ts`, without section 7 (Meta Platform Data); it now shows the current English policy with the same index, as `/zh-hans/data-deletion` already did (`/privacy` left the preserved zh-Hans list in `lib/v52/routes.ts`). zh-Hans terms (9 old sections against 10) and cookies followed the same day, so every locale now renders `content/v52/pages/legal.json`; `content/legal.ts` is untouched and only supplies the policy ids. |

`tests/e2e/system.spec.ts` adds Partners (EN and 繁) to the closing-panel check, with a minimum width; it failed at 557 px with the old cap injected. It also holds the Privacy index (EN and 繁): 14 entries matching the headings, beside the text at 1440 px, a jump to 7.6 landing below the header, the index in view mid-page, and before section 1 on phones; `tests/unit/section-index.test.ts` holds the anchors and that the copy is unchanged.

## Verification

Production build; CP1 build-output and CP1b baseline (html and 404) gates; `npm test` (914 passed); Chromium Playwright 274 passed, 1 skipped, including the CSS budget, first-scroll drift and axe specs; after items 1 and 2, 275 passed with the new system spec, and every gate re-run. Screens checked in EN, 繁 and 简 at 1440 and 390 px.
