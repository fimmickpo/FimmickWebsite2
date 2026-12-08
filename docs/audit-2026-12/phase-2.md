# Site audit, phase 2 (8 Dec 2026)

Stacked on the phase 1 audit (`audit/world-class-2026-12`, [world-class-audit.md](world-class-audit.md)). Scope from the owner: reread the home, product, solution and service pages for content that is not ready or not written for customers; real-browser QA; SEO/GEO depth; a performance pass; a launch readiness kit. No figures, claims or names were added. Every change removes or corrects copy that was already published.

## 1. Copy reread: internal notes taken off public pages

Pages reread in all three languages: home, the three hubs, 12 product pages, 6 solution pages and 12 service pages.

Removed, because they were notes for staff rather than copy for buyers:

- **Naming rules for staff**, such as "Always use the full name…", "always called AI Ops", "official name remains…", "not a thirteenth product", and "official product or on-site service name".
- **Approval rules about the site itself**, such as "owner has approved them in writing" and "separately confirmed in writing".
- **Roadmap notes for features that are not offered**: every Online Pay-Now line, the home card sentence and its disclaimer.
- **Notes about search traffic and agency wording** on the service pages: "This page insists / refuses", "searches often…", "agency language", the "myths" sections, "how we land the work", and "product / website rail".
  - The heading "What this page refuses" is now "What the work is not".
- **Repeated or self-referential lines**, such as the strict-separation notes, repeated sign-off and "does not publish" lines, "Pulse samples", the heavy back-office lines on AI SME Solution, and two FAQ items about the hub's own wording.
- **Two legacy service labels**: "(Website / CMS)" is now "(AI Website / AI eCommerce Site)", and "(Customer Ops)" is now "(AI CRM)". Both match the current product names.

Kept on purpose, because tests lock them as product commitments:

- "verification mode" (AI Ad Copilot);
- "Meta remains analyse-only / no write-back";
- "AI is responsible for preparation; decision rights stay with your team."

The meta descriptions, `/llms.txt` lines and the zh-Hans conversion tables were updated to match. A new test (`tests/unit/editorial-notes.test.ts`, "carries no staff naming rules, roadmap notes or notes about search traffic") fails if any of these phrases comes back.

### Left for the owner

These need a business decision, not an edit:

1. **KOC service page**: its only related product is AI Content Studio. AI Creator Studio is missing from the legacy `content/products.ts` list.
2. **Product count**: the products hub says twelve products. WhatsApp AIGC exists outside the menu, so confirm the count stays at twelve.
3. **Solutions hub**: the "Creator teams" and "New market" cards have no landing page yet.
4. **The NGO line**: confirm it is still offered.
5. **zh-Hans wording**:
   - 睇楼预约 is a Cantonese phrase;
   - the conversion produces Hong Kong forms (帐户, 纪录) where mainland readers expect 账户 and 记录.
6. **Chinese product-context links**: they show English service names.
7. **掃描 vs 體檢**: the GEO scan is named both ways across pages.
8. **"Alert review"**: confirm this deliverable is offered as described.

## 2. Real-browser QA (local production build, Chromium)

| Check | Result |
|---|---|
| Playwright suite (291 tests) | 289 pass, 1 skipped. The one failure is `site.spec` "key pages … canonical", which expects a review build's `noindex` header; it passes on a review build. A stale test (zh-Hans privacy headings) was fixed. |
| axe on 318 pages (`scripts/a11y/axe-all-pages.mjs`) | 0 violations |
| Keyboard sweep, new (`scripts/a11y/keyboard-sweep.mjs`): 108 home, product, solution and service pages, 40 Tab stops each, plus the menu at 390 px | Skip link first, focus moves into `<main>`, every stop on screen with a focus ring, no trap, and Enter and Escape on the menu button work. One fix: the skip link was absolute-positioned, so on a scrolled page it appeared above the viewport; it is now `position: fixed`. |
| Overflow, console and links (`scripts/qa-sweep.mjs`): 447 pages at 360 and 720 px | no overflow, no console errors, 0 broken internal links out of 1,534 |

## 3. SEO and GEO

