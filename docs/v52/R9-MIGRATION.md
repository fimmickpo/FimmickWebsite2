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

**Coverage:** all 44 catalog page bodies (129 page/locale routes, including the six zh-Hans routes that render English content) and the chrome render from typed content; `tests/unit/r9-coverage.test.ts` fails if a catalog page would fall back to the HTML-string path. The catalog bodies are retired (below); nothing in the app renders catalog HTML. The extractor and test names in the table above are historical.

**R10 (enforced script policy), done:** every prerendered page carries a `<meta http-equiv="Content-Security-Policy">` with `script-src 'self'`, the SHA-256 of each of its inline scripts, `blob:` (the hero script) and the Google hosts: no `'unsafe-inline'` (`scripts/v52/csp-meta.mjs` after the build, policy in `lib/csp.mjs`; the GTM snippets that next/script creates are hashed from `lib/analytics/gtm-snippets.mjs`). Nonces would need dynamic rendering of every page; hashes keep them static. The 404 document carries its own policy, and its menu handlers became one hashed script. CI checks every page (`csp-meta.mjs --check`); `tests/e2e/csp.spec.ts` fails on any violation. **Correction (R12 follow-up):** until the commit after `9a9e1e4`, `csp-meta.mjs` walked `.next/server/app` only. On Vercel, Next 16's deployment adapter writes the deployable HTML to `.next/output` inside `next build` and leaves `.next/server/app` empty, so the step wrote into 0 pages there without failing: the meta policy was verified locally but never deployed (the header CSP directives were). It now resolves files with `resolveHtmlArtifacts`, like `stamp-locale-hrefs.mjs`, fails when it finds no HTML, and `tests/unit/postbuild-adapter-layout.test.ts` runs it on an adapter-layout fixture. The same miss made `home-font-hints.mjs` fail the `cb32a4d` and `9d17f0c` deployments (ENOENT); it uses the resolver too. Earlier note: with no inline handlers left, `script-src` without `'unsafe-inline'` needs nonces (or hashes) only for the remaining inline scripts: Next's bootstrap, the one-line `js` class script and the Noto stylesheet loader (JSON-LD blocks are not executed); plus the 404 document's handlers.

## Retirement (done, 22 Nov 2026)

The catalog bodies and chrome were retired once every family had rendered from typed content with a proven equivalence:

1. **Golden first.** `tests/unit/r9-golden.test.ts` recorded a fingerprint (token count + sha256 of the browser-normalised token stream) of the published output of every page body (including the six zh-Hans routes that render English content) and the chrome, while the equivalence suites still passed. It is now the regression guard; a reviewed change refreshes it with `UPDATE_R9_GOLDEN=1`.
2. **Vocabulary kept.** The extractors' closed vocabularies moved to `lib/v52/pages/vocabulary.mjs`; `tests/unit/r9-vocabulary.test.ts` checks every content tree against them, so the JSON cannot grow an element, class, attribute, link or slot the family never had.
3. **Catalog stripped.** `content/v52/catalog.json` keeps routes, titles, meta descriptions and provenance (511 KB → 29 KB); `main` and `chrome` are gone. `V52PageBody` renders every page; there is no HTML-string fallback.
4. **Scripts retired.** The extractors (`extract-*.mjs`, `content-tree.mjs`), the one-time importer (`prepare.mjs`, `refine-hans.mjs`), and the catalog apply scripts (`wave-a`, `t839`, `t979u`, `t1113`, `classify-public-notes`, `emit-not-found-chrome`) are deleted; git history keeps them. `t1112-decisions-apply.mjs` keeps only its EDITS record (its CLI refuses to run). `t979u --meta-from-build` became `scripts/v52/zh-hans-meta-from-build.mjs`.
5. **Copy assertions kept.** The tests that asserted approved copy against the catalog bodies (t839, t979u, t1112, t1113, wave-a, v52, booking, scan-lead, llms, meta-descriptions, cp2-scope) now assert it against the published output (`tests/helpers/published.ts`). Where the catalog held draft text the public pass never published (the Content Calendar and Ad Copilot overview feature lists, status pills, hold chips, sample sections), the tests now assert that it is absent; that draft text is in git history.
6. **Consumers moved.** `content-file-check` reads the published site (`siteFromBuild`, from a production build); the Noto subset covers `content/v52/pages/*.json`; the hero Roboto subset reads `home.json`. The 404 document keeps its own chrome copy, and `tests/unit/cp2-scope.test.ts` holds it equal to the site chrome.

7. **`scoped.css` bundled.** `public/v52/scoped.css` (71 KB, unhashed, revalidated on every visit) became `app/styles/v52-scoped.css` (since split and pruned by R12, below), imported last in `app/[locale]/layout.tsx`: Next serves it hashed, minified (11.8 → 10.4 KB gzip) and immutable. The layout also imports the home screen's CSS module just before it, so the bundled order is exactly the old one (the three existing chunks keep their hashes, and the scoped rules sit where the old link was, after them). The standalone 404 document inlines the same rules first, where it used to link the file.

