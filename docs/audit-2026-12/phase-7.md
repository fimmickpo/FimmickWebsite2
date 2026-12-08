# Site audit, phase 7 (8 Dec 2026)

Follows [phase-6.md](phase-6.md). This phase surveyed the production build as a whole: headers, scripts, styles, English speed, and the titles and descriptions of every page in the sitemap. It fixes one real search problem the survey found, and the site sweep now catches it.

No copy, figures, claims or names were added. No article text was changed; 23 records were relabelled with the language they are written in.

## 1. Chinese articles still published as English

**What the survey found.** 23 `/en/knowledge-hub/…` pages carried the Chinese title and description of their zh-hant twin. For example:
- `/en/knowledge-hub/crm-customer-data` had the same title and description as `/zh-hant/knowledge-hub/crm-customer-data`.
- Both pages were their own canonical and both were in the sitemap.
- The `/en` page was declared as the article's hreflang `en` and `x-default` version, but showed the Chinese article in the English site shell.

To a search engine, that is two pages competing for the same query, and the one offered to English readers is in Chinese.

**The cause.** Award pass 2 (8.1.1) moved 214 Chinese articles out of `/en`. Its rule (`scripts/migration/fix-article-languages.mjs`, and the same test in the converter) labelled an "en" record Chinese when its title, summary and body together were more than 30 % CJK.

23 records slipped under that line. Their title, summary and opening paragraph are Chinese. The body is short, though, and ends with the English "About FIMMICK" block, which pulled the whole text below 30 %:

| Record | CJK share, title + summary + body | CJK share, title + summary |
|---|---|---|
| `crm-customer-data` | 16 % | 63 % |
| `online-ads-how-to-find-the-best-ad-audience` | 17 % | 81 % |
| `recruitment-data` | 30 % | 79 % |
| `market-insights-social-media-usage-hong-kong-survey-2023` | 20 % | 85 % |

The 125 records then labelled English were sorted by Chinese characters against English words. Two kinds of record had more Chinese than expected but stay English:
- **English title and summary, mixed body:** `what-is-people-first-content` has an English title and summary over a body that opens in Chinese and continues in English.
- **English article about Chinese text:** `ai-free-poe-ai-chatbot-compare-facebook-ads-blog` compares chatbots' Cantonese ad copy and quotes it.

**The fix.**
- **The rule:** a record is Chinese when its whole text, *or its title and summary alone*, is more than 30 % CJK. The rule is changed in both the fix script and the converter.
- **The data:** the script was re-run. It marked 23 records `zh-hant` and created a zh-hant record for the five that had none. Those five already had a zh-hant page, built as a fallback from the same text. A second run changes nothing.
- **What follows from the existing code:**
  - `/en/knowledge-hub/<slug>` answers 308 → `/zh-hant/knowledge-hub/<slug>` (`lib/redirects.ts`, `next.config.ts`);
  - the page leaves the sitemap, the hreflang alternates, the English listings and the English feed;
  - the zh-hant page becomes the only version and keeps its own canonical.
- **English articles:** 102, down from 125. English Knowledge Hub list pages: 6, down from 7, so `/en/knowledge-hub/page/7` is gone.
- **English categories:** Career Tips, Instagram and Technology now have no English articles. Like the three found on 6 Dec, they say so on the English page, which leaves the sitemap and hreflang; their Chinese pages are unchanged.

**Tests updated to the new counts:**
- **Test of the rule:** `tests/unit/seo.test.ts` now checks every "en" record against the new rule.
- **Count tests:**
  - category URLs in the sitemap: 60, down from 63;
  - zh-hant article records: 357, up from 352;
  - empty English categories: six, up from three;
  - the resource-list floor.
- **Route fixture:** `scripts/v52/fixtures/expected-routes.json` was regenerated. It loses exactly the 23 article URLs and `/en/knowledge-hub/page/7`, and gains none.
- **Borrowed article body:** the archive duplicate `smb-what-is-tofu-mofu-bofu-sales-funnel-2` now borrows its original's body from the zh-hant record instead of the en record. The text is the same.

## 2. The site sweep checks titles and descriptions

`scripts/seo/site-sweep.mjs` now also fails a sitemap page when:
- its `<title>` or meta description is missing or empty;
- another sitemap page in the same locale has the same title or description;
- it is an English page whose title or description is more than 30 % CJK.

The same words in two locales are allowed: zh-Hant and zh-Hans titles often agree (管治, 洞察), and product names are not translated.

