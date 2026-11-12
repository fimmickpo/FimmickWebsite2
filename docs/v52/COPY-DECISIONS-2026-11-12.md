# Copy decisions for the v5.2 site (12 Nov 2026)

Source: 9 Nov 2026 Content File, checked against main (132e6da). The shared decision sheet is the page linked in the PR; this file is the same content for the repo. Record decisions on the page (or as a PR comment). Decided rows go into one apply script and a pull request; nothing here changes the site.

## Decided on 12 Nov 2026 (shared decision sheet, Willy)

All 24 rows were decided. Applied by `scripts/v52/t1112-decisions-apply.mjs` (idempotent, `--check` runs in `tests/unit/t1112-decisions.test.ts`):

| Row | Decision | Applied |
|---|---|---|
| /zh-hant/products title | Keep site | no change |
| /products heading | Content File | H1 "Products built for each job." / 為每項工作而設的產品。 |
| /products/geo readiness disclaimer | Content File | **not applied:** the sheet paired it with the SEO note instead of the "What GEO / AI SEO measures" paragraph; asked again |
| /products/geo Fix Pack | Content File | FAQ answer replaced (EN). The 繁中 answer is unchanged: the Content File gives no 繁中 |
| /products/social-listening H1 | Content File | EN and 繁中 (the zh-Hans override already had it) |
| /solutions/management F01 | Content File | the F01 sentence added (EN, 繁中), as already published on /services |
| /seminars status | Content File | "No sessions are open for registration yet." / 現時未有可報名場次。 (also in `llms.txt`) |
| /seminars meta description | Content File | **not applied:** the Content File text is truncated (…) at source; the full text is needed |
| /zh-hant/scan label | Content File | 您如何得知我們？ |
| /scan partner checkbox | Keep site | no change |
| Footer services line | Content File | "(16 specialist services)" / （16 項專門服務） |
| /products/crm-ops WhatsApp (C11b) | Content File | sentence added (EN). No 繁中 in the Content File |
| /en/about typo | Fix | "partners, and" |
| 11 held items | Keep note for now | no change |

Second round (Willy, 12 Nov): **GEO readiness: keep the site's "What GEO / AI SEO measures" paragraph** (no change). **Seminars meta description: the page's own body sentences**, "Free, practical AI-search seminars will be published once dates, venue and format are confirmed. No sessions are open for registration yet." / 免費 AI 搜尋實務講座將於日期、地點及形式確認後公布。現時未有可報名場次。 (the zh-Hans page reuses the EN body, so its description and status line follow the EN wording).

Still open after this: a 繁中 line for the Fix Pack answer and the C11b sentence; zh-Hans for the /products heading (the override keeps its own approved line 先选定工作，我们提供合适的 AI 产品。) and the F01 sentence on the zh-Hans Management page (G6).

## Wording to decide（待決定的字眼）

The Content File and the site say different things. Pick one per row. A choice here changes nothing yet: decided rows go into one apply script and a pull request.

Options: Content File / Keep site / Other (see note).

| Where | Content File | Site now | Suggested | Why |
|---|---|---|---|---|
| /zh-hant/products · page title (line 204) | 產品——揀份工作，我們帶 AI 產品來｜FIMMICK | 產品——為贏得客戶的工作而設的 AI｜FIMMICK | Keep site | The Content File title is colloquial (揀、帶…來); its own voice rules ask for 繁中書面語. Its note also allows reusing the English heading. |
| /products · main heading (line 205) | Products built for each job.<br>為每項工作而設的產品。 | Pick the job. Choose the product.<br>先選定工作，再選擇產品。 | Keep site | The home page already uses the Content File line for its product section; the products page has its own heading. |
| /products/geo · readiness disclaimer (line 242) | Readiness is not the same as being mentioned. We do not guarantee rankings, citations or business results. | It does not guarantee any position in search results or in AI answers. | Content File | The Content File says the readiness disclaimer must appear. It gives no 繁中 version, so a 繁中 line is needed too (write it in the note). |
| /products/geo · Fix Pack (line 233) | Create a free GEO account to save your result and get a Fix Pack: llms.txt, a robots.txt patch and FAQ JSON-LD for your web team to review. Nothing changed without your web team applying it. | A set of files — llms.txt, a robots.txt patch and FAQ JSON-LD — for your web team to review and apply. | Content File | Same promise; the Content File version also says how to get the Fix Pack (a free GEO account). |
| /products/social-listening · H1 (line 273) | From public conversation to action.<br>由網上公開討論，到具體行動。 | Start with the question, then agree the sources.<br>先釐清問題，再商定來源。 | Content File | The Content File lists this as the H1 (marked 舊稿可留: the earlier draft may stay). The site carries a different heading. |
| /solutions/management · F01 neutral sentence (line 392) | Discuss the work, required inputs and review responsibilities with our team. The starting scope and relevant product requirements will be agreed before proceeding.<br>與我們的團隊商討工作、所需資料及審閱責任。開展前會先確認起步範圍與相關產品要求。 | (no equivalent sentence)<br>此為示意起點，並非客戶案例或固定套餐。開展前須確認工作、所需資料及審閱責任；產品供應與相關系統支援亦須確認。 | Content File | The Content File says to use this neutral sentence (t806 F01) for services versus subscription. |
| /seminars · status line (line 518) | No sessions are open for registration yet.<br>現時未有可報名場次。 | No sessions are open for registration.<br>未開放任何場次報名。 | Content File | Small wording difference in both languages. |
| /seminars · meta description (line 514) | Free, practical seminars on AI search are coming soon. … email business@fimmick.com.<br>免費 AI 搜尋實務講座即將公布……business@fimmick.com。 | Free seminars — Coming soon ｜ FIMMICK (repeats the title)<br>免費講座——即將公布｜FIMMICK（與標題相同） | Other (see note) | The Content File text is cut short (…) at source, so it cannot be applied verbatim. Write the full description in the note. |
| /zh-hant/scan · form label (line 499) | 您如何得知我們 | 您從何得知我們？ | Content File | Form labels are listed verbatim in the Content File. |
| /scan · partner checkbox label (line 500) | Partner referral<br>合作夥伴轉介 | Referred by partner<br>經合作夥伴轉介 | Keep site | The Content File's own scan rule tells visitors to tick 'Referred by partner', so the label matches that sentence. Changing the label means changing the rule sentence too. |
| Footer · services line (line 100) | Services → (16 specialist services)<br>服務 →（16 項專門服務） | 16 specialist services (see Services page).<br>16 項專門服務（見服務頁）。 | Content File | Minor format difference. |
| /products/crm-ops · WhatsApp supplement (C11b) (line 310) | WhatsApp inbox reporting and enquiry workflows, set up per client with our WhatsApp Business partner, so your team can see which enquiries remain open. | (not shown) | Keep site | The Content File marks this sentence as optional (可保留為補充，唔取代 4B). |