- **Breadcrumbs**: the last crumb is now the page name, without the "| FIMMICK" suffix or the " — subtitle" tail.
- **Service JSON-LD on the zh-Hans legacy service pages**: these pages had only a breadcrumb; they now carry a `Service` node, like the other locales.
- **Product line-up on the Organization node** (every page): `hasOfferCatalog` lists the twelve products in the products hub's order, with each locale's names and URLs. This is the same list as the hub's `ItemList` and `/llms.txt`, so answer engines read one consistent line-up.
- **Sitemap `lastmod`**: the 32 pages whose published copy changed in this phase are dated 8 Dec 2026. Refresh dates only ever move a page's date forward.
- **`/llms.txt`**: the AI SME Solution line now matches the page.

## 4. Performance (lab)

`scripts/perf/template-vitals.mjs` loads one page per template in each language on a mid-range phone profile: 390 px wide, 4× CPU slowdown, 1.6 Mbps and 150 ms RTT, cold cache, median of 3 runs. It uses Playwright's Chromium only, with nothing downloaded.

| Template | EN LCP / TBT | 繁 LCP / TBT | 简 LCP / TBT |
|---|---|---|---|
| Home | 1,056 / 148 | 1,328 / **526** | 1,408 / 98 |
| Products hub | 976 / 264 | 1,532 / **451** | 1,224 / 104 |
| Product (GEO) | 952 / 145 | 1,976 / 136 | 1,336 / 129 |
| Solutions hub | 876 / 105 | 1,344 / **353** | 1,060 / 98 |
| Solution | 912 / 112 | 1,412 / 86 | 1,668 / 118 |
| Services hub | 1,504 / 92 | 1,608 / **453** | 1,508 / 103 |
| Service (SEO/AEO) | 964 / **388** | 1,700 / 190 | 1,556 / **318** |
| Case | 808 / 140 | 1,140 / 141 | 920 / 109 |
| Knowledge Hub | 884 / 139 | 1,616 / 95 | 1,636 / 113 |
| Contact | 888 / 131 | 1,140 / 144 | 792 / 90 |

All times are in ms. CLS is 0 on every page, apart from 0.002 on the zh-Hant service page.

- **LCP**: within the 2.5 s budget everywhere.
- **TBT**: over the 300 ms budget (bold) on 6 of 30 pages.
- **Traditional Chinese pages**:
  - They transfer about 500 KB more than English: 810–860 KB against 300–340 KB on the same templates. That is the Noto Sans TC web font.
  - Their extra blocking time was put down here to parsing that font. The phase 3 follow-up found otherwise: it is a whole-page restyle when the asynchronously loaded Noto stylesheet is applied, and no font change fixed it reliably in the lab. See [phase-3.md](phase-3.md), section 4.
- **Service pages**: the extra time comes from the larger service-page bundle (198 KB of JS against 177–181 KB elsewhere).
- **Noise**: lab TBT on a 4× slowdown varies by about ±100 ms between runs, so treat a single page's number as indicative.

## 5. Launch readiness kit

- [`docs/launch/RUNBOOK.md`](../launch/RUNBOOK.md): the pre-launch items and owners, the launch steps, and rollback.
- [`docs/launch/SMOKE-CHECKLIST.md`](../launch/SMOKE-CHECKLIST.md): the by-hand checks in a real browser after cutover.
- `scripts/launch/verify-production.mjs`: 120 HTTP checks of a running deployment. It passes 120 of 120 on the local production build, with `--sitemap-line=optional`, because the `Sitemap:` line in `robots.txt` (R1) is still pending.

## 6. Build and gates

Production build (`SITE_ENV=production`) plus the post-build steps, then:

- `assert-production-build` (1,406 pages indexable);
- `assert-public-copy` (no markers on 1,403 pages);
- `assert-cp1-build-output`;
- `assert-known-baseline --part=html`;
- `prove-cp1-gates --fixtures`;
- `assert-kh-runtime-closure`;
- `csp-meta --check`.

All passed. Unit tests: 1,159 pass. The 5 failures are the known Windows-only ones: fonts, locale-html-artifacts ×3, and postbuild-adapter-layout. They pass on Linux CI.

Five post-build scripts used a `file://${argv[1]}` main check, which never matches on Windows, so they silently did nothing there. They now use `pathToFileURL`. This was the cause of the local CSP and font e2e failures.
