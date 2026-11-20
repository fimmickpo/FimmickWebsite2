# FIMMICK design direction

## Follow one piece of work

A visitor arrives with a job to do. Follow a draft from research to a proposed post, then leave space for the person who decides whether it goes out. The existing One Circle hero introduces that idea in a single frame. The AI Platform page gives the circle a destination in the reader’s own workflow. A case then explains whose work changed and how the team knows.

The home headline, existing film, first-frame CTA and approved product vocabulary anchor the direction. A short accent at navigation time supplies the transition. The page renders its heading and links immediately. The product story uses its existing localized list. Each stage remains readable without JavaScript, animation or a fine pointer.

## Type, colour and layout

| Role | Setting | Use |
|---|---|---|
| Hero | Existing responsive C2 scale and art direction | Preserve the two-line English headline, CJK spacing and visible CTA on a 320 px screen. |
| Section display | `clamp(2rem, 1.25rem + 3vw, 4rem)`, weight 700–800 | A single section question or proposition. Balance short lines. Allow Chinese characters to wrap naturally. |
| Section title | `clamp(1.375rem, 1.1rem + 1vw, 2rem)` | Research, draft, decide and case section labels. |
| Body | 1rem–1.0625rem, Latin line height 1.6–1.7, Chinese 1.75–1.85 | Cap English prose at about 65 characters and Chinese at about 36 ideographs per line. Keep table and diagram widths independent. |
| Colour | Ink `#343434`, paper `#fff`, surface `#f5f5f4`, actionable magenta `#c4007a`, decision green `#8bc540` | Use dark ink on green. Pair each coloured marker with existing text or a shape change. |
| Grid | Desktop editorial label column and flexible reading column, 20–40 px fluid page inset | At narrow widths put labels above text. Allow the content to determine row height at high zoom. |

Use the existing self-hosted Roboto and Noto assets. Author v52 adjustments in application CSS. The scoped public sheet is generated from the historical draft and has its own token definitions, so confirm computed styles on both v52 and retained pages. The case templates need both the EN/Hant section layout and the Simplified `.tess-body` layout.

## Signature and motion

The hero resolves into one circle. On `/products/aip`, three points along a vertical line mark research, draft and decision. The line advances with reading progress. The final point is the team’s decision, with a distinct shape and the existing explicit label. The browser retains native scrolling, anchors, Find, print and keyboard navigation. On a phone, stages stack; at desktop size there is room for a larger label and a narrower description.

Use approximately 160–180 ms for hover feedback and 320–420 ms for a route entry. Aim for a 16.7 ms frame budget on a 60 Hz display. Animate transforms and opacity on small elements. Avoid main-thread scroll polling or whole-screen crossfades. Cross-document View Transitions can carry a small header accent where supported. The static composition is complete in reduced-motion and unsupported browsers. Pointer feedback acts on the decoration inside a CTA while its click target and focus outline stay fixed.

## Page decisions

| Page | Visitor task | Direction and acceptance |
|---|---|---|
| Home | Identify the offer and choose a job | Keep the call and scan visible immediately. Use the first editorial spread to distinguish the three jobs. Check both Chinese homepages at 390 px and focus order through the drawer. |
| Platform | Understand how approval works | Distinguish `/platform` architecture from `/products/aip` product storytelling. Keep the architecture links and assign the scroll sequence to the product page. |
| Products | Find a product by task | Keep the approved group order and the anchored Studio section. Use consistent reading widths for features and a distinct interaction for actionable links. |
| Solutions | Assess fit for an industry or team | Keep the two entry groups and their existing destination labels. Let each scenario name a concrete decision before the enquiry link. |
| Industries | Find the applicable sector | Retain the server-rendered sector journeys, links and responsive examples. Give the legacy section the same typography roles as the adjacent v52 entry. |
| Cases | Evaluate proof | Keep client, challenge, work and outcome in reading order. Put the publication basis near the opening. Render both property engagements as distinct paragraphs. Use only verified figures with scope and dates. |
| Resources | Find a reusable item | Keep URL-driven filters, existing PDFs, film posters and accessible playback. Reserve imagery for the resource itself. Verify navigation back to filtered results. |
| Contact | Start a conversation | Keep email and telephone operable, the 20-minute consultation wording and confirmation boundary. The scan is a separate service with an unresolved backend. Verify each action and its focus appearance in all locales. |

## Delivery and evidence

Six reviewable changes cover the reading grid, entry and hero behaviour, product story, detail templates, pointer feedback and media delivery. Each comparison uses the immediate parent, equivalent viewport and motion preference, and a cold mobile Lighthouse run. CI supplies the production/review builds, exact inventories, locale 404 probes, negative proofs and full browser matrix. Record the raw SEO score on review and the indexable score on a private loopback build. Report lab interaction latency separately from field p75 INP.

On 20 November 2026 (Hong Kong time), the owner identified Fimmick AISO as the source for the AI GEO product. The English and Traditional Chinese sample reports show four check outcomes and a prioritized fixes section. The methodology describes how collection mode affects comparisons. The three localized GEO / AI SEO pages explain those points before the existing consultation CTA. The source material supplies no measured customer outcome for this change. [English report](https://aiso-kappa.vercel.app/en/sample-report) · [Traditional Chinese report](https://aiso-kappa.vercel.app/zh-HK/sample-report) · [Methodology](https://aiso-kappa.vercel.app/en/methodology) · [Content PR](https://github.com/fimmickpo/FimmickWebsite2/pull/42)
