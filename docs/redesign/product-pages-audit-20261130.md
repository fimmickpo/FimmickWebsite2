# Product pages audit against the 30 Nov AI product pack

Date: 30 Nov 2026 (HKT). Status: review findings plus one draft change, which shows in review builds only. Nothing here is published or approved.

Inputs:
- `FIMMICK-ai-images-and-videos.zip` (33 of-record stills, 4 GEO buyer remakes, four 60s v3 videos; all sha256 values match its `SHA256SUMS.txt`)
- `FIMMICK-ai-products-shared.zip` (sha `0c931bf3…9caa`, matches `MANIFEST.md`): `ALLOW-LIST.md`, `MOTION-SPEC.md`, `BRIEF.md`, buyer pack
- FIMMICK Brand Guideline v0.3.4c (pp. 32–36: mode, cards, caps, web tokens)

Later on 30 Nov the 12 product zips arrived (`NEW-001`…`NEW-012`). All 12 match `SHA256SUMS.txt`, and the form inside each, `FIMMICK-12-products-filled.md`, matches its of-record sha `144c9d10…f1af`. The copy on the GEO, Studio, CRM, Calendar and Ad Copilot pages was re-checked against the form lines themselves (L148–L149, L236–L242, L468–L475, L584–L595, L709–L713, L859, L940–L945).

## What the current layout does well

- The tokens in `app/styles/tokens.css` already match guideline p.34 exactly. White text never sits on `#EB008B`, and the site uses no `#1F2937` or `#0B1220`.
- Cards use a 16 px radius and a 1 px `#E6E6E4` border. Headings are in sentence case, Chinese copy is written in 書面語 with 您, and there is no C2 hero, particles or tagline.
- The GEO page already carries the readiness disclaimer that form L148–L149 requires.
- None of the 375 px to 1440 px pages scroll sideways.

## Problems found

### 1. Product visuals are drawn mock UI, and they show things the pack forbids (high)
`components/v52/demos/ProductDemo.tsx` (the walkthrough at the top of geo, aip, crm-ops, ai-website, social-listening and property-tools, and the thumbnails on `/products`) draws its own product screens, labelled "Sample".

The allow-list says: "Do not invent UI or functions. Do not draw fake product screens." It also bans showing actions as completed (approved, sent, scan done) and bans animating scores.

The current demos break those rules in these places:

| Page | What the drawn demo shows | Rule it breaks |
|---|---|---|
| GEO | A scan in progress ("Checking…"), a score that goes from 58 to 74, fixes marked "Applied", "Now passing" | No scan shown as completed, no score animation; 62 and 72 are illustrations, not results |
| FIMMICK AI Platform | A post marked "Approved by your team", with Approve, Edit again and Do not post buttons | No approval shown as completed; the runtime screens are still 待確認 |
| AI CRM | "Confirmed by a person", "Approved by Account manager, 10:24" | Buttons must stay unpressed; showing an approval needs form L859 quoted |
| `/products` hub, AI Ops card | A drawn "AI Ops" console with approval counts | NEW-008 must be left out; its stills belong to client B's back office and are not official UI |
| AI Website, Social Listening | Drawn screens | NEW-002 and NEW-006 have no official screens (HOLD) |

### 2. Real captured screens exist but are not used (high)
The pack contains allow-listed stills for GEO, AI Content Studio, AI Content Calendar, AI Ad Copilot, AI CRM and FIMMICK AI Platform. The site shows none of them, so every product looks equally speculative, including those that have real screens.

### 3. Some feature lists claim functions the form marks 待確認 (medium)
- **AI Content Studio** (`/products/aip#creativemax`, and the `/products` card): the lists include "free-layout canvas with layers and a timeline", "image animation", "Image and MP4 output" and "for your team to review". The allow-list says these rows (L469, L470, L474, L475) are 待確認, and the site must not imply canvas, MP4 export or team review were captured.
- **AI CRM**: the lists include "An entry point to the AI Ops staff workspace" and "AI Ops filters…". The sidebar "AI Ops" item is not NEW-008, and this wording blurs the two products.
- **GEO**: the features grid includes "Sign in with Google or a magic link", "Pro plans", "The paid plan includes client reports". The claim and login screens (L238) are 待確認 in the pack, and no captured still shows the paid tiers.

