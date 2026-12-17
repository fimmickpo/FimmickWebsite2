# Site audit, 8 Dec 2026 (base `ce3574a`)

What was checked, what this branch changes, and what is left for an owner decision. No copy, figure,
client name, date or claim was written: every sentence the branch publishes already appears on the
page it describes, or in the current English policy.

## Method

A production build (`SITE_ENV=production`) of `main` at `ce3574a`, read page by page from
`.next/server/app` (1,406 prerendered locale pages), plus the on-demand routes (`/llms.txt`,
`/llms-full.txt`, `/sitemap.xml`, `/robots.txt`, Knowledge Hub category and list pages) on `next start`.
For each page: title, meta description, canonical, hreflang set (incl. `x-default`), Open Graph image,
H1 count, JSON-LD (parsed, typed), image `alt`, internal link targets, and visible text for internal
working markers.

## Baseline result

| Area | Result on `ce3574a` |
|---|---|
| Titles, canonicals, hreflang + `x-default`, OG image | Present on all 1,406 pages; titles fit 65 characters |
| H1 | Exactly one on every page |
| Structured data | Every page: Organization + WebSite; 1,403 BreadcrumbList; Article ×842, CollectionPage ×141, Service ×97, Event ×72, FAQPage ×60, SoftwareApplication ×36, plus About/Contact/Person/VideoObject. All parse |
| Images | No `<img>` without `alt` |
| Crawl policy | `robots.txt` allows search and AI crawlers, disallows `/api/`; `llms.txt` and `llms-full.txt` are served and built from page metadata |
| **Internal markers** | **2 pages failed:** `/zh-hant/privacy` and `/zh-hant/data-deletion` showed 11 sentences that call policy points "待確認" (Meta data retention, storage location and provider, deletion timing, what a request must include). The English policy states each of these. The CI public-notes allowlist kept them as a locked legal body |
| Meta descriptions | 290 pages under 45 CJK / 70 Latin characters, mostly zh case studies, AI-transformation workstreams, functions, industries and ecosystem pages, whose description was one clause |
| Language links | Chinese Knowledge Hub list pages 8–20 linked "EN" to English page numbers that do not exist and answer 308 |

## Changes on this branch

1. **No draft markers on published pages; current Traditional policy.** The 11 outdated zh-Hant lines in
   `/zh-hant/privacy` and `/zh-hant/data-deletion` are retranslated from the current English policy
   (sharing with Supabase, Vercel and OpenRouter; storage in Singapore; retention; 7-day backups;
   30-day deletion; what a request should include; the business_management scope). Every other line
   already matched the English and keeps its wording; a test holds the two bodies to the same elements and
   links. "Access token" is 存取令牌, whose characters the site's Noto subset already covers.
   `SUPERSEDED_LEGAL` (`lib/v52/pages/legal.ts`) stays as the fallback for a locale body that falls behind
   the English one; it is empty. `/zh-hans/privacy` and `/zh-hans/data-deletion` are converted from the
   new Traditional text with `lib/hans` (body, title, description), as terms and cookies were on 6 Dec.
   Twelve allowlist rows leave `scripts/v52/fixtures/public-notes-allowlist.json` (the eleven zh-Hant 待確認
   rows and the English row on `/zh-hans/privacy`; `NOTE_OCCURRENCES` 14 → 2).
2. **Release gate.** `scripts/content/assert-public-copy.mjs` fails the build check when any published page
   (visible text, title, description or social tags) shows 待確認 / 待确认, TBC, TBD, TODO, FIXME,
   "image TBD", "Pending confirmation", lorem ipsum, "INTERNAL DRAFT", ledger message ids or 〔…〕 notes.
   It runs in CI after the indexability check.
