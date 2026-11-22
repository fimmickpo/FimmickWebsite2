# R9: catalog → components migration

Started 21 Nov 2026. This is the audit roadmap's R9 (audit fix 15): move the v5.2 pages from locked HTML strings in `content/v52/catalog.json`, rendered with `dangerouslySetInnerHTML`, to typed content rendered by React components.

## Why

- **Copy edits are expensive.** Every change goes through an apply script and fixture regeneration (README).
- **Structure is invisible to the code.** Behaviour is bolted on with string rewrites at render time (`presentPublicHtml`, `wireScanForm`, `wireContactForm`, `rewriteBookingLinks`).
- **Performance.** The legacy `public/v52/scoped.css` (73 KB, render-blocking, unhashed) can only be retired once pages are components.
- **Security.** The inline `onclick` handlers in the chrome block an enforced CSP (R10).

## Rules for every family

1. **No copy changes during migration.** A strict extractor (`scripts/v52/extract-<family>.mjs`) turns each approved body into typed JSON in `content/v52/pages/<family>.json`. It fails on any element it does not expect, rather than guessing.
2. **Proven equivalence.** A unit test renders the component for every page and locale and compares it, as a token stream (tags, sorted attributes, decoded text), with `presentPublicHtml(catalog main)`. Migration only switches the route once every case is equal.
3. **Same classes, same styles.** Components emit the existing class names, so the v5.2 styles apply unchanged. Visual changes are a separate, later step.
4. **The catalog stays until a family is retired.** While both exist, `extract-<family>.mjs --check` (run by the tests) keeps the JSON in step with the catalog. The earlier apply-script checks (`wave-a`, `t979u`, …) keep passing untouched.
5. **Gates stay green.** For each family: `npm test`, CP1/CP1b gates, the full Playwright suite.

## Status

| Family | Pages × locales | Layouts (en + zh-Hant) | Status |
|---|---|---|---|
| **Service detail** (`services/*`) | 15 × 2, plus 10 zh-Hans | 1 (whitespace variants only) | ✅ **Migrated (pilot).** `scripts/v52/extract-services.mjs`, `content/v52/pages/services.json`, `components/v52/pages/ServiceDetail.tsx`, `tests/unit/r9-services.test.ts` (40 page/locale equivalence cases) |
| **Case detail** (`cases/*`) | 6 × 2, plus 6 zh-Hans | 2 structural (en/zh-Hant "source", zh-Hans "tess") with optional blocks | ✅ **Migrated.** `scripts/v52/extract-cases.mjs`, `content/v52/pages/cases.json`, `components/v52/pages/CaseDetail.tsx`, `tests/unit/r9-cases.test.ts` (18 page/locale equivalence cases). Optional parts: `<em>` paragraph leads, product list, the note under the CTA. Booking CTAs are stored as `book: true` |
| **Product detail** (`products/*`) | 6 × 2, plus 6 zh-Hans | 17 (near-bespoke) | ✅ **Migrated.** `scripts/v52/extract-products.mjs`, `content/v52/pages/products.json`, `components/v52/pages/ProductDetail.tsx`, `tests/unit/r9-products.test.ts` (18 equivalence cases + 18 FAQ cases). Too varied for one schema, so each page is a content tree over a closed vocabulary (`ALLOWED` in the extractor; shared parser `scripts/v52/content-tree.mjs`, types `lib/v52/pages/tree.ts`, renderer `ContentTree.tsx`). FAQ blocks are typed data and the FAQPage JSON-LD now comes from them (`faqJsonLdFromItems`); booking links are `book: true` |
| **Solution detail** (`solutions/*`) | 2 × 2, plus 2 zh-Hans | 3 | ✅ **Migrated.** `scripts/v52/extract-solutions.mjs`, `content/v52/pages/solutions.json`, rendered by `components/v52/pages/ContentTree.tsx`; `tests/unit/r9-solutions.test.ts` (6 equivalence cases). Uses the shared content-tree extractor (`scripts/v52/content-tree.mjs`) with its own vocabulary (service cards, product tags, the one inline `style`) |
| **Legal** (`privacy`, `terms`, `cookies`, `data-deletion`) | 4 × 2, plus the zh-Hans data-deletion override | 6 | ✅ **Migrated.** `scripts/v52/extract-legal.mjs`, `content/v52/pages/legal.json`, rendered by `ContentTree.tsx`; `tests/unit/r9-legal.test.ts` (9 equivalence cases). Content trees, since cookies has a different nesting from the other three. The parser now takes a per-family link allowlist: legal text may also link to `mailto:info@fimmick.com` and aboutcookies.org. The zh-Hans privacy, terms and cookies pages are not catalog pages (`content/legal.ts`) and are unchanged |
| **Hubs** (`products`, `services`, `cases`, `solutions`, `about`, `partners`, `seminars`, `ai-transformation`) | 8 × 2, plus 7 zh-Hans | 23 | ✅ **Migrated.** `scripts/v52/extract-hubs.mjs`, `content/v52/pages/hubs.json`, rendered by `ContentTree.tsx`; `tests/unit/r9-hubs.test.ts` (23 equivalence cases). The hubs carry markup the public render pass removes, so the extractor runs that pass first: its string transforms moved to `lib/v52/public-pass.mjs`, shared by the app (`presentPublicHtml` = `publicPass` + booking rewrite) and the extractors. Interactive attributes (filter chips: `aria-pressed`, `disabled`, `type`; `data-scenario`; `aria-hidden`) are kept verbatim in `node.attrs` |
| **Hubs with forms** (`scan`, `contact`) | 2 × 3 | 4 | ✅ **Migrated.** `scripts/v52/extract-forms.mjs`, `content/v52/pages/forms.json`; the pages are content trees with one `slot` where `components/v52/forms/ScanLeadForm.tsx` or `BookingForm.tsx` renders. `tests/unit/r9-forms.test.ts` (20 cases): each form component equals the string form it replaces (`wiredScanForm`, `bookingForm`), each page equals the wired catalog page, and the scan FAQ items equal the HTML ones. The app no longer calls `wireScanForm`/`wireContactForm`; those and the string forms stay only as the test reference and the approved-draft guard, and retire with the catalog entries |
| **Home** | 1 × 3 | 3 | ✅ **Migrated.** `scripts/v52/extract-home.mjs`, `content/v52/pages/home.json`, rendered by `ContentTree.tsx`; `tests/unit/r9-home.test.ts` (3 equivalence cases + 3 hero-hook checks). The extractor runs the public pass and the home poster pass (`homePosterPass`, moved from V52Screen to `lib/v52/public-pass.mjs`). The locked C2 hero is kept element for element (canvas, circle, video with `muted`/`playsinline` and the WebP `data-poster-*`, controls `hidden`, the SVG arrow); `hero-c2.js` is injected from ChromeBehavior's effect, after hydration. The parser now reads bare, unquoted and camelCase attributes and self-closing SVG shapes |
| **Chrome** (header, mobile menu, sticky bar, footer) | 3 locales | — | ✅ **Migrated.** `scripts/v52/extract-chrome.mjs`, `content/v52/pages/chrome.json`, rendered by `LocaleChrome` / `LocaleFooter` (`components/v52/LocaleChrome.tsx`) through ContentTree; the language navs are `LocaleNav` in two slots; aria-labels come from `lib/v52/chrome-labels.mjs` (shared with `applyLocaleNav`). The five inline `onclick` handlers are dropped: ChromeBehavior already handled those clicks. `tests/unit/r9-chrome.test.ts` (19 cases). **No page in the build has an inline event-handler attribute now.** Not covered: the 404 document (`lib/v52/not-found-document.ts`), a standalone HTML string the proxy serves without React or ChromeBehavior, keeps its own chrome copy and needs its inline handlers until it gets a small script of its own |

