# Owner-fill checklist

Items in this list must not be invented by Claude Code, copy agents, or this pack. Leave existing `待確認` placeholders and `[bracketed]` draft facts as they are until the owner answers in writing and, where relevant, an `evidence-tracker.csv` row is marked Approved.

Date: 2026-12-04 (Asia/Singapore, UTC+8)

## Decisions still open (`decisions.csv`)

- **D1 — Home hero.** The enhanced Home keeps the current “three jobs” structure (option C in the original review) and adds two ways in plus three business loops below the fold. Confirm if the locked hero must stay exactly as today.
- **D2 — Prices.** This pack publishes no fees, anchors, or pricing matrices. The only allowed default, if you later want a line on a service page, remains “Fixed fee, quoted after a 20-minute call”.
- **D3 — Scan CTA and “free”.** The enhanced pack uses **GEO readiness scan** / **GEO 就緒度體檢** and does **not** promise that the scan is free. If you confirm in writing that the scan is offered without charge, that wording can be restored as a factual statement about the scan itself (still not a time-limited free-trial offer). CTA order in this pack is: 20-minute call and GEO readiness scan, side by side, with the scan no longer labelled “free”.
- **D4 — Readiness-line frequency.** Honesty lines are kept on Home, Products, GEO, Scan and related solution pages. Confirm if you still want a single line per page plus a methodology page.
- **D5 — Client logos / testimonials / figures.** Still not in the corpus. Do not add named clients (including press-era names) without current written permission.
- **D6 — Starter offer names and durations.** Draft names in `02-REVIEW.md` stay bracketed. The former unofficial implementation-pack / sprint public names were replaced in live copy by **GEO / AI SEO implementation pack** / **GEO / AI SEO 工作包**.
- **D7 — Group companies.** About now lists the sister brands and adds the data-isolation statement, and distinguishes **FIMMICK CRM** (sister brand) from **AI CRM** (official product). Confirm footer treatment.

## Evidence still “To collect” (`evidence-tracker.csv`)

1. Founding year (2008) and years-in-business wording — **aligned 2026-12-04 with Tess QC and FIMMICK Company Credential v2.** Enhanced About now says **18+ years** / 「18 年以上」, with **since 2008** / 「2008 年起」. Keep this wording unless Credential v2 is later revised.
2. Office and contact-point list (already in company facts; only change if a fact is wrong).
3. Awards: name, category, year — not on the public pages.
4. Brands-served count.
5. Client logo permissions.
6. Testimonials.
7. Outcome figures for anonymised cases — cases stay unquantified.
8. FIMMICK’s own GEO scan before/after — sample report figures on screen must stay labelled as illustrations, not results.
9. Scan grade bands and methodology `toConfirm` items.
10. Starter-offer durations and price anchors.
11. Team size or number of specialists.
12. **Legal placeholders** (see below).
13. Leader photos.

## Legal placeholders — do not fabricate

The 繁中 Cookies page is now a full translation of the English policy. These legal facts are still marked **待確認** in 繁中 Privacy and Data Deletion (and may be unresolved in the English legal source). Do not invent:

- Retention periods for Meta platform data, or other categories still marked 待確認
- How many days Fimmick Limited takes to complete a deletion request
- Vendor-specific deletion methods that have not been confirmed
- Company registration numbers, named DPO, or additional legal contacts not already published (`info@fimmick.com` is already on the pages)
- Cookie / privacy “Last updated” dates, other than keeping the existing May 2026 wording until legal revises them

## Product / routing confirmations (non-legal, but owner-visible)

- Confirm go-live of the **required 301** `/products/ai-buyer-os` → `/products/ai-gtm-os` in all locales. In this pack, corpus filenames and `route` values already use the target `/products/ai-gtm-os`; the live JSON key / old slug remains `ai-buyer-os` until the Draft PR renames it and the 301 ships.
- Confirm whether to also 301 `/products/aip` and `/products/crm-ops` (optional; display names are already correct).
- Confirm whether the GEO readiness scan may again be described as free (D3).

## Pack-side suggestion (not a filled legal fact)

- `chrome.json` footer may add a data-deletion link. Do not invent retention periods, vendor names, or deletion SLAs to support that link.
