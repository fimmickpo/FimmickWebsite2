# FimmickWebsite2

Source for the redesigned FIMMICK corporate and product website
(**FIMMICK — Agentic AI Platform & Business Solutions**).

This repository is the sole implementation destination for the redesign.
Implementation work happens on feature branches and is reviewed through pull
requests. Nothing in this repository publishes to www.fimmick.com by itself;
production release is a separate, explicitly authorised step.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · plain CSS (tokens in `app/styles/tokens.css`). No animation or UI libraries.

## Commands

```bash
npm ci
npm run dev            # http://localhost:3000 → /en
npm run build          # production build (~1,500 static pages)
npm start
npm run lint
npm run typecheck
npm test               # Vitest content/contract tests
npm run test:e2e       # Playwright (run `npm run build` first)
npm run video:render   # re-render the explainer film + captions
node scripts/build-guides.mjs          # regenerate guide PDFs (PREVIEWS_ONLY=1: preview images only)
node scripts/build-photography.mjs     # rebuild photo crops (RAW_DIR=<originals> to replace masters)
node scripts/capture-audit.mjs         # screenshots + visible-prose metrics (BASE_URL, OUT=before|after)
node scripts/capture-motion.mjs        # motion recordings + behaviour checks (BASE_URL; server required)
node scripts/migration/verify-routes.mjs  # verify legacy URLs (server on :3100)
node scripts/qa-sweep.mjs                 # overflow, console and link sweep (server on :3100)
node scripts/content/assert-public-copy.mjs  # after a build: no 待確認 / TBC / TODO-style marker on any published page
npm run i18n:hans                         # regenerate the Traditional → Simplified table after changing Chinese copy
node scripts/build-noto-subset.mjs        # re-subset Noto Sans TC after new Chinese characters appear (network; npm test runs its --check)
node scripts/fonts/noto-load-chars.mjs    # measure the CJK characters zh-Hant pages draw at load (server on :3100); kept for a future subset re-cut, nothing reads it
node scripts/i18n/check-hans.mjs          # scan built zh-Hans pages for leftover Traditional text (server on :3100)
node scripts/v52/assert-cp1-build-output.mjs --expect=production --checks=nav,notes,routes  # locale nav, 169 public notes, expected routes
node scripts/perf/assert-home-bundle.mjs   # homepage initial JS budget and route-local lead-form guard (after build)
node scripts/v52/assert-review-build.mjs   # after a review build: exact X-Robots-Tag noindex, separate from the production indexability check
node scripts/v52/assert-known-baseline.mjs --part=html  # exact full-DOM marker, KH fallback, and og/twitter inventory
node scripts/v52/run-locale-404.mjs        # raw 404 status, heading, lang, and locale nav; stops only its own server
node scripts/v52/prove-cp1-gates.mjs --fixtures  # negative proofs: mutate → fail, restore → pass
node scripts/v52/content-file-check.mjs <content-file.md> [--against=<older.md>]  # which Content File strings the site carries; what a new version changes
```

## Changing copy, routes or chrome: regenerate fixtures in this order

Page copy and markup live in `content/v52/pages/*.json` (typed content since R9, `docs/v52/R9-MIGRATION.md`): edit the JSON directly. `content/v52/catalog.json` keeps each page's route, title and meta description. Two tests guard every edit: `tests/unit/r9-vocabulary.test.ts` keeps the content trees inside their closed vocabularies (`lib/v52/pages/vocabulary.mjs`), and `tests/unit/r9-golden.test.ts` fingerprints the published output, so a reviewed copy change also refreshes the golden (`UPDATE_R9_GOLDEN=1 npx vitest run tests/unit/r9-golden.test.ts`). The CP1/CP1b gates compare the build with committed fixtures, so after a change regenerate only what the change touches, in this order, with the repo's scripts (never by hand, and never by relaxing a gate):

1. `npm run i18n:hans` when Chinese source text changed (Traditional → Simplified table, `lib/hans-table.ts`), and `node scripts/build-noto-subset.mjs` when new Chinese characters appear.
2. `node scripts/v52/emit-not-found-styles.mjs` when `app/styles` changed. When the header, menus or footer changed, update the 404 document's own chrome copy (`lib/v52/not-found-chrome.json`) to match: `tests/unit/cp2-scope.test.ts` fails until it does.
3. `SITE_ENV=production npm run build`.
4. When a product page's copy or layout changed: start the build (`npx next start -p 3300`) and run `node scripts/v52/cv-heights.mjs --check`. Whenever it fails (a value more than 16 px off) or the craft drift tests fail, run it without `--check` to rewrite `lib/v52/cv-heights.json` (the heights each product section reserves before it renders), refresh the R9 golden (`UPDATE_R9_GOLDEN=1 npx vitest run tests/unit/r9-golden.test.ts`: each product page's published markup carries its heights, so every re-measured product changes its fingerprint), and build again. It needs a running server and Playwright, so CI does not run it; the craft drift tests (`tests/e2e/craft.spec.ts` 1.3) fail on a stale table. It also prints the footer heights kept in `app/styles/v52-chrome.css`.
5. `node scripts/v52/zh-hans-meta-from-build.mjs` when a zh-Hans title or description changed (refreshes `zh-hans-metadata-allowlist.json` from the build).
6. `node scripts/v52/generate-cp1b-baseline.mjs --keep-kh-pins` when page HTML changed (`known-baseline.json`; keeps the Knowledge Hub pins and the 404 rows).
7. `CP1B_WRITE_ROUTES=1 npx vitest run tests/unit/cp1b-expected-routes.test.ts` when routes were added, removed or redirected (`scripts/v52/fixtures/expected-routes.json`).
8. Run the gates above (`assert-cp1-build-output`, `assert-known-baseline --part=html`, `run-locale-404`), `npm test`, and the Playwright suite. Review every fixture diff in the PR: a fixture change must be explained by the copy or route change.

