# Claude Code batch-update manifest

- **Pack:** this zip root (INTERNAL DRAFT review pack, 2026-12-04, Asia/Singapore, UTC+8)
- **Target repo:** `fimmickpo/FimmickWebsite2` (Next.js 16 / React 19 / TypeScript)
- **Minimum base:** `main@7db568d` or later. Re-check the then-current `main` SHA and rebase before starting.
- **Do not push or merge `main`.** Open only a `feat/...` Draft PR. No production, DNS, or env changes. Preview stays `noindex, nofollow` with `robots.txt Disallow: /`.
- **Product source of record:** the 2026-12-04 12 AI Products Master Redefinition. It supersedes `FIMMICK-12-products-filled.md` for product claims. The older filled table is auxiliary only when it does not conflict.
- **Visible copy source of truth:** `corpus/en/*.md` and `corpus/zh-hant/*.md`. `review/02-REVIEW.md` is background (“why”) only; if it conflicts, corpus + the 12-04 Master win.
- **Visuals:** bundled under `assets/02-icons/`, `assets/03-infographics/`, `assets/04-motion/` (v2 Astra after **t1714u Full-Res QC-PASS**, same filenames). **INTERNAL DRAFT** (QC-PASS ≠ Approve ≠ go-live). Wire only after owner review of this pack; target `public/media/brand/products/{icons,infographics,motion}/`. Do not overwrite emblem/banner paths; do not replace homepage hero-orb-v2 with product loops. Official colour `#7FB53A` (do not retint to `#8BC540`).

This pack preserves YAML keys (`source`, `title`, `meta_description`) and in-body markers (`[link]`, `[image alt: …]`, `[button]`). Corpus **filenames and routes** for the GTM product are the **target** (`products__ai-gtm-os.md`, `/products/ai-gtm-os`). The live JSON key and old slug remain `ai-buyer-os` / `/products/ai-buyer-os` until you rename them in the same PR as the required 301. Use `source: … [ai-buyer-os][locale]` to find the live object.

Place text/checklists/corpus in `docs/redesign/sales-pass/handoff/`. Do not copy `assets/`, `review/` or `reference/` into `docs/`. Media goes only to `public/media/brand/products/{icons,infographics,motion}/` after QC-PASS, per §5.

---

## 1. Working order

1. Confirm a clean checkout at or after `main@7db568d`, then rebase onto the **current** `main`. Copy only the text/checklists/corpus into `docs/redesign/sales-pass/handoff/` (not the 106 media files).
2. Read `00-README.md`, `STATUS.md`, this manifest, `03-IMPLEMENTATION-BRIEF.md`, `OWNER-FILL-CHECKLIST.md`, and `decisions.csv` (D1–D7 are still unanswered; this pack already applied the no-“free”-promise default for GEO wording).
3. Apply **copy** from `corpus/en/*.md` and `corpus/zh-hant/*.md` into `content/v52/pages/*.json` using the mapping in §2. Strip every `<!-- asset*: -->` comment before writing JSON. Do not hand-write 简中.
4. Apply **required redirects and chrome** in §3–§4 in the **same** must-do PR as the GTM rename.
5. Wire **asset slots** in §5 only after owner review of this post-t1714u pack (`STATUS.md` records QC-PASS／INTERNAL DRAFT). New files go only to `public/media/brand/products/{icons,infographics,motion}/`. Reuse already-merged PR #62 solution badges for `solutions.md`; do not rewire that hub in this pass. Do not overwrite emblem/banner paths; do not replace homepage hero-orb-v2.
6. Run `npm run i18n:hans` to regenerate 简中 from the new 繁中.
7. Regenerate fixtures in the repo README order. Never relax a gate.
8. Run the QA list in §7 and attach a before/after table from `corpus/page-index.csv`.

---
## 2. Corpus file → JSON mapping

Frontmatter on every page:

```yaml
route: /{locale}/{path}
source: content/v52/pages/{file}.json [{page_key}][{locale}]
title: …
meta_description: …
```

