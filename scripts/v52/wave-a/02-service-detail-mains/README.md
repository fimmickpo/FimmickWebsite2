# Item 2 — 10 service detail `main` drafts (EN / 繁 / 简)

Status: **DRAFT only**. Not applied to the repo.

## What was empty on head `23cb144`

- Catalog keys exist for EN and 繁 (`content/v52/catalog.json` → `pages.services/<slug>`), with title and description, and **`main` length 0**.
- R2.10 only lengthened two EN descriptions (`digital-experience`, `customer-experience`); empty mains were not filled. Those longer descriptions are kept.
- `content/v52/catalog.json` **has no zh-hans keys** for these 10 detail pages (only the services index).
- All 10 slugs are in `lib/v52/routes.ts` `v52ServiceIds`, so EN / 繁 already render the V52 catalog (currently an empty `main`).
- **zh-hans `/services/*` is a preserved legacy path** (`preservedHansPath` returns true for all `/services/`). Today, 简 detail pages still render the older `content/services.ts` template, not the catalog. Applying these 简 catalog mains will also need a later route change (Codex, after Fiona QC and a Willy push card). That code change is not part of this draft.

## Model

Filled V52 service pages on this head: Digital Marketing, SEO / GEO / AEO, CRM & Sales Automation, Marketing Automation, AI Training & Enablement.

Shared structure (copied exactly):

- `.detail-wrap` > eyebrow (`lang="en"` product/service display name) > `#service-body`
- scope note (the locked “starting point, not a fixed package” paragraph, already on filled pages)
- H1, intro, Who this is for, A proposed approach (3 bullets), Outputs to agree, What to bring, Your team decides
- CTA block: “Define the work before choosing the solution.” / 「先釐清工作，再選擇方案。」 / 「先厘清工作，再选择方案。」 plus “Book a 20-minute call” / 「預約 20 分鐘諮詢」 / 「预约 20 分钟咨询」 (`mailto:business@fimmick.com`)
- Back link to the services directory. **No hash** — these 10 slugs are not listed as cards on the services index in any locale (the index only lists the four filled services plus AI Transformation). Adding index cards would be a scope expansion; flagged for Fiona.

## Source of meaning (no new facts)

Body meaning is taken from:

- the existing catalog title (used as the H1)
- the existing catalog description where it already adds meaning (the two R2.10 EN descriptions)
- `content/services.ts` summaries, process themes, inputs and review responsibilities

Omitted from `services.ts` (not used on public draft strings): Hong Kong SEO titles; day counts and quantities (for example “days to assemble”, “200 products”, “20 creators”); fees, licences, prices, trials, payments; unpublished product names (Customer Ops, Website / CMS, WhatsApp AIGC); Insight Discovery (subtitle stay/go is out of scope); sample tables; “Medusa” or other frameworks; guarantees of results, reach, rankings or mentions.

Locked wording used from the start (so these new mains do not add 審批 / approve leftovers): “Your team decides” / 「由您的團隊決定」 / 「由您的团队决定」; “review” / 「審閱」 / 「审阅」; “confirmed” facts or answers where `services.ts` meant signed-off source material; “Integrations are arranged per project.” / 「所需系統按項目接駁。」 / 「所需系统按项目接驳。」

Existing EN / 繁 titles and descriptions are unchanged.
