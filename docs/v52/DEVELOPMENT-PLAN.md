# FIMMICK website: development plan after the t979u batch

**Written 11 Nov 2026**, on the branch of [#29](https://github.com/fimmickpo/FimmickWebsite2/pull/29) (based on `main` @ `7d45188`). This plan covers everything after #29: what is left before go-live, what each workstream needs, who unblocks it, and how to do the work in this repo. Go-live steps themselves are in [`docs/redesign/release-runbook.md`](../redesign/release-runbook.md) (decisions G1–G10).

## 摘要（給 Willy）

網站程式碼已可供審閱，但未上線。上線前餘下的工作，大部分要先取得批核，工程上沒有未完成的阻礙。

**要您決定或批核：**
- www 切換及開放索引（G1、G2）
- 產品圖片（G3）
- 待確認的文案（G4）
- 繁中法律文本（G5）
- 簡中全站審閱（G6）

**工程方面可以即時做：**
- 修復 CI 安裝瀏覽器時卡住的問題（E1，已獲您批准並完成）
- 把分析的主要轉換事件由已移除的表格改為電郵點擊（E2）
- 清理已不再使用的舊程式碼（E3）

講座頁維持現狀：工作坊及培訓連結一律指向講座頁（11 月 11 日已確認）。

## 1. Sources and precedence

When sources disagree, the higher one wins (t979u brief §7):

1. Willy's latest explicit approval (for example t981u product names and groups, the 11 Nov Seminars decisions).
2. t806s3866, t839, t844, t800 decisions and fragments.
3. The 9 Nov Content File (`02-CONTENT-FILE.md`). It is the **only** source of public strings; copy it verbatim.
4. Older HANDOFF-SPEC and planning memos.

A string marked 〔待確認〕 stays marked, or is left out. Nobody fills it in.

## 2. Where things are

| Area | State |
|---|---|
| Information architecture | Five-item nav; twelve products in six groups with status tags; D13 routes live (old slugs 308 in one hop); `/events` archive and `/platform` pages kept outside the nav |
| Copy | Matches the Content File's explicit strings in EN and 繁中, except the items listed in G4, G6 and §4.2 |
| Contact | **Changed 21 Nov 2026 (audit fix 2):** every "Book a 20-minute call" button goes to the on-site request form at `/<locale>/contact#book` (`lib/v52/booking.ts`, `POST /api/contact`, same `LEAD_WEBHOOK_URL` as the scan form). The address stays as a mailto link on the contact page and in the footer. Still no Calendly or other third-party widget |
| Quality gates | CI runs typecheck, lint, unit tests, production and review builds with exact baselines, zh-Hans check, Playwright (5 projects incl. axe), Lighthouse floor, locale 404 |
| Link health | 0 internal links to a 404; canonicals, hreflang and sitemap all resolve (#29 audit) |
| Not done | Go-live (www / DNS / indexing), images, held copy, Simplified review, legal ZH; listed below |

## 3. Workstreams

Size: **S** under a day, **M** a few days, **L** a week or more. "Owner" is who unblocks it; engineering does the build once it is unblocked.

### A. Go-live (owner: Willy)

| ID | Item | Unblocked by | Acceptance |
|---|---|---|---|
| A1 | Move `www.fimmick.com` and `fimmick.com` to project `fimmick-website2`, or point the old project at this repo (G1) | Willy, with the owner of the old Vercel project | Runbook procedure steps 1–7 pass on the production URL |
| A2 | Set `SITE_ENV=production` and the GTM ID for the production scope only (G2) | Willy | `assert-production-build` passes on the deployed build; no `X-Robots-Tag`; GTM fires once |
| A3 | Search Console: submit the sitemap; watch 404s and redirects for two weeks | Willy (account access) | No unexpected 404s from old www URLs |

### B. Content approvals (owners: Willy, Fiona, Sophie, legal, Tess)

Each item needs an approved string or asset before engineering touches it. Once approved, the change goes through §5.1.

| ID | Item | Pages | Owner | Size once approved |
|---|---|---|---|---|
| B1 | Approved images or captions for the "image TBD" slots (G3). **Interim, decided 24 Nov 2026:** the boxes show the labelled illustrative photographs (`photo-<id>` slots, `components/v52/pages/SlotPhoto.tsx`); swap a slot name to place an approved image | 47 page views: `/services`, `/solutions`, `/solutions/{property,management}`, three locales | Willy / design | M (assets, crops, alt text in three languages) |
| B2 | MK-03 scan "Unwired · static": the F02 sentence and mailto wording | `/en/scan` | Fiona | S |
| B3 | D8 PDPO wording | AI CRM page, two annotations | Legal | S |
| B4 | D6 metadata translations (zh-Hant and zh-Hans titles and descriptions) | about 20 pages | Fiona / Tess | M (also shrinks the zh-Hans metadata allowlist) |
| B5 | Held qualifiers: AI Website "Live" qualifier, AI Ops new-client availability, platform console scope, C15 partner wording, scan 45/30/25 allocation, Concept product scope | Products, home, scan, partners | Willy / Sophie / Fiona | S each |
| B6 | Official Traditional Chinese Cookies body; Privacy and Data Deletion EN↔ZH consistency (G5) | legal pages | Legal | S (paste official text verbatim; never translate) |
| B7 | Footer group entity links; whether to keep the public phone number (G8) | footer, about | Willy | S |
| B8 | Hero secondary CTA: `/scan` or `#scan` (G10) | home hero | Willy | S (the hero is locked; change only the link target) |
| B9 | `/events` → `/seminars`, and `/platform`, `/platform/pricing` (G7) | routes | Willy | S (redirect table + fixtures) |

### C. Product depth (after B, and only with approved copy)

The brief allows studying the product reference sites for what each product does and how its UI looks, never for names, data or screenshots on the public site.

| ID | Item | Today | Needs |
|---|---|---|---|
| C1 | AI Ad Copilot and AI Content Calendar pages | Anchors on `/products` (as the Content File specifies) | Approved page copy; then a page per product with the same structure as `/products/crm-ops` |
| C2 | Product interface illustrations, labelled "Sample" | No product visuals beyond icons | Approved, anonymised mock-ups per product, with no real client data or numbers |
| C3 | GEO account and Fix Pack deep link (Content File pending #1) | Scan page explains the free account; no link | The account URL and approved wording |
| C4 | Scan backend | **Decided 21 Nov 2026: connected.** The scan-call request form on `/scan` posts to `/api/scan` (`lib/v52/scan-form.ts` wires the approved static draft at render time; `lib/lead.ts` validates), which forwards to `LEAD_WEBHOOK_URL` (release runbook). The URL scan widget at the top of `/scan` and the GEO account link stay unwired. **Superseded 17 Dec 2026 (Phase 2A):** `/scan` now runs the free, stateless GEO scan via `POST /api/geo-scan`; `/api/scan` stays the consultation form and the GEO account link remains unwired | `LEAD_WEBHOOK_URL` for the production scope; `OPENROUTER_API_KEY` for the full 20 checks; copy approval for the scan strings (see `docs/launch/LAUNCH-CHECKLIST.md`); PDPO consent wording (D8) still needs legal sign-off |
| C5 | Concept products (AI Buyer OS, AI SME Solution, AI Creator Studio) | Concept cards | A launch decision per product; never relabel without one |
| C6 | Further product reference sites | Five listed in the brief | Willy to supply; do not search for or guess others |

### D. Simplified Chinese (owner: Tess / a native reviewer)

| ID | Item | Today |
|---|---|---|
| D1 | Solutions and Services menu labels, the platform menu description, "16 specialist services", the copyright line | English (no approved Simplified source) |
| D2 | Page bodies: `/solutions/management`, `/seminars`, `/data-deletion`, service detail pages, legal pages | English body or the preserved earlier page |
| D3 | Document titles that are still Traditional (for example `/zh-hans`) | Traditional, allowlisted |
| D4 | Whole-site native review (Content File pending #12; runbook B3 of 8 Oct) | Machine conversion plus a glossary |

Process: approved Tess files or t839 fragments go into the catalog through an apply script; then `npm run i18n:hans` and `npm run test:i18n`. **Never** run OpenCC or `convert.py` to write a missing page.

### E. Engineering (no approval needed except where marked)

| ID | Item | Why | Size |
|---|---|---|---|
| E1 | **Done (#29, `eff84e4`, approved by Willy 11 Nov).** "Install browsers" hung because every package from `azure.archive.ubuntu.com` timed out. CI now points apt at `archive.ubuntu.com` with retries and a 15 s timeout, and the install step has its own 15-minute limit. The first run after the change passed every step in about 12 minutes ([43064434621](https://github.com/fimmickpo/FimmickWebsite2/actions/runs/43064434621)). If the main archive ever fails too, move the job into the Playwright image (`mcr.microsoft.com/playwright:v1.63.0-noble`). | No PR could show green Playwright and Lighthouse | — |
| E2 | **Done (this PR).** `docs/analytics.md` now makes the email click the conversion (`outbound_clicked`, `kind: email`, sent to GA4 as `contact_email_clicked`), and the tracker reports `header`, `hero`, `sticky_bar`, `closing_band` and `footer` placements, each covered in `tests/e2e/analytics.spec.ts`. Was: **Analytics: the key event no longer exists.** `docs/analytics.md` names `enquiry_accepted` (the old form) as the conversion. Every CTA is now a mailto link, tracked as `outbound_clicked` with `kind: email`. Update the doc and the GTM setup so the email click is the key event, and add a `placement` check for the header, hero and sticky-bar CTAs. | Otherwise go-live has no conversion signal | S |
| E3 | **Done (this PR).** Removed every file nothing in the app imports (the old header, footer, enquiry form and endpoint, home sections, hub filters, `content/nav.ts`) with the tests that only covered them. Was: **Remove unused code.** Nothing renders `components/shell/SiteHeader.tsx`, `SiteFooter.tsx`, `components/forms/ContactForm.tsx` or `components/home/sections.tsx`; nothing posts to `app/api/enquiries`. `content/nav.ts` pillars are used only by the unused footer and a contract test. Remove them with their tests (`tests/unit/footer.test.ts`, `tests/unit/enquiries.test.ts`, the API case in `tests/e2e/site.spec.ts`) and the analytics rows that refer to the form. | Smaller surface; old names and links cannot resurface | M |
| E4 | **The table is done (this PR):** `scripts/v52/content-file-map.json` maps each Content File section to its catalog pages, and `scripts/v52/content-file-check.mjs` reports which public strings the site carries (or, with `--against`, what a new version changes). The first run, on the 9 Nov Content File, is `docs/v52/CONTENT-FILE-CHECK-2026-11-09.md`: 354 of 385 strings match, and the rest are listed with their cause or as copy questions. Was: **One path for copy changes.** Public copy lives in `content/v52/catalog.json`, edited by scripts (`prepare.mjs`, `t839-apply.mjs`, `t979u-apply.mjs`). Keep that pattern: one idempotent apply script per approved batch, with a `--check` mode a unit test runs, asserting legal bodies and the hero are untouched. Longer term, map Content File slots to catalog locations in one table so a new Content File version can be diffed against the site automatically. | Copy changes stay verbatim and reviewable | M (the table) |
| E5 | **Done (this PR):** README, "Changing copy, routes or chrome". Was: **Fixture maintenance notes in the README.** Order: build (production) → `t979u-apply.mjs --meta-from-build` when zh-Hans descriptions change → `generate-cp1b-baseline.mjs --keep-kh-pins` → `CP1B_WRITE_ROUTES=1 npx vitest run tests/unit/cp1b-expected-routes.test.ts` when routes change → `emit-not-found-chrome.mjs` when the chrome changes → `npm run i18n:hans` when Chinese source changes. | Each of these was needed in #28 or #29 and is not documented | S |
| E6 | **Done (this PR):** CI baseline raised from 76 to 94 (floor 92), the median of 20 runs over four green CI runs (medians 94, 94, 94, 95); see `quality-baseline.json`. Was: **Lighthouse baseline.** CI baseline is 76 (set when the hero film arrived); local medians are now 92–93. After E1, measure on CI and raise the `ci` baseline to the CI median. Never lower it. | The gate would catch a real regression sooner | S |
| E7 | **Done (this PR):** all 37 core routes in all three locales at 320 px. Was: **Narrow-screen checks for every v5.2 template.** #28 added 320/360/390 px checks for scan and the 404; extend `tests/e2e/site.spec.ts` to every core route at 320 px. | The repo's overflow test missed two pages | S |
| E8 | **Knowledge Hub.** Kept as an archive (no rebuild). Thirteen articles have no English page and now redirect to zh-hant; the future of Insights / Knowledge Hub is Content File pending #14. | Decide before investing | — |

### F. After go-live

| ID | Item |
|---|---|
| F1 | Watch `page_not_found` events and Search Console 404s; add one-hop redirects in `lib/redirects.ts` for real old URLs (then regenerate `docs/redesign/route-migration.csv` with `verify-routes.mjs`) |
| F2 | Re-run the link and metadata audits from #29 after each content batch |
| F3 | Review the Lighthouse and axe results on the production URL, not only CI |

## 4. Sequencing

1. **Now:** review and merge #29 (Willy). E1 is done, so CI is trustworthy again.
2. **Before go-live:** B1–B8 as approvals arrive; E2 and E5; then A1–A2 by the runbook.
3. **Go-live:** runbook procedure and smoke tests.
4. **After:** A3, F1–F3, C1–C6, D1–D4, E3, E4, E6–E8.

### 4.1 Decided on 11 Nov 2026

- Seminars heading: "Learn it live — free, practical AI-search seminars." / 「現場學習：免費 AI 搜尋實務講座。」
- Seminars page kept as the destination for workshops and training: `/workshop`, `/ai-workshop` and `/services/ai-training` redirect there; the Resources workshop card links there.

### 4.2 Content File items left as they are (see #28)

- `/products` Traditional title (the Content File line is itself marked 〔標題可沿用英文 H2〕).
- Traditional team labels on Home, still shown with the hold note.
- `/products/geo` readiness sentence: equivalent disclaimers are on the page; the exact sentence is on `/about`.
- Scan form checkbox label: "Referred by partner" versus "Partner referral" (the Content File uses both).

## 5. How to make common changes

### 5.1 Change public copy
1. Confirm the string is approved (precedence in §1). Copy it verbatim.
2. Add it to an apply script (`scripts/v52/t979u-apply.mjs` pattern): replace the exact old value, assert it was found once, keep the script idempotent.
3. Run the script, then `npm test` (its `--check` test must pass).
4. Build for production and run the gates; regenerate fixtures in the E5 order if a gate names a stale row.
5. Add or update a unit test that pins the new string.

### 5.2 Add or change a redirect
1. Add the move to `lib/redirects.ts` (one hop; `subpaths` if old subpaths exist).
2. Remove pages that the move retires, and update links in source (the "no links to retired paths" unit test fails otherwise).
3. `CP1B_WRITE_ROUTES=1 npx vitest run tests/unit/cp1b-expected-routes.test.ts`, then rebuild and regenerate the baseline.
4. Add the case to the redirect table in `tests/e2e/site.spec.ts`; run `verify-routes.mjs` (0 chains).

### 5.3 Before every PR
`npm run typecheck`, `npm run lint`, `npm test`, a production build with `assert-production-build.mjs`, `assert-cp1-build-output.mjs --expect=production --checks=nav,notes,routes`, `assert-known-baseline.mjs --part=html`, a review build with the same plus `assert-review-build.mjs`, `scripts/i18n/check-hans.mjs`, `run-locale-404.mjs`, and Playwright. Run each new regression test against the unfixed code first.

## 6. Rules that do not change

- Every change goes through a pull request. No push to `main`, no merge, no deploy, no `SITE_ENV=production`, no DNS / Vercel change without Willy's own approval.
- Do not invent copy, features, prices, client names, logos, integrations or numbers. Partners have no names or logos; cases stay anonymous and without figures.
- Never use AISO, the "… AIMax OS" names, Calendly or "Request a demo". AI Ad Copilot never creates, changes or publishes ads, and there are no Meta ads claims.
- The hero copy and legal bodies are locked; zh-Hant Cookies keeps the official English body until an official Chinese one is supplied.
- Never relax a gate, threshold or baseline to get green; regenerate fixtures only with the repo's scripts.