| Corpus file | JSON file | `page_key` | Current route (keep until redirect ships) |
| --- | --- | --- | --- |
| `home.md` | `content/v52/pages/home.json` | `home` | `/` |
| `about.md` | `hubs.json` | `about` | `/about` |
| `ai-transformation.md` | `hubs.json` | `ai-transformation` | `/ai-transformation` |
| `partners.md` | `hubs.json` | `partners` | `/partners` |
| `seminars.md` | `hubs.json` | `seminars` | `/seminars` |
| `products.md` | `hubs.json` | `products` | `/products` |
| `solutions.md` | `hubs.json` | `solutions` | `/solutions` |
| `services.md` | `hubs.json` | `services` | `/services` |
| `cases.md` | `hubs.json` | `cases` | `/cases` |
| `products__{key}.md` | `products.json` | `{key}` | `/products/{key}` |
| `solutions__{key}.md` | `solutions.json` | `{key}` | `/solutions/{key}` |
| `services__{key}.md` | `services.json` | `{key}` | `/services/{key}` |
| `cases__{key}.md` | `cases.json` | `{key}` | `/cases/{key}` |
| `contact.md`, `scan.md` | `forms.json` | `contact`, `scan` | `/contact`, `/scan` |
| `cookies.md`, `privacy.md`, `terms.md`, `data-deletion.md` | `legal.json` | matching key | `/cookies`, `/privacy`, `/terms`, `/data-deletion` |

Locales in this pack: `en` and `zh-hant` only (54 + 54). Header, menus and footer are **not** in the corpus; edit `content/v52/pages/chrome.json` separately (§4). Also update `content/v52/catalog.json` and `content/v52/meta-descriptions.json` from each page’s `title` and `meta_description`. Meta descriptions must remain whole sentences drawn from the page body.

**Markers**

- `[link] LABEL` — existing link or CTA label (keep destination unless this manifest names a new route).
- `[image alt: TEXT]` — image slot; HTML comments immediately below, starting `<!-- asset: … -->`, are the intended new files.
- `[button] LABEL` — button label (scan form, animation controls).
- Leave widget tokens such as `booking-form`, `scan-form`, and `groupIntro animation controls` in place.

**Product keys that stay in JSON until you rename them**

| Display name (use everywhere in copy) | Filename (unchanged) | Current `page_key` / slug | Target key / slug after redirect |
| --- | --- | --- | --- |
| GEO / AI SEO | `products__geo.md` | `geo` / `/products/geo` | unchanged |
| AI Website / AI eCommerce Site | `products__ai-website.md` | `ai-website` | unchanged |
| AI Content Studio | `products__content-studio.md` | `content-studio` | unchanged |
| AI Content Calendar | `products__content-calendar.md` | `content-calendar` | unchanged |
| AI Ad Copilot | `products__ad-copilot.md` | `ad-copilot` | unchanged |
| AI Social Listening / Insight Discovery | `products__social-listening.md` | `social-listening` | unchanged |
| AI CRM | `products__crm-ops.md` | `crm-ops` / `/products/crm-ops` | optional later cleanup to `ai-crm` / `/products/ai-crm` with 301 |
| AI Ops | `products__ai-ops.md` | `ai-ops` | unchanged |
| FIMMICK AI Platform | `products__aip.md` | `aip` / `/products/aip` | optional later cleanup to `fimmick-ai-platform` / `/products/fimmick-ai-platform` with 301. **Do not show a bare `AIP` chip in the UI.** |
| AI GTM OS | `products__ai-gtm-os.md` (target filename in this pack) | corpus filename/route/source already `products__ai-gtm-os.md` / `/products/ai-gtm-os` / `[ai-gtm-os]` | **required in the same Draft PR:** if the live repo still has `ai-buyer-os`, rename JSON key + add trilingual 301 from `/[locale]/products/ai-buyer-os` → `/[locale]/products/ai-gtm-os` in existing `lib/redirects.ts` only. Do not apply redirects on live from this zip alone. |
| AI SME Solution | `products__ai-sme-solution.md` | `ai-sme-solution` | unchanged |
| AI Creator Studio | `products__ai-creator-studio.md` | `ai-creator-studio` | unchanged |