Copy changes are now edits to `content/v52/pages/*.json` (README, "Changing copy, routes or chrome").

## R12: v5.2 CSS pruned and split

`app/styles/v52-scoped.css` (72.8 KB, 628 rules, loaded on all 1,387 pages) is now two sheets:

- **`app/styles/v52-chrome.css`**: tokens, base, buttons, header, dropdowns, mobile menu, sticky bar, footer, the `.legacy-main` offset, reduced-motion and print rules, and every rule the chrome and the page bodies share. The layout imports it where `v52-scoped.css` was. The standalone 404 inlines only this sheet (`v52ChromeCss`), since it has the chrome but no page body.
- **`app/styles/v52-pages.css`**: rules that only match inside a `.v52-page` body. Each route that renders `V52Screen` imports it as its first import, so it follows the layout sheets and precedes the route's own sheets (diagrams, examples), as `v52-scoped.css` did. Only those 17 route files load it; the other ~1,260 pages (knowledge hub, events, case studies, platform, industries…) no longer download it.

**How the split and prune were decided.** A one-off Playwright pass loaded all 120 v5.2 pages and two of every other page type per locale, plus the 404 (222 pages), at 390 px and 1280 px, in three states each (default; mobile menu or desktop dropdown open; scrolled to the bottom). For every selector it recorded whether anything matched it, and where: inside `.v52-chrome`, inside `.v52-page`, or elsewhere. Dynamic pseudo-classes and pseudo-elements (`:hover`, `:focus-visible`, `:target`, `::before`…) were stripped before matching, so a hover rule counts as used when its element exists.

- **Pruned:** 266 rules and 287 selectors that matched nothing. Every class or id they name is either absent from the v5.2 sources (draft ribbons, TBC tags, waitlist dialog, pricing plans, scan results mock-up, dashboards, `legal-page` / `service-detail-page` / `finish-page` / `new-pages-scoped` scopes from before R9) or belongs to content no page renders (pending-note `.tbc` chips, `.concept-chip`, `.tagwrap` and `.sample`, which the public pass strips). The two forms render fixed markup, and the JS-toggled states (`is-open`, `is-scrolled`, `is-visible`, `is-collapsed`, `is-shown`, `data-menu-open`) are kept.
- **Split:** a rule that matched inside the chrome (or outside both, like `.legacy-main`) went to `v52-chrome.css`; a rule that matched only inside page bodies went to `v52-pages.css`. Each file keeps the original rule order.

**Proof.** The same pass recorded every element's full computed style (and `::before`, `::after`, `::marker`, `::placeholder`) on all 222 pages × 2 viewports × 3 states, before and after, on `next build` output: no element differs (1,332 page states). Two runs of the old build were identical first, so the comparison has no noise. The pass ran with reduced motion and did not hover or focus anything; the split keeps each sheet's rule order, and only the relative order of a chrome rule and a page rule changed, which the default-state comparison covers for every property they set.

| | Before | After |
|---|---|---|
| v5.2 CSS on a v5.2 page | 72.8 KB (12.2 KB gzip) | 17.0 + 25.3 KB (4.0 + 4.8 KB gzip) |
| v5.2 CSS on any other page | 72.8 KB (12.2 KB gzip) | 17.0 KB (4.0 KB gzip) |

**Guard.** `tests/unit/r12-css.test.ts` fails when a selector in either sheet names a class or id the v5.2 sources (content trees, components, `lib/v52`) never produce, so a rule cannot outlive its markup; it also checks the import placement above and that the 404 inlines the current chrome sheet. Both sheets are edited directly; nothing generates them.

### CSS inlined, font preload (R12 lab performance)

`next.config.ts` sets `experimental.inlineCss`: each prerendered page carries its route's bundled CSS as one `<style data-precedence="next" data-href="…">` in `<head>`, in the same order the `<link>`s had, instead of 4–7 render-blocking stylesheet requests. The locked hero sheet followed (below), so no page links a stylesheet any more.

Lighthouse 13.5 mobile, medians of 3 runs on a production build of this branch:

| Page | LCP, real throttling (DevTools), links → inline | FCP, simulated, links → inline | LCP, simulated, links → inline |
|---|---|---|---|
| /en/products/geo | 2,159 → 1,001 ms | 1,230 → 965 ms | 3,054 → 2,848 ms |
| /en | 2,162 → 1,802 ms | 1,219 → 1,071 ms | 2,588 → 2,439 ms |
| /zh-hant/products/geo | 2,327 → 1,124 ms | 1,229 → 960 ms | 2,513 → 2,387 ms |
| /en/platform | 2,317 → 1,255 ms | 1,217 → 956 ms | 3,030 → 2,913 ms |