**Done 30 Nov 2026 (Willy: "trim the feature lists to captured rows").** Each list now keeps only the form rows that have a captured still:
- **GEO:** L236 scan, plus personalisation (on the scan page), check groups and evidence notes (L241 sample report), and the readiness limit. The zh-Hant line is now form L149 verbatim (it said 體檢 instead of 掃描).
- **AI Content Studio:** L468, L471, L472 and L473 (asset library only; the product tab is 待確認). The section intro, the `/products` and home cards, and `llms.txt` lost the canvas, retouching, animation, music, MP4 and team-review claims.
- **AI CRM:** L940–L944. Revenue Desk, quotes, job sheets, CSV, AI Ops, reports and settings are gone (sidebar names only, or not captured).
- `tests/unit/t1113-features.test.ts` now asserts the trimmed lists; it previously pinned the t1113 Pro-plan, client-report and CSV items.

### 4. The `/products` hub is uneven (medium)
- Six cards have a drawn preview and six have none.
- AI Content Studio, AI Content Calendar and AI Ad Copilot have no page link. AI Content Studio alone has a full-width "Book a 20-minute call" button inside its card.
- Calendar and Ad Copilot have allow-listed stills but no page to put them on.

### 5. GEO page repeats itself (low)
- "When you want help beyond the scan" is followed straight away by a boxed "Want help beyond the free scan?" that says the same thing.
- "What our GEO / AI SEO scan measures" repeats the disclaimer already stated under "A clear measure".

### 6. Pre-existing hydration warning (low, technical)
On zh-hant and zh-hans pages, the `<html>` CJK font stylesheet's `media` switches from `print` to `all` before hydration, and React logs a mismatch. This happens on every Chinese page and predates this change.

## Change made (draft, review builds only)

`lib/v52/demos/screens.ts` with `components/v52/screens/ProductScreens.tsx`. On review builds (any `SITE_ENV` other than `production`), the drawn walkthrough on these three pages is replaced by a "Product screens" block of real captured stills:

| Page | Stills (allow-list id, form line) |
|---|---|
| `/products/geo` | WA-GEO-01 buyer 01 (L236, the "72" is captioned as an illustration), WA-GEO-02 buyer 04 synthetic report shown at full height (L241). Both captions carry L148–L149 verbatim (zh-hant). |
| `/products/aip` | WA-PLT-01 (L1177), WA-PLT-02 (L1178); AI Content Studio WA-STU-01…04 (L468, L471, L472, L473) |
| `/products/crm-ops` | WA-CRM-01 (L940), WA-CRM-04 (L943), WA-CRM-05 (L944) |

How the block follows the brand and motion rules:
- Mode A cards (p.32): white card on the `#F5F5F4` surface, 16 px radius, 1 px `#E6E6E4` border, no shadow.
- Each still is the original PNG, byte for byte, shown whole. There is no `overflow:hidden`, no max-height and no crop.
- Motion is the card entrance only: 400 ms, opacity plus a 12 px rise, played once. Reduced motion shows the cards static.
- A dashed "Draft for review — not published" chip sits on the block.

How the draft is kept out of production:
- Production output is unchanged.
- `tests/unit/r9-golden.test.ts` now fingerprints production output, and it still matches the existing golden exactly.
- `tests/unit/product-screens.test.ts` checks four things:
  - every file's sha256 and dimensions match the of-record still;
  - none of the HOLD, delivery-GEO or Platform 04/05 stills is used;
  - every GEO caption carries L148–L149;
  - only locked product names are used.

Left out on purpose:
- The five HOLD stills: GEO 02, Calendar 01 and 03, CRM 02, Ad Copilot 03.
- CRM 03, which shows an approval; its caption must quote form L859, which was not in the pack.
- Platform 04 and 05, all AI Ops stills, delivery GEO, and the 60s videos. The videos are delivered v3 assets, but the pack does not clear them for web use.

## Suggested next steps (each needs a named decision)