When you rename a JSON key, update `source` and `route` in the corpus on the same PR, plus catalog, sitemap, tests and any hardcoded hrefs.

---

## 3. Required and optional redirects

Implement redirects **only** in the existing `lib/redirects.ts` (wired via `next.config.ts`). Do **not** invent a second redirect system. Do **not** write `vercel.json` (production redirects are not there). Do not unilaterally delete old legacy URLs from `sitemap.xml`. Do not invent extra 301s (for example `/knowledge-hub`).

**Required (must be in the same Draft PR as the GTM copy and JSON-key rename)**

| From | To | Notes |
| --- | --- | --- |
| `/[locale]/products/ai-buyer-os` | `/[locale]/products/ai-gtm-os` | 301 in all three locales (`en`, `zh-hant`, `zh-hans`). Update JSON keys, `catalog.json`, `chrome.json` visible labels and hrefs, sitemap, internal links, and related tests together. Old slug must 301; new slug must 200; tests in all three locales. Visible name is always **AI GTM OS** (go-to-market / new market / B2B / going global). Do not restore buying-and-merchandising or procurement copy. |
| `/[locale]/services/ai-training` | `/[locale]/seminars` | **PRESERVE — do not overwrite.** `lib/redirects.ts` already 301-redirects all 3 locales of `/services/ai-training` to `/seminars`. Keep that 301. Do not publish `/services/ai-training` as a live page. If useful copy from `corpus/*/services__ai-training.md` is needed, fold it into `/seminars` only. |

**Optional (recommended, not in the must-do PR)**

| From | To | Notes |
| --- | --- | --- |
| `/[locale]/products/aip` | `/[locale]/products/fimmick-ai-platform` | Only after the owner agrees, and after catalog, tests and chrome are updated. Until then, `/products/aip` stays a live page. Full display name stays **FIMMICK AI Platform**. **Do not show a bare `AIP` chip.** |
| `/[locale]/products/crm-ops` | `/[locale]/products/ai-crm` | Display name is already AI CRM. Do not mix this optional rename into the must-do GTM PR. |

Add tests that the old GTM slug 301s and the new slug 200s in all three locales.

---

## 4. `chrome.json` nav / footer sync

Edit `content/v52/pages/chrome.json` (all locales) in the same PR as the GTM rename:

- Any label or href that still uses the retired GTM display name or points at `/products/ai-buyer-os` must become **AI GTM OS** and `/products/ai-gtm-os` (or keep the old href only if it 301s, but the visible label must change).
- Any bare **AIP** label must become **FIMMICK AI Platform**.
- CTA labels: use **Start a GEO readiness scan** / **開始 GEO 就緒度體檢**, not the former no-charge GEO CTA (including “Scan your site for free”), unless the owner later approves no-charge wording in writing (decision D3; see `OWNER-FILL-CHECKLIST.md`).
- Do not add sister-brand names to product navigation. Sister brands stay on About (and footer if already there), with the data-isolation sentence now in About.
- Secondary CTA remains **Book a 20-minute call** / **預約 20 分鐘諮詢**.

---

## 5. Asset slot mapping

Deliverable visual and motion files are bundled in this pack under `sales-pass/assets/`. Corpus comments use **portable relative paths** from the pack root, for example:

```
<!-- asset: assets/02-icons/p01-geo-ai-seo-icon-light.svg -->
<!-- asset-dark: assets/02-icons/p01-geo-ai-seo-icon-dark.svg -->
<!-- asset: assets/03-infographics/p01-geo-ai-seo-infographic.png -->
<!-- asset-svg: assets/03-infographics/p01-geo-ai-seo-infographic.svg -->
<!-- asset: assets/04-motion/p01-geo-ai-seo-loop.mp4 -->
<!-- asset-gif: assets/04-motion/p01-geo-ai-seo-loop.gif -->
```

**Claude Code MUST strip every `<!-- asset: … -->`, `<!-- asset-dark: … -->`, `<!-- asset-svg: … -->` and `<!-- asset-gif: … -->` HTML comment before writing copy into JSON or page files.** These comments are internal handoff markers only. Never commit the comments, and never commit any absolute workspace paths, into the repo.