## A typo on the site（網站錯字）

Found while checking. The fix changes only a space.

Options: Fix / Leave.

| Where | Content File | Site now | Suggested | Why |
|---|---|---|---|---|
| /en/about · story paragraph (line 459) | … deliver them with partners, and keep your people in charge of every decision. | … deliver them with partners , and keep your people in charge of every decision. | Fix | A space before the comma, left where the 〔待確認：C15〕 marker was removed. |

## Held items (〔待確認〕)（待確認項目）

The site shows a 待確認 note or the neutral approved wording for each of these. Each one needs approved wording before the note can go.

Options: Wording in note / Keep note for now.

| Item | Site now | Why it is held |
|---|---|---|
| Home, About, Partners · partner delivery (C15) | Delivered with partners, with a 待確認 note | Partner terms and delivery wording are not confirmed. |
| AI Website · status tag | Live, with a qualifier 待確認 | The qualifier for the Live tag is not confirmed. |
| FIMMICK AI Platform · console scope | Platform description with a 待確認 note on console scope | What the platform console covers is not verified. |
| AI Ops / Property tools · new-client availability | Scope agreed separately | New-client arrangements are not confirmed. |
| AI Buyer OS, AI SME Solution, AI Creator Studio | Concept tag with 待確認 | Scope of the three Concept products is not confirmed. |
| AI CRM, scan form · PDPO wording (D8) | Consent lines as drafted, marked 待確認 | Final PDPO consent wording needs legal sign-off. |
| /scan · 45 / 30 / 25 point allocation | Allocation shown with a 待確認 note | The scoring split is not confirmed. |
| /scan · MK-03 'Unwired · static' (F02 sentence) | Preview notice with a 待確認 note | The F02 sentence for the unwired scan is held. |
| /seminars, home banner · dates, venue, format | Coming soon; dates 待確認 | No session details are confirmed. |
| /zh-hant/cookies · body | Official English body with a 待確認 note | The official Traditional Chinese Cookies body is not available yet. |
| zh-Hant and zh-Hans page titles and descriptions (D6) | Current translations, some marked | Metadata translations are not approved. |

## Already explained（無需處理）

- **/products/geo hero (line 224):** The Content File names "FIMMICK GEOAIMax OS"; the t979u brief bans AIMax names, so the site says "GEO / AI SEO".
- **Product name (lines 38, 145):** "AI website" in the Content File; the approved display name from #28 is "AI Website".
- **AI Website steps (line 255):** "Launch after sign-off" appears in running text; the step itself is labelled "Launch."
- **Brand short line (line 24):** 由 AI 準備，由您決定。 is marked for visual use only.
- **Solutions card (line 368):** （例：會計、法律、醫療） is a writer's note on the Professional services card; the site shows 專業服務.
- **Truncated fragments (lines 228, 514, 518):** Pieces of sentences cut short (…) in the Content File, or a missing full stop; the site carries the full sentence.
- **Banned terms:** "request a demo" appears only in the official Privacy body (unchanged by rule); "standard package" is the required FAQ question "Is this a standard package? No."
