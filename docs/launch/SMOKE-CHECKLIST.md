# Launch smoke checklist (by hand, in a real browser)

Run after `verify-production.mjs` passes on `https://www.fimmick.com`. Use a desktop browser and a phone. Tick each line; any failure is a rollback trigger only if it is in the runbook's list, otherwise log it and fix it through a pull request.

## Every language (EN, 繁, 简)

- [ ] `/en`, `/zh-hant`, `/zh-hans`: the hero film plays (or shows its poster with reduced motion), and the headline is readable within about 3 seconds on a phone.
- [ ] The language switch keeps you on the same page in the other language.
- [ ] Products menu: twelve products in the published order (GEO / AI SEO first, AI SME Solution last); WhatsApp AIGC is not in the menu.
- [ ] Phone (390 px): the menu button opens the menu, Escape or the close button closes it, and nothing scrolls sideways.
- [ ] "Book a 20-minute consultation" opens the on-site request form at `/<locale>/contact#book`; the success message says a meeting is confirmed only after the team agrees a time; no Calendly anywhere.
- [ ] `/scan`: the "Run the free GEO scan" hero CTA jumps to `#geo-scan` and the secondary CTA jumps to `#results-call`; the URL field and the optional Industry/Region selects render; no control is disabled on load.
- [ ] Run one known public URL on `/scan` (in EN, 繁 and 简): a score, grade, bucket summary, prioritised fixes and expandable check details appear; the result states how many of the 20 checks were assessed; no login, account, saved-history, share-link or automatic-report promise appears.
- [ ] With `OPENROUTER_API_KEY` configured, the provider-backed checks (c18 factual density, c19 topical authority) are assessed unless the provider is unavailable; if the key is absent or the provider fails, those checks show as not assessed and are excluded from failure counts rather than counted as site failures.
- [ ] Scan errors: an invalid or private URL, an unreachable host and a sixth rapid scan each show their localized message (including the rate-limit message) and never a score, grade or fake result.
- [ ] From a result: "Print / Save as PDF" opens the print dialog and prints only the result (no header, nav, forms or buttons); "Scan another URL" clears the result and returns to a clean form; the optional consultation form below still posts to `/api/scan` and shows `#lead-sent` or the email fallback.
- [ ] Refreshing `/scan` does not display a saved scan and no share link/account promise is made; `/en`, `/zh-hant` and `/zh-hans` home pages still link to `/scan` with the consultation label during the MVP.
- [ ] Hero at 1440, 1280, 1024, 768 and 390 px: copy aligns with the page/logo grid, no text overlaps the orb or scroll cue, and no copy is clipped.
- [ ] At 1024 px the full header CTA is visible and not cut off in English; at 390 px the menu button and drawer replace it.
- [ ] Homepage product cards put copy above any loop; Play/Pause sits below the video frame and does not cover the subtitle band.
- [ ] The AI GTM OS product card links to its product page (its arrow is not dead text).
- [ ] One product, one solution and one service page: the FAQ opens and closes, the breadcrumb links work, and the page ends with the contact call to action.

## Search and AI readiness

- [ ] View source on `/en/products/geo`: one canonical tag, hreflang for en, zh-Hant, zh-Hans and x-default, and JSON-LD for Organization, Breadcrumb and Service.
- [ ] `https://www.fimmick.com/llms.txt` links pages on `www.fimmick.com`.
- [ ] Google Rich Results Test on `/en/products/geo` and `/en/services/seo-aeo`: no errors.

## Analytics

- [ ] Tag Assistant (or the GTM preview) shows one container load and one page view per page.
- [ ] The cookie banner appears on the first visit; declining keeps non-essential tags off.

## Keyboard (desktop)

- [ ] The first Tab shows "Skip to content" at the top left; Enter moves into the page.
- [ ] Tab through the header: every stop has a visible focus ring.

The automated versions of the last two sections are `scripts/a11y/keyboard-sweep.mjs` and the axe run in Playwright; they ran clean on the local production build on 8 Dec 2026 (see `docs/audit-2026-12/phase-2.md`).