### Exact filename stems (verified on disk)

p02 icons/infographics and p02 motion use **different** stems. p06 uses the full `insight-discovery` stem on every asset. Do not shorten them.

| Code | Official name | Icons / infographics stem | Motion stem |
| --- | --- | --- | --- |
| 001 | GEO / AI SEO | `p01-geo-ai-seo` | `p01-geo-ai-seo-loop` |
| 002 | AI Website / AI eCommerce Site | `p02-ai-website-ai-ecommerce-site` | `p02-ai-website-ecommerce-site-loop` |
| 003 | AI Content Studio | `p03-ai-content-studio` | `p03-ai-content-studio-loop` |
| 004 | AI Content Calendar | `p04-ai-content-calendar` | `p04-ai-content-calendar-loop` |
| 005 | AI Ad Copilot | `p05-ai-ad-copilot` | `p05-ai-ad-copilot-loop` |
| 006 | AI Social Listening / Insight Discovery | `p06-ai-social-listening-insight-discovery` | `p06-ai-social-listening-insight-discovery-loop` |
| 007 | AI CRM | `p07-ai-crm` | `p07-ai-crm-loop` |
| 008 | AI Ops | `p08-ai-ops` | `p08-ai-ops-loop` |
| 009 | FIMMICK AI Platform | `p09-fimmick-ai-platform` | `p09-fimmick-ai-platform-loop` |
| 010 | AI GTM OS | `p10-ai-gtm-os` | `p10-ai-gtm-os-loop` |
| 011 | AI SME Solution | `p11-ai-sme-solution` | `p11-ai-sme-solution-loop` |
| 012 | AI Creator Studio | `p12-ai-creator-studio` | `p12-ai-creator-studio-loop` |

Hub overviews (already bundled):

- `assets/03-infographics/overview-01-12-products-map.{png,svg}`
- `assets/03-infographics/overview-02-upgrade-architecture.{png,svg}`
- `assets/03-infographics/overview-03-positioning-comparison.{png,svg}`
- `assets/03-infographics/overview-04-closed-loop-combos.{png,svg}`
- `assets/04-motion/overview-12-products-ecosystem-bumper.{mp4,gif}`

**Visual status (仍在微調／INTERNAL DRAFT):** The 106 deliverable files (48 icons, 32 infographics, 26 motion) are bundled in this pack with v2 Astra tighten-pass **contents** and the same filenames as the earlier pack. They are **awaiting Cleo Full-Res QC after 13:32 HKT today**. Until `STATUS.md` records QC-PASS, only reserve slots — do **not** treat these files as final, already complete, or ready to ship on a PR. Contact sheets and Astra notes live under `review/` and must **never** be copied into `public/` or website pages.

**Solutions hub:** `corpus/{en,zh-hant}/solutions.md` still has six `[image alt:]` slots and no `<!-- asset: -->` comments. **Reuse already-merged PR #62 solution badges** at `public/media/brand/solutions/...`. Do not rewire this pass and do not mix in the 12-product icons.

**PR #62 already in the repo under `public/media/brand/`:** new icons / infographics / motion go **only** to `public/media/brand/products/{icons,infographics,motion}/`. The old `emblems/10-ai-buyer-os.svg` may only be archived — never republish it under the old filename. Do not overwrite PR #62 solutions / services / dark plates unless `STATUS.md` explicitly says they are being replaced.

**Motion embedding (when QC-PASS later allows wiring):** use `preload="none"`, a poster image, and a `prefers-reduced-motion` fallback to the GIF or a still.

### Zip relative path → `public/` mapping

Copy each bundled file to the path below, then point components at the `public/` path (served as `/media/brand/products/...`). Use the stated width/height and `loading="lazy"` on `<img>` (and on `<video>` posters / GIF fallbacks). Do not invent new filenames.