## Script policy (CSP)

`npm run build` ends with `node scripts/v52/csp-meta.mjs` (after `home-font-hints.mjs` and `flight-css.mjs`, which edit the inline Flight scripts and so must run first), which writes each prerendered page's script policy (the hashes of its inline scripts, no `'unsafe-inline'`; policy in `lib/csp.mjs`). Nothing to maintain by hand: a new inline script is hashed on the next build. `flight-css.mjs` empties the second copy of each page's inlined CSS that Next writes into the inline Flight data (the `<style>` in `<head>` already holds it, and hydration does not read the copy); it rewrites those inline scripts, so it runs before `csp-meta.mjs`, and its `--check` also fails when a page's Flight data no longer decodes. Do not add inline event handlers (`onclick=` and the like); they cannot be allowed. A new third-party script host goes in `lib/csp.mjs`. Post-build HTML steps find their files through `scripts/v52/locale-html-artifacts.mjs` (`resolveHtmlArtifacts`): `.next/server/app` locally, but on Vercel Next 16's deployment adapter writes the deployable HTML to `.next/output` (Build Output API) inside `next build`, and `.next/server/app` holds none. A step that walks `.next/server/app` directly does nothing on Vercel. Changing the GTM snippets means editing `lib/analytics/gtm-snippets.mjs`, which both the component and the policy read.

## Structure

```text
app/[locale]/        EN (/en), Traditional (/zh-hant) and Simplified Chinese (/zh-hans) pages, one route tree
content/             Typed bilingual records: solutions, products, services, industries,
                     cases, ecosystem, transformation, resources, media
content/v52/          catalog.json: the public v5.2 copy (pages, Simplified overrides, chrome)
content/legacy/      Migrated Knowledge Hub articles and events
components/          v5.2 page and chrome renderers (v52/), shell and locale 404, diagrams,
                     interactive examples, photographs and media player, analytics
assets-src/          Photography scene briefs (prompts, alt text, focus points) and masters
lib/                 i18n (incl. Simplified conversion), routes, intent parsing, redirects, SEO, resources
video/               Editable film composition and renderer
docs/redesign/       Baseline, design decisions, route migration CSV, verification,
                     release runbook, asset manifest, screenshots
```

## Environment

See `docs/redesign/release-runbook.md`. Without `SITE_ENV=production` every build is `noindex` and analytics are off.

## Analytics consent

Tag Manager runs only with `SITE_ENV=production` and `NEXT_PUBLIC_GTM_ID`. Consent defaults (decided 23 Nov 2026, `lib/analytics/consent.mjs`): advertising signals are denied for everyone; analytics is granted by default except for visitors from the EU/EEA, the UK and mainland China, who see a banner and opt in.

- `proxy.ts` reads Vercel's `x-vercel-ip-country` header and sets the `fm_cr` cookie (`1` where an opt-in is required, `0` elsewhere). It carries no identifier and is not HttpOnly, because the browser reads it.
- The consent snippet in `lib/analytics/gtm-snippets.mjs` reads `fm_consent` (the visitor's choice), then `fm_cr`, before Tag Manager loads. It is fixed text so the script policy can hash it; `tests/unit/consent.test.ts` runs it against every cookie case and holds it equal to `defaultAnalyticsStorage()`.
- `components/analytics/ConsentBanner.tsx` shows the banner (Allow analytics / Decline), stores the choice for a year and sends a Consent Mode update. Any link to `#cookie-settings` reopens it; the cookie policy should carry one (legal copy, pending). Its strings are `NEW_CONSENT_COPY_FOR_APPROVAL` in `lib/analytics/consent-copy.ts`.
- To change the regions, edit `CONSENT_REQUIRED_COUNTRIES`.

## Field monitoring

Real-visitor Core Web Vitals and same-origin script errors are reported to `POST /api/rum` and logged as `rum {json}` lines; `node scripts/monitoring/rum-summary.mjs <exported-logs>` gives p75 per page. No cookies or identifiers; off with `NEXT_PUBLIC_RUM=off`. Details: [docs/monitoring.md](docs/monitoring.md).

## Accessibility sweep

`node scripts/a11y/axe-all-pages.mjs` runs axe-core (WCAG 2.0–2.2 A/AA and best practices) over every published locale page of a running build (`--all` adds the archive) and exits 1 on any violation. 24 Nov 2026: 297 pages, 0 violations; with `--all` (archive included), 1,385 pages, 0 violations.