On the phase 6 build the new check failed on exactly the 23 pages in section 1:
- every description;
- 7 titles. The others mix Chinese with English names ("Facebook：…", "| FIMMICK"), enough to stay under 30 %. It found no duplicates within a locale.

## 3. Survey findings with no change

Measured on the phase 6 production build.

- **Response headers:** in order. They include:
  - HSTS, `nosniff` and `X-Frame-Options: DENY`;
  - a referrer policy and a permissions policy;
  - an enforced minimal CSP beside a fuller report-only CSP;
  - immutable caching on fonts and hashed chunks.
- **JavaScript:** about 180 KB per page, mostly React and the router.
  - The 112 KB polyfill chunk is `noModule`, so modern browsers skip it.
  - No page-specific bloat was found.
- **CSS:** each page ships 150–180 KB of CSS and uses 11–22 % of it. The largest chunk, the v52 page styles at 62 KB, is on every v52 page.
  - Its rules fall into about 160 small groups shared unevenly across templates. Splitting it per template is real work for a moderate gain, so it is listed below for a decision rather than done.
  - Only `cinematic.css`, `award-home.css` (neither imported) and part of `contact.css` are dead.
- **English speed, phone profile:** run with the machine's CPU at 64 % from other work.
  - `/en` TBT was 350 ms and `/en/services/seo-aeo` 312 ms, against a 300 ms budget. Every other English page was within budget.
  - **`/en`, frame attribution:** its time is the first style and layout pass (400–850 ms at 4× throttle) and hydration.
  - **SEO/AEO, frame attribution:** it also has a Roboto swap relayout of 215–276 ms.
  - **Previous runs:** both pages passed in phases 4–6, on a quieter machine. They are noted to re-measure, not changed.

## 4. Build and checks

- **Production build, type check and lint:** pass.
- **Unit tests:** 1,176 pass, 10 skipped.
- **Gates:** all ten from phase 6 pass, and so does `check-hans` (150 zh-Hans pages, no stray Traditional characters).
- **Two gate fixtures followed the relabelling.** Five relabelled articles had no zh-hant record before, so their zh-Hans pages were built from the "en" record. The exact baseline (`scripts/v52/fixtures/known-baseline.json`) and the body pins (`kh-fallback-provenance.json`) recorded that source.
  - **Baseline:** 30 rows (10 KHM, 20 OG) for those pages carried the annotation "Legacy en record is labelled contentLanguage=en but the title and summary are Chinese. /en is not verified English." That is the problem fixed here.
  - **What changed in those rows:** the source record (en → zh-hant), the canonical (`/en/…` → `/zh-hant/…`) and the annotation, now empty. The pinned values and their hashes are unchanged, since the zh-hant record has the same text. Owner and resolving checkpoint are kept on every row.
  - **Body pins:** the five name zh-hant as their source. The body hashes are unchanged.
  - **Checks on the new fields:** `assert-known-baseline` and `prove-cp1-gates --fixtures` validate them against the build, and both pass.
  - **Pin payload:** `generate-kh-hans-pins --check` passes; the authorized manifest was not touched.
- **On the running build:**
  - `/en/knowledge-hub/crm-customer-data`, `/knowledge-hub/recruitment-data` and the other relabelled URLs answer 308 → `/zh-hant/…`;
  - `/en/knowledge-hub/page/7` answers 308 → `/en/knowledge-hub`;
  - the relabelled `/en` URLs are absent from the sitemap, the English feed and `llms.txt`;
  - `/en/knowledge-hub/ai-free-poe-ai-chatbot-compare-facebook-ads-blog` is still an English page.
- **Site sweep, with the new checks:** 1,233 pages (1,254 before), no problems.
- **Speed:** not re-measured. Nothing a page loads changed; only which Knowledge Hub URLs exist.

## Still for the owner

Unchanged from phase 6:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- `font-display: optional`;
- whether to keep the inlined Noto faces.

New, from the survey:
- **Inlined CSS (`experimental.inlineCss`):** kept. It took LCP from 2.2 s to 1.0–1.3 s (R12).
  - **The cost:** Next.js also ships the same CSS in the page's RSC payload, so HTML is 415–475 KB raw (74–85 KB gzipped).
  - **When to revisit:** if Next.js stops duplicating it.
- **Splitting the 62 KB v52 page styles per template:** worth doing only if field data shows style and layout time on phones matters. `scripts/monitoring/rum-summary.mjs` after launch will tell.