| Zip relative path | Repo target | Width × height | `<img>` attributes |
| --- | --- | --- | --- |
| `assets/02-icons/{stem}-icon-light.svg` | `public/media/brand/products/icons/{stem}-icon-light.svg` | 64 × 64 | `width="64" height="64" loading="lazy"` |
| `assets/02-icons/{stem}-icon-dark.svg` | `public/media/brand/products/icons/{stem}-icon-dark.svg` | 64 × 64 | `width="64" height="64" loading="lazy"` |
| `assets/02-icons/{stem}-icon-light@2x.png` | `public/media/brand/products/icons/{stem}-icon-light@2x.png` | 128 × 128 | `width="64" height="64" loading="lazy"` (2× raster) |
| `assets/02-icons/{stem}-icon-dark@2x.png` | `public/media/brand/products/icons/{stem}-icon-dark@2x.png` | 128 × 128 | `width="64" height="64" loading="lazy"` (2× raster) |
| `assets/03-infographics/{stem}-infographic.png` | `public/media/brand/products/infographics/{stem}-infographic.png` | 1600 × 900 | `width="1600" height="900" loading="lazy"` |
| `assets/03-infographics/{stem}-infographic.svg` | `public/media/brand/products/infographics/{stem}-infographic.svg` | 1600 × 900 | `width="1600" height="900" loading="lazy"` |
| `assets/03-infographics/overview-0{1–4}-*.png` | `public/media/brand/products/infographics/overview-0{1–4}-*.png` | 1600 × 900 | `width="1600" height="900" loading="lazy"` |
| `assets/03-infographics/overview-0{1–4}-*.svg` | `public/media/brand/products/infographics/overview-0{1–4}-*.svg` | 1600 × 900 | `width="1600" height="900" loading="lazy"` |
| `assets/04-motion/{motion-stem}.mp4` | `public/media/brand/products/motion/{motion-stem}.mp4` | 1280 × 720 | use as `<video>` source; `width="1280" height="720"` |
| `assets/04-motion/{motion-stem}.gif` | `public/media/brand/products/motion/{motion-stem}.gif` | 960 × 540 | `width="960" height="540" loading="lazy"` (fallback) |
| `assets/04-motion/overview-12-products-ecosystem-bumper.mp4` | `public/media/brand/products/motion/overview-12-products-ecosystem-bumper.mp4` | 1280 × 720 | use as `<video>` source; `width="1280" height="720"` |
| `assets/04-motion/overview-12-products-ecosystem-bumper.gif` | `public/media/brand/products/motion/overview-12-products-ecosystem-bumper.gif` | 960 × 540 | `width="960" height="540" loading="lazy"` |

Worked example for product 002 (note the split stem):

- `assets/02-icons/p02-ai-website-ai-ecommerce-site-icon-light.svg` → `public/media/brand/products/icons/p02-ai-website-ai-ecommerce-site-icon-light.svg` (64 × 64, `loading="lazy"`)
- `assets/03-infographics/p02-ai-website-ai-ecommerce-site-infographic.png` → `public/media/brand/products/infographics/p02-ai-website-ai-ecommerce-site-infographic.png` (1600 × 900, `loading="lazy"`)
- `assets/04-motion/p02-ai-website-ecommerce-site-loop.mp4` → `public/media/brand/products/motion/p02-ai-website-ecommerce-site-loop.mp4` (1280 × 720)

Keep existing “illustration / sample data / not a result” screenshots until the new assets are wired in.

### Existing emblems — archive, do not duplicate

The repo already has `public/media/brand/products/emblems/10-ai-buyer-os.svg` (legacy GTM emblem). When wiring AI GTM OS icons:

1. **Do not leave two inventories in use.** Archive the old emblem (for example move it to `public/media/brand/products/emblems/_archive/10-ai-buyer-os.svg` or an equivalent dated archive folder) so it is no longer referenced by pages, nav, or components.
2. Replace every use of that emblem with the new bundled icons `p10-ai-gtm-os-icon-light.svg` / `p10-ai-gtm-os-icon-dark.svg` (and the `@2x` PNGs) at `public/media/brand/products/icons/`.
3. Do not copy the new GTM icons into `emblems/` under the old `10-ai-buyer-os` filename.

**Visual red lines:** official names only; no currency; no invented ROI or scores; no sister brands or client names; green gate = human approval.

---

## 6. Copy rules that must survive the merge