With real throttling, LCP now lands on the first paint on the detail pages. The simulated LCP stays near 2.4–2.9 s because Lighthouse's simulation counts every request that starts before LCP, and Next's own runtime chunks (about 180 KB, low priority, non-blocking) start before it; the observed (unthrottled) LCP is about 140 ms after the first byte. The CI Lighthouse gate on `/en` reads a median of 96 (baseline 94).

**Cost.** The HTML of a detail page grows from about 15 KB to 60 KB gzip, because Next also carries the CSS in the RSC payload. A first view downloads about 9 KB more in total, with one round trip fewer; a repeat view no longer reuses cached CSS files. Client navigations reuse the layout segment's CSS within a session.

**Fonts.** Roboto, the Latin face and the LCP font on English pages, was already preloaded (`next/font/local` emits `<link rel="preload" as="font">`), and it starts with the document. Noto Sans TC is not preloaded on purpose: it is ten range subsets of 15–130 KB with `font-display: swap`, and with real throttling the zh-Hant LCP lands on the first paint, so a preload would only take bandwidth from the page.

**Checks.** The R12 computed-style pass (222 pages × 2 viewports × 3 states) differs from the linked build only in the position of Next's route announcer in `<body>` and, once, in the zh-Hans home hero's canvas and video size, which `hero-c2.js` measures at run time (three reruns gave the original value). `tests/e2e/perf.spec.ts` 8.2.3 and `scripts/award-2/bytes.mjs` count inline CSS as well as links. If `style-src` is ever enforced, the inline `<style>` needs a hash, as the scripts have (R10).

**Home hero sheet inlined, Simplified hero font preloaded.** `public/hero-c2.css` and `public/v52/hans-hero.css` moved to `app/styles/` and are imported by the home route after `v52-pages.css`, where their `<link>`s used to load, so they are inlined with the rest. The hero sheet's asset URLs became root-absolute (`/assets/hero/…`, the same files the relative paths resolved to from `/hero-c2.css`); its rules are otherwise unchanged, and `hans-hero.css` only matches `[data-lang="zh-hans"]`. The computed-style pass shows no element difference from the linked build on all 1,332 page states. Measuring the home pages then showed the hero H1 (font-display: block) waits for its face: the English Roboto hero face was already preloaded, but the Simplified H1's bold `C2TC` face (95 KB) was found only after the first layout. It is now preloaded on `/zh-hans` only (Traditional draws its hero with the site Noto).

| Home (Lighthouse mobile, medians of 3, real throttling) | Hero sheet linked | Inlined | + zh-Hans bold face preloaded |
|---|---|---|---|
| /en FCP / LCP | 1,380 / 1,802 ms | 1,064 / 1,912 ms | 1,084 / 1,867 ms |
| /zh-hant FCP / LCP | — | 1,274 / 1,274 ms | 1,287 / 1,287 ms |
| /zh-hans FCP / LCP (score) | — | 1,297 / 3,755 ms (85) | 1,315 / **2,700 ms (92)** |

`/en` LCP is set by the hero face itself (32 KB, preloaded, sharing the start with the 41 KB site Roboto that `next/font` preloads on every page); `app/fonts.ts` is a protected file, so that preload is removed after the build instead: `scripts/v52/home-font-hints.mjs` (in `npm run build` and both CI builds, with a `--check` step) drops it from the English and Traditional home pages, where it only competed with the hero faces. The face still loads (header, footer, the sections below the hero), from the inline CSS, about 0.4 s later. Medians of 5 alternating runs, real throttling, LCP with → without:

| Home | With the site Roboto preload | Without |
|---|---|---|
| /en | 1,857 ms | **1,778 ms** (every run better) |
| /zh-hant | 1,263 ms | **1,156 ms** (every run better) |
| /zh-hans | **2,745 ms** | 3,088 ms (every run worse) |

`/zh-hans` keeps it: without the hint the late Roboto request competes with the bold C2TC face its H1 waits for. CLS stayed 0 in every run. Every route is fully static (`revalidate: false`), so no runtime render overwrites these post-build edits (or the R10 script policy).

## Copy flagged during migration: resolved (23 Nov 2026)

The note under the booking CTA on `cases/{property,education,food-and-beverage,hospitality}` (en) and the intro under the contact H1 (en, zh-Hant, zh-Hans) said to email for a time ("…we will discuss a suitable time separately. An email enquiry does not confirm a meeting."), right beside the on-site booking form. The approved rewrite points to the form first and email second:

- EN: "Prefer email? Write to business@fimmick.com and we'll reply to arrange a time."
- zh-Hant: 「想以電郵聯絡？請寫信至 business@fimmick.com，我們會回覆並安排時間。」
- zh-Hans (from the zh-Hant line through `lib/hans.ts`): 「想以邮件联络？请写信至 business@fimmick.com，我们会回复并安排时间。」

The contact meta description quotes the new line (verbatim provenance), as does `llms.txt`. The form's status line still says a request does not confirm a meeting (`lib/v52/booking.ts`). The R9 golden fingerprints changed for exactly these 7 page/locale pairs.