3. **Fuller meta descriptions.** `describeWith` (`lib/seo.ts`) appends a sentence the page already shows
   when the description is thin: case studies add the outcome, workstreams the answer, functions the
   problem, industries the output, ecosystem pages the "why". An explicit `seoDescription` is never
   touched, and `fitDescription` still keeps whole sentences within 155 characters. The page's WebPage
   JSON-LD uses the same text. A second pass took the thin descriptions in the build from 64 to 17:
   - products add "who it is for", platform capabilities their principle, governance its first
     principle, the guides and videos pages their first guide or video summary;
   - Knowledge Hub articles (`articleDescription` in `lib/resources.ts`) add their first opening paragraph
     that is a full sentence and does not repeat the summary, without markup, in the page's own language.
     At the site owner's request (8 Dec 2026), a sentence with a number is left out of the description,
     from the summary and from the paragraphs (`withoutNumberSentences`): a percentage, a money amount, a
     quantity, a multiple, a survey or average figure, a year, or a count ("5 大", "三個秘訣", "Top 10").
     Digits inside a name (iOS 14, GA4, B2B, O2O, Web3) and durations (5 分鐘) are not numbers here. The
     description then reads on through the first 8 paragraphs until it is long enough, and a sentence the
     summary already has is not repeated. On a Simplified page that shows a Traditional article, those
     sentences are converted with the site table plus a server-only table of the archive's other
     characters (`lib/hans-archive-table.ts`, generated by `npm run i18n:hans`; meta tags are not drawn
     with the web font, so the font subset check leaves it out). The article page still shows the summary
     and body in full. The 36 zh-Hans descriptions set by authorized pins named a year or a count too; at
     the owner's request their 108 description pins (meta, og and twitter) were edited by deletion only:
     the year or count and the words that depend on it were removed, and nothing was added (each new text
     is checked to be a subsequence of the old one). The new texts, by route, are in
     `kh-hans-pin-edits-2026-12-08.json` beside this report; the manifest hash is now `3e241685…`. In the
     build no Knowledge Hub description is empty, repeats a sentence or has a number. For the 2 zh-Hans Instagram hashtag articles, whose
     description is a pin, the site owner asked on 8 Dec 2026 for the figure to go: in the pins KHT-192/195/199
     and KHT-202/205/209 the clause with the figure and its caveat were deleted, with no words added
     ("2021年的文章，围绕当时的热门 IG 标签及挑选方法展开介绍。" and "2022年的文章，讨论热门 Reels 主题标签及挑选思路。").
     Their `newHash` values, the manifest binding (`KH_MANIFEST_SHA256`, now `9dc0e581…`) and the generated
     payload were updated together; `generate-kh-hans-pins --check` and the CP1 gate fixtures pass.
     The Article JSON-LD uses the same text. zh-Hans fallback pages keep their summary: their body is the
     Traditional source, shown as is, and the CP1b pins check their metadata;
   - catalog pages seminars, KOC community (zh-Hant), content production and website operations get
     zh-Hant/zh-Hans entries in `content/v52/meta-descriptions.json` made of sentences from their own page.
     The table may now extend a Chinese description under 45 characters as well as replace a weak one.
4. **Data-deletion closing line.** "The Privacy Policy explains … which points remain unconfirmed" was left
   from the draft; the policy now confirms each point. In all three languages it now names what the policy
   covers: what FIMMICK receives from Meta, how it is used, where it is stored and how long it is kept
   (sections 7.1–7.5).
5. **Case studies in `llms.txt`.** The 21 `/case-studies/*` pages (in the sitemap, linked from `/cases`)
   are listed under "Case studies" with the title and description each page publishes. The rule in
   `tests/unit/t979u.test.ts` now bans only the old hub URL `/case-studies`, which redirects to `/cases`.
6. **Language links.** A Knowledge Hub list page the other locale does not have links to that locale's hub
   (server `lib/locale-switch-targets.ts`, client `ChromeBehavior.tsx`, and the post-build stamp
   `scripts/v52/locale-html-artifacts.mjs`, which the CP1 nav gate shares), so no header link answers 308.

## Left for an owner decision (not done: needs approved copy, assets or a policy call)

- **Legal review of the zh-Hant translation** (and the zh-Hans conversion) of the privacy and data-deletion
  policies, and of the reworded closing line of the data-deletion page (below).
- **Review of the 38 edited zh-Hans description pins** (36 here plus the 2 Instagram ones before) and the
  new manifest hash, since the pin manifest is an approval record. Without the year, "当时" in some of them
  ("反映当时的营销环境") no longer names a date; the instagram-2022 description is now 23 characters.
- **Remaining thin descriptions** (17, all Chinese, 27–44 characters): `/cases`, `/contact`, `/industries`
  and `/resources` in both scripts have no further page sentence that fits a snippet (the extra `/cases`
  line sits in the archive list, outside the body the copy test checks); `/geo/methodology` is a noindex
  draft; one zh-Hant seminar article opens with dates and a repeat of its summary; and 7 zh-Hans fallback
  articles show the Traditional body, so a Simplified extension would be text the page does not show.
  These need approved copy.
- **New content and visual changes.** Further pages, FAQs, client names, figures or photography need
  approved source material; this pass added none. Design was reviewed for regressions only.

## Verification

`next build` (production) and the CI chain (`stamp-locale-hrefs`, `csp-meta`, `home-font-hints`), then:
`assert-production-build`, `assert-public-copy` (new), `csp-meta --check`, `home-font-hints --check`,
`assert-cp1-build-output --checks=nav,notes,routes`, `assert-known-baseline --part=html`, `tsc`, `eslint`
and `vitest`. On the Windows machine used, the same 8 tests in three suites fail with and without this
branch, for local reasons: `fs.symlinkSync` `EPERM` in `locale-html-artifacts`, the adapter layout in
`postbuild-adapter-layout`, the hero font path in `fonts`. CI on Linux runs them. `assert-known-baseline`
and the `routes` check were run with a local fix for their Windows path handling, not committed.

## Track 1 follow-up (17 Dec 2026)

T1.1 self-hosted Noto Sans SC, T1.2 approved glossary and metadata edits, T1.3a truthful loop captions and
T1.4's Ad Copilot hero correction shipped in `main` at `82c26e4`. Remaining copy, film, product-capture and
case-photo decisions are recorded in the [T1.5 regression and release record](../track-1/T1.5-regression-and-release.md).
