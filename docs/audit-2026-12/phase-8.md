# Site audit, phase 8 (9 Dec 2026)

Follows [phase-7.md](phase-7.md). This phase checks the structured data (JSON-LD) on every sitemap page against what Google's rich-result checks ask of it. It fixes the invalid items it found, and the site sweep now checks them. It also settles the two English speed readings phase 7 left to re-measure.

No copy, figures, claims or names were added.

## 1. Structured data

**How it was checked.** All 1,233 sitemap pages of the production build. Every JSON-LD node, nested ones included, was tested against Google's required and recommended fields for its type:
- Article;
- Event;
- BreadcrumbList;
- FAQPage;
- VideoObject;
- SoftwareApplication;
- Organization.

**In order:**
- **Breadcrumbs:** 1,227. Positions are in sequence, and every item but the last carries a link.
- **FAQ pages:** 60, with 171 questions, each answered.
- **Articles:** 765, each with a headline, image, date, author and language. No headline exceeds 110 characters.
- **Videos:** 3, each with a name, thumbnail, upload date and description.
- **Organization:** one, with a logo.

### Fixed: an incomplete Event on 36 article pages

- **What was wrong:** the Knowledge Hub copies of past events (12 articles, three locales) pointed at the event like this:
  ```json
  "about": { "@type": "Event", "@id": ".../en/events/<id>#event", "name": "…" }
  ```
- **Why it fails:** the `@id` names the full Event node on the event's own page. Google reads each page on its own, though, so the typed stub counts as an Event of its own. It has no date, place or organizer, so it fails Google's Event checks.
- **The fix:** the reference is untyped, `{ "@id": …, "name": … }` (`components/ArticleView.tsx`). It still names the event page's Event node, and is no longer read as an incomplete event.

### Fixed: no image on the 24 event pages

- **What was wrong:** the Event node on the 24 event pages in the sitemap had everything Google requires but no image, which Google recommends.
- **The fix:** it now uses the page's own share card, `/<locale>/events/<id>/opengraph-image` (`app/[locale]/events/[slug]/page.tsx`). That card already exists and is the image the page gives social networks. It shows the event's title and date.

### Not changed: products as `SoftwareApplication`

- **What Google reports:** the 36 product pages (12 products, three locales) describe the product as a `SoftwareApplication`. Google's software-app check reports an item like this as invalid unless it has `offers` (a price), a review, or `aggregateRating`.
- **Why it stays:** the site states neither a price nor a rating, and making one up is not an option. The code leaves them out on purpose (`lib/v52/structured-data.ts`).
- **Effect:** the item is valid schema.org and still describes the product to search engines and AI assistants. It cannot earn the software rich result, and Search Console will list it as invalid for that feature.
- **Owner decision, listed below:** add a real price (or "free"), drop the type, or accept the report.

### The sweep now checks it

`scripts/seo/site-sweep.mjs` now walks every JSON-LD node, nested ones included. It fails a page whose:
- Event lacks a name, start date, location or image;
- Article lacks a headline, image or publication date.

An untyped `@id` reference is not checked as a node of its own.

On the phase 7 build this check failed on 60 nodes: the 36 article stubs and the 24 event pages. On this build it passes.

## 2. English speed, re-measured

Phase 7's survey ran with the machine's CPU at 64 % from other work. It put `/en` at 350 ms TBT and `/en/services/seo-aeo` at 312 ms, against a 300 ms budget.

Re-measured on this build, with the CPU at 22–26 %. Lab vitals, phone profile:

| Page | TBT, phase 7 survey (busy machine) | TBT now | LCP now |
|---|---|---|---|
| `/en` | 350 | 118 | 1,016 |
| `/en/services/seo-aeo` (5 runs) | 312 | 297 | 980 |
| `/en/services/seo-aeo` (9 runs) | – | 111 | 964 |
| `/en/services/crm-sales` (9 runs) | – | 94 | 928 |
| `/en/services/social-listening` (9 runs) | – | 181 | 972 |
| `/en/services/data-hub` (9 runs) | – | 96 | 920 |

TBT and LCP are in ms.

- All ten English template pages are within budget, and CLS is 0 everywhere.
- **SEO/AEO page:** its five-run median of 297 ms came from a few slow runs. Over nine runs it sits with the other service pages, so it is not a page-specific problem and nothing was changed.
- **Lesson:** a single five-run TBT median on this machine can swing by 150 ms or more. Repeat a page before acting on it.

To make that easier, `scripts/perf/template-vitals.mjs` takes `--paths`, which measures just the pages named:

    node scripts/perf/template-vitals.mjs --paths /en/services/seo-aeo,/en/services/crm-sales --runs 9

## 3. Build and checks

- **Production build, type check and lint:** pass.
- **Unit tests:** 1,176 pass, 10 skipped.
- **Gates:** all pass:
  - `assert-production-build`;
  - `assert-public-copy`;
  - `assert-cp1-build-output`;
  - `assert-known-baseline`;
  - `prove-cp1-gates --fixtures`;
  - `assert-kh-runtime-closure`;
  - `csp-meta --check`;
  - `build-hans-table --check`;
  - `build-noto-subset --check`;
  - `home-font-hints --check`;
  - `generate-kh-hans-pins --check`;
  - `check-hans`.
- **Site sweep, with the new structured-data check:** 1,233 pages, no problems.

## Still for the owner

Unchanged from phase 7:
- the product count;
- the NGO line;
- "Alert review";
- 掃描 / 體檢;
- the "Creator teams" and "New market" pages;
- `font-display: optional`;
- whether to keep the inlined Noto faces;
- the inlined CSS duplication;
- splitting the v52 page styles.

New:
- **Product schema:** give each product a real price (or mark it free) so its `SoftwareApplication` item qualifies for Google's software rich result. Otherwise, drop the type, or accept Search Console listing it as invalid for that feature. Nothing else depends on the choice.