- Official 12 names only. Never use retired product display names as current names, or a bare three-letter Platform chip.
- `FIMMICK` in marketing copy; `Fimmick Limited` only as the legal name; `fimmick.com` in URLs.
- No prices, pricing matrices, time-limited free-trial offers, a ninety-day trial window, the unauthorised association initialism, or unverified ROI / multipliers / “compliant with regulated industry requirements”. Keep **治理型營運升級**; never revert to **受規管企業營運升級**.
- GEO language: readiness only, no citation or ranking guarantee; implementation drafts are a **GEO / AI SEO implementation pack** / **GEO / AI SEO 工作包**. Decision D3 is unanswered: do not call the scan free.
- AI Ad Copilot: Google Ads proposals need a person to confirm; Meta Ads is analysis only, no write. Recommendations may mention bid and budget suggestions; Meta stays read-only.
- AI Review is a module of AI CRM, not a 13th product. AI Ops stays separate from AI CRM.
- AI Creator Studio subtitle: “Brand-Side KOC Programme Studio” / 「品牌端 KOC 計劃管理工作室」. Do not name sister brands on product pages.
- **AI SME Solution:** Online Pay-Now is not independently generally available. Use the corpus wording (future activation path; book a 20-minute call). No “Pay now” / 「立即開通」 CTAs. NEW-002 “direct online checkout” / 「即時付款」 is the client’s storefront checkout, not FIMMICK’s activation payment.
- EN and 繁中 are authored together in this pack. 书面语, **您** not 你, no `!`, no superlatives.
- Never fill `[bracketed]` facts or `待確認` legal placeholders. See `OWNER-FILL-CHECKLIST.md`.
- Evidence in `evidence-tracker.csv` is still “To collect”. Do not publish awards, logos, testimonials, case figures, or “Since 2008” / “18 years” until a row is Approved.
- Distinguish **FIMMICK CRM** (sister brand) from **AI CRM** (official product).

---

## 7. Regeneration and QA (required on every Draft PR)

```bash
npm run i18n:hans
# then regenerate fixtures in the exact order stated in the repo README
# section “Changing copy, routes or chrome: regenerate fixtures in this order”
npm run lint
npm run typecheck
npx vitest run
# check-hans: 149 pages, no Traditional residue in Simplified
node scripts/i18n/check-hans.mjs
# production build, then Playwright + axe, CP1 gate
SITE_ENV=production npm run build
npm run test:e2e
node scripts/v52/assert-cp1-build-output.mjs --expect=production --checks=nav,notes,routes
node scripts/content/site-content-qa.mjs
```

Also required:

- Do not relax gates. Explain every fixture diff in the PR.
- Attach a before/after table from `corpus/page-index.csv` (word counts in this pack may lag the Tess v2 refresh; re-extract after the merge).
- Mobile `/en` Lighthouse ≥ 92.
- Special tests: trilingual GTM 301 (old slug 301, new slug 200) in `en`, `zh-hant`, `zh-hans`; existing `/services/ai-training` → `/seminars` still in place.
- Zero leftover `<!-- asset: -->` comments and zero absolute workspace paths in the repo.
- Preview stays `noindex, nofollow`.
- `og:image` / `twitter:image` keep pointing at `https://www.fimmick.com/...`, not the preview host.

Search the built pages for zero hits against the 12-04 guardrail list (retired product display names used as current names, former no-charge GEO CTA, unofficial implementation-pack name, time-limited free-trial wording, the unauthorised association initialism, and a bare three-letter Platform chip). The slug `/products/aip` may remain until the optional redirect.

---

## 8. Suggested PR split

1. **Must-do Draft PR:** product + hub + scan + about copy from this pack’s corpus, chrome CTA / name sweep, JSON-key rename for GTM, and the **required** AI GTM OS 301, plus `npm run i18n:hans` and fixtures. Keep `/products/aip` live with the full display name.
2. **Later, only after QC-PASS:** asset wiring to `public/media/brand/products/{icons,infographics,motion}/` (not into `docs/`).
3. **Optional, not in the must-do PR:** slug cleanups (`aip`, `crm-ops`) and any owner-approved legal or “free scan” wording from the checklist.
