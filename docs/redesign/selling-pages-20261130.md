# Product and solution pages as selling pages — 30 Nov 2026

Willy, 30 Nov 2026: "Revise the content on every products and solutions pages … it seems not a selling page …
we should have a selling and how we solve customers' problem."

## What changed

Every product and solution page now leads with the customer's problem and how FIMMICK solves it, then shows
the proof. The limits each product must state are kept, but gathered into one short "you stay in control"
block instead of opening the page.

Product page order (v5.2 pages: GEO / AI SEO, AI Website / AI eCommerce Site, AI Social Listening / Insight
Discovery, FIMMICK AI Platform with AI Content Studio, AI CRM, AI Ops; and AI Content Calendar, AI Ad Copilot):

1. **Hero:** an outcome headline; a lede that states the problem, then the product's locked one-line intro;
   the booking CTA (`#hero-cta`), plus the free scan where it is relevant.
2. **The problem:** three pain cards in the customer's words.
3. **How it works:** steps, each tied to a verified function.
4. **Proof:** the captured screens and the 60s film (moved below the steps: proof, not the opener); the
   features block (`product-features-*`, the lists Willy trimmed to captured rows on 30 Nov, retitled).
5. **In client work:** a link to a published, anonymised case where one fits.
6. **You stay in control:** the required limit lines, once.
7. **Questions** (approved FAQs kept) and the closing CTA, which says what the call covers.

Solution pages: the two v5.2 scenario pages (Property, Management) drop "could use" / "In this scenario" /
"Proposed process" for outcome headlines and plain steps; Property links the property case. The four
older solution pages keep their template; their errors are fixed (below).

## Sources and rules (nothing invented)

- Facts: the of-record form `FIMMICK-12-products-filled.md` (sha `144c9d10…f1af`) — locked names and one-line
  intros, verified function rows, verified flows, and each product's explicit limits. Line refs:
  GEO L142–L149, L236; AI Website L266, L354–L356; Content Studio L468, L471–L473; Calendar L590–L595;
  Ad Copilot L621, L710–L712; Social Listening L738, L744–L746; AI CRM L853, L859, L940–L944;
  AI Ops L971, L1058–L1064; Platform L1089, L1177–L1178.
- Kept rules: L148–L149 readiness wording in every paragraph that mentions the scan; L859 on AI CRM; no
  AISO / AIMax; no WhatsApp, real-time, complete coverage, competitor screening or Share-of-Voice on
  Social Listening; no auto-send / auto-publish / auto-approve, no ads or budgets changing themselves, Meta
  not implied unsupported (analysis covers Google Ads and Meta Ads, L710); no canvas / MP4 / team-review
  claims for Content Studio; the Xiaohongshu note and the on-screen 「權限模式：每次確認」; demo numbers never
  presented as results; brand §6.6 (no hype words, no "alerts", "guarantee" only negated).
- Cases are quoted as written: anonymised, no performance figures, and no product named that the case
  does not name.
- zh-Hans is generated from the zh-Hant copy with the site's converter (`lib/hans-table.ts`), then the locked
  Simplified intros (form L144, L268, L740, L855, L973, L1091), the locked readiness wording and Mainland
  usage (智能体, 运营, 模块, 链接, “ ” quotes …). The zh-Hans feature lists and pinned sentences are kept as they were.

## Corrections on the older solution pages

- Market Intelligence: the FAQ said GEO "checks how AI assistants answer" questions; it measures readiness
  (now with the L149 wording).
- Content Production: removed the unverified "editing an approved item sends it back for review" and
  "every draft shows its source facts" claims.
- Customer Engagement: the retired name "Customer Ops" is now AI CRM; the auto-send FAQ now says a person
  sends each reply.
- Website Operations: the FAQ no longer says updates can go live automatically.

## Decisions this supersedes

- t1112 (12 Nov) Social Listening H1: wording kept; the H1 now carries the shared `scan-h1` class
  (`SUPERSEDED` in `scripts/v52/t1112-decisions-apply.mjs`).
- cp2-scope: the AI Ops page no longer carries the GEO scan button (not an operations product); the test now
  checks that no scan link points at the English page.
- Meta descriptions for the rewritten pages quote their new lede sentences (the "no new copy" rule holds).
- Kept on purpose: the AI Ops "Operational reports" and "member entry point" items (Willy, 13 Nov, t1113),
  the GEO Save PDF sentence and the AI Content Studio call note (t839), the CRM consent section, and the
  Management F01 paragraphs (t1112).