**Coverage:** all 44 catalog page bodies (123 page/locale pairs) and the chrome render from typed content; `tests/unit/r9-coverage.test.ts` fails if a catalog page would fall back to the HTML-string path. Nothing in the app renders catalog HTML any more except the standalone 404 document.

**For R10 (enforced CSP):** with no inline handlers left, `script-src` without `'unsafe-inline'` needs nonces (or hashes) only for the remaining inline scripts: Next's bootstrap, the one-line `js` class script and the Noto stylesheet loader (JSON-LD blocks are not executed); plus the 404 document's handlers.

## Retiring a family (after its route has rendered the component through one release)

1. Make the JSON the source of truth: copy edits go to `content/v52/pages/<family>.json`, not the catalog.
2. Remove that family's `main` from `catalog.json` in an apply-script-style commit, updating the apply scripts' `--check` expectations for the removed bodies (their provenance stays in git history and in the JSON).
3. Delete the extractor's `--check` from the tests (there is no catalog to compare with). Keep the component tests.
4. Move the family's rules out of `scoped.css` into a component stylesheet.

When all families are retired, `scoped.css`, `presentPublicHtml` and the string rewrites are deleted. CSP `script-src 'unsafe-inline'` can then go (R10), and the remaining render-blocking CSS is just the bundled sheets (R12).

## Doing the next family

```bash
# 1. Write the strict extractor and run it
node scripts/v52/extract-<hub>.mjs
# 2. Write lib/v52/pages/<hub>.ts (types + loader) and a component
#    (fixed schema when the layouts agree, as for services and cases; otherwise a content tree via
#    scripts/v52/content-tree.mjs + ContentTree.tsx, as for products and solutions)
# 3. Add tests/unit/r9-<hub>.test.ts (copy r9-cases.test.ts, or r9-legal.test.ts for an id list)
npx vitest run tests/unit/r9-<hub>.test.ts
# 4. Switch V52Screen for the family; then the full gates
npm test && SITE_ENV=production npm run build && node scripts/v52/assert-cp1-build-output.mjs --expect=production --checks=nav,notes,routes && node scripts/v52/assert-known-baseline.mjs --part=html
npm run build && npx playwright test --project=chromium --trace off
```

## Copy flagged during migration (not changed: rule 1)

- `cases/{property,education,food-and-beverage,hospitality}` (en): the note under the booking CTA still reads "Email business@fimmick.com with your enquiry; we will discuss a suitable time separately. An email enquiry does not confirm a meeting." The CTA now opens the on-site booking form (audit fix 2), so this note needs an approved rewrite (in `content/v52/pages/cases.json` once the family is retired).