1. ~~Approve the draft screens block~~ (approved by Willy, 30 Nov 2026): the captured screens now show in every build on GEO, FIMMICK AI Platform (with AI Content Studio) and AI CRM, without the draft chip, and the drawn walkthroughs and `/products` previews are deleted from the code (`DemoPlayer`, the drawn GEO screens and the demo specs). The `/products` cards for those three show their first captured screen as a thumbnail: the whole frame resized to 920 px WebP, with no crop, mask or fade. No drawn product UI is left on the site.
2. ~~Replace the drawn demos on AI Website and Social Listening~~ (done 30 Nov 2026): both now show their four published process steps as text only (`NEW_PROCESS_COPY_FOR_APPROVAL`, `ProductProcess`), with no drawn screen, figure, status or button, and their drawn thumbnails are gone from the `/products` cards. AI Ops (`/products/property-tools`, NEW-008) got the same treatment the same day: text-only steps on its page, and no thumbnail on its `/products` card (its stills are a client's back office, not official UI). The only drawn walkthroughs left are GEO, FIMMICK AI Platform and AI CRM, which review builds already replace with captured screens.
3. ~~Make `/products` consistent~~ (done): thumbnails only for products with captured screens (GEO, AI CRM, FIMMICK AI Platform); none for text-only products.
4. ~~Give AI Content Calendar and AI Ad Copilot their own pages~~ (done, published 30 Nov 2026): `/products/content-calendar` and `/products/ad-copilot` in all three locales, from `content/product-drafts.ts`. They are listed in publicPages (sitemap, indexable, self-canonical), and the /products hub cards, the Products menu (desktop and mobile, and the 404 chrome), the solutions scenario tags, the home page links and `llms.txt` now point to them instead of the hub anchors. Captured screens: Calendar WA-CAL-05/06, Ad Copilot WA-ADS-01/02. Features list only captured rows (Calendar L590–L595, Ad Copilot L710–L712). Add WA-CAL-01–04 and WA-ADS-03 after re-capture.
5. ~~Trim the feature lists in problem 3~~ (done).
6. Once GM clears the re-captures, add the five HOLD stills. ~~CRM 03~~ added 30 Nov (review builds), captioned with the on-screen PROPOSED ACTION and form L859 verbatim.
7. ~~Add the four 60s v3 videos~~ (done 30 Nov 2026, every build): GEO and AI CRM after the walkthrough, AI Content Studio in the `#creativemax` section of `/products/aip`, AI Content Calendar on its page. Files are the delivered MP4s byte for byte (`content/product-videos.ts`, sha-checked); click to play, nothing loads before play, no audio. Subtitles are Traditional Chinese in the picture, so the transcript beside each film is the script's subtitle text per scene, marked `lang="zh-Hant-HK"`. Posters are the films' own title cards. GEO's note carries form L149. Note: the Studio and Calendar end cards quote their official one-line intros (canvas, animation, MP4; day views) with 「本片未示範該等步驟」, which is broader than the trimmed feature lists.
8. Merge the two GEO "help beyond the scan" blocks into one.

## Follow-ups found on 30 Nov 2026

- The Simplified Chinese table builder (`scripts/i18n/build-hans-table.mjs`) scanned only `.ts`/`.tsx`, so characters that appear only in JSON copy (`content/v52/pages`) or in the photo alt text (`assets-src/photography/scenes.json`) were never converted unless some `.ts` file happened to contain them. It now scans both; 46 pairs were added, which fixed leaked Traditional characters in photo alt text and captions on the Simplified solutions and services pages (著→着, 櫃檯→柜台, 綠→绿 and so on). The Noto Sans TC subsets were regenerated for the newly published Simplified characters.
- The Ad Copilot screen and feature copy said "alerts", which guideline §6.6 flags. It now quotes the screen's own 需要留意 ("what needs attention").
- Fixed 30 Nov 2026: on phones, the sticky "Book a 20-minute call" bar (`#stickybar`) sat outside any landmark once it appeared after scrolling (axe `region`; the repo's axe suite does not scroll, so it never saw it). It is now `role="region"` with its existing label, in the site chrome and the 404 chrome copy; `tests/unit/sticky-bar.test.ts` guards it.
