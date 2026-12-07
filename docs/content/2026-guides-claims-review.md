# Figures and claims in the 2026 Knowledge Hub guides: review list

Prepared 6 Dec 2026 for the content owner. Every item below is quoted from the published English body (`content/legacy/articles-en.json`). The zh-Hant and zh-Hans versions are translations of the same text and carry the same claims.

**Scope:** the 18 guides dated 6 Jun 2026. These are the only Knowledge Hub articles published after the relaunch, so they do not carry the "Archive article" note. That means a reader takes them as FIMMICK's current position.

**Why this matters:** the site's own rules say no unverified KPIs, client counts or ROI figures (see the case policy in `llms.txt`), and the project brief says nothing may be fabricated. The archive's "About FIMMICK" block, which carried "4,000+ AI agents for 500+ brands", is already removed at render (`lib/resources.ts`, award pass 3). The same claim still appears inside these guides.

## A. Company claims: removed

**Status:** the owner chose removal on 6 Dec 2026. PR #106 cuts these sentences at render in all three languages (`lib/unverified-claims.ts`). The same scan found the claim in four more guides, which #106 also covers: state-of-ai-marketing-asia-2026, fimmick-vs-salesforce-marketing-cloud, generative-engine-optimization-guide ("eight Asian markets") and koc-marketing-hong-kong-playbook ("eight Asian markets").

These state facts about FIMMICK that the rest of the site does not make.

| Article | Sentence |
|---|---|
| ai-workforce-vs-ai-tools | "FIMMICK has deployed over 4,000 AI agents across more than 500 brands in eight Asian markets." |
| ai-marketing-agency-hong-kong-guide | "[FIMMICK's AI Agent Platform] has deployed over 4,000 agents across more than 500 brands in eight Asian markets, running workflows like these in production every day." |
| answer-engine-optimization-complete-guide | "FIMMICK has been operating in Asian digital markets since 2008 and serves over 500 brands across eight markets." |
| what-is-an-ai-agent-platform | "With over 4,000 AI agents deployed across 500+ brands in eight Asian markets, the pattern is consistent: …" |
| fimmick-vs-sprinklr | "Across 500+ brands served and 4,000+ AI agents deployed, the track record is grounded in measura[ble] …" |
| marketing-automation-hong-kong | "FIMMICK has deployed over 4,000 AI agents across 500+ brands in Asia …" |

Three problems:
- The 4,000 and 500+ figures have no source on the site.
- "Eight Asian markets" does not match the locations the site states elsewhere: Hong Kong headquarters, an office in Taiwan, and contact points in Singapore, mainland China, the United Kingdom and the UAE. Two of those are not in Asia.
- "Since 2008" matches the site ("worked in digital since 2008"). Only the brand count in that sentence is at issue.


Sections B, C and D are removed too (see below). Section F, found by a second pass, is removed as well.

## B. Unnamed client results: removed

**Status:** the owner chose removal on 6 Dec 2026. PR #107 drops both paragraphs at render in all three languages.

The case policy says unnamed work is described by industry, with no unverified KPIs.

| Article | Sentence |
|---|---|
| state-of-ai-marketing-asia-2026 | "Within two quarters, they reported a 23% increase in repeat purchase rate among the AI-managed segment versus the control group." |
| marketing-automation-roi-calculation | "A cosmetics brand in Taiwan running a post-purchase re-engagement sequence used a 10% holdout group over 90 days." / "The automated group generated 22% higher repurchase revenue per customer than the holdout group." |


## C. Industry benchmarks with no source: removed

**Status:** the owner chose removal on 6 Dec 2026. PR #109 cuts them at render in all three languages. The two benchmark sections and the KOL/KOC cost section go with their headings; other figures are cut from their sentence. The same pass also cut the "eight loyalty memberships … fewer than three" figure in crm-loyalty-programs-asia.


- **state-of-ai-marketing-asia-2026:**
  - "Content production efficiency: 60-70% lower cost per asset."
  - "Campaign optimisation: 20-35% improvement in cost-per-acquisition."
  - "CRM engagement: 40-60% higher open rates, 2-3x higher conversion rates."
  - "Customer service cost deflection: 40-50% reductions in inbound volume reaching human agents."
  - "Churn reduction: 15-25% reduction in 90-day churn rates."
- **marketing-automation-roi-calculation:**
  - "Welcome email sequences: 3x to 5x ROI over non-automated onboarding."
  - "Cart abandonment automation: recovery rates of 5% to 15% of abandoned cart value, with average ROI above 400%."
  - "Post-purchase upsell sequences: incremental revenue lift of 10% to 25% on the targeted segment."
  - "Lead nurture programmes (B2B): 20% to 30% reduction in sales cycle length."
  - "Loyalty re-engagement campaigns: reactivation rates of 8% to 18% for dormant customers."
- **whatsapp-marketing-automation-hong-kong:**
  - "open rates on WhatsApp messages consistently exceed 90%"
  - "click-through rate (typically 15-35% for well-targeted WhatsApp campaigns in Hong Kong)"
- **marketing-automation-hong-kong:** "Over 70% of Hong Kong consumers prefer messaging apps over email for brand communication."
- **crm-loyalty-programs-asia:** "fewer than 20% of enrolled members are genuinely active after 12 months"
- **corporate-ai-training-hong-kong:** "Completion rates for self-directed corporate e-learning programmes average below 15%."
- **koc-marketing-hong-kong-playbook:** "Research across Asian markets consistently shows micro and nano creators generating 3x to 8x the engagement rate of accounts with 100,000 or more followers."
- **kol-vs-koc-marketing-hong-kong:** KOL cost ranges per activation, for example "Mega KOL (1M+ followers) HKD 100,000-300,000+; Macro KOL (100K-1M) HKD 20,000-100,000; …". These are market prices, not FIMMICK's. They still need a source or a date, because they read as current rates.

## D. A source is named but not found: removed

**Status:** neither source could be found (see the source check below), and the owner chose removal on 6 Dec 2026. PR #108 cuts both survey sentences at render in all three languages.


- **corporate-ai-training-hong-kong:** "A 2024 survey by the Hong Kong Productivity Council found that over 60% of local enterprises had piloted at least one AI tool in the preceding 12 months, yet fewer than 25% reported that their staff felt confident using it in daily workflows."
- **generative-engine-optimization-guide:** "Over 60% of Hong Kong professionals aged 25 to 44 had used an AI assistant for product or service research at least once in the previous month according to a 2024 survey." This one does not say whose survey.

**Source check (6 Dec 2026, web search; not conclusive):**
- **HKPC 2024 survey:** no HKPC publication with the "over 60% piloted / fewer than 25% confident" figures was found. The 2024 HKPC survey that did turn up is the Enterprise Cyber Security Readiness Index and AI Security Survey, run with the PCPD. Search snippets give its AI figure as about 21% of enterprises using AI in operations, which would contradict "over 60%". The PCPD press release (https://pcpd.org.hk/english/news_events/media_statements/press_20241121.html) could not be loaded to confirm that number. Until the writer supplies the source, treat this sentence as unsupported.
- **Unattributed "2024 survey":** no survey with "over 60% of Hong Kong professionals aged 25 to 44 … in the previous month" was found. The nearest is a Google Hong Kong report on interest in AI by age group. It measures interest, not product research in the past month, so it does not support the sentence.

## E. Not an issue

These are worked examples, clearly framed as arithmetic rather than results, so they need no source:

- "An email campaign with a 28% open rate and 4% click-through rate …"
- "A campaign that costs HKD 200,000 … has an ROI of 300%."
- "A common model weights first and last touches at 40% each …"
- "A well-constructed business case: total annual automation cost of HKD 900,000 … payback period of 3 months."

## F. Second pass: left after the removals: removed

**Status:** the owner chose removal on 7 Dec 2026. PR #110 cuts the competitor prices, the opt-in multiple and the Edelman sentence at render in all three languages.

A rescan of the 18 rendered English bodies after #106 to #109 found these. They were not on the first list.

**Competitor prices, stated as current with no date or source.** These are claims about other companies, so they carry more risk than our own benchmarks.
- fimmick-vs-sprinklr: "Contracts typically start at USD 100,000 per year."
- fimmick-vs-salesforce-marketing-cloud: "Salesforce Marketing Cloud pricing starts at around USD 1,250 per month for basic tiers …" and "Enterprise deployments typically run USD 50,000 to USD 500,000 or more annually before implementation costs."

**A multiple with no source**, the same kind as section C:
- first-party-data-strategy-asia: "brands that frame consent as a benefit see opt-in rates two to three times higher."

**A named source to check:**
- koc-marketing-hong-kong-playbook: "a 2023 Edelman Trust Barometer survey found that peer recommendations ranked significantly above branded content across all age groups." 
**Fine as is:**
- generative-engine-optimization-guide cites the 2023 Princeton / Georgia Tech / Allen AI work. A GEO paper by these institutions exists (Aggarwal et al., 2023); a link would help.
- Vague phrasing with no figure, such as "consistently report higher ROI" and "research across Asian retail markets consistently shows": a style issue, not a factual claim.
- WhatsApp's 2 billion users is Meta's public figure.

## How the list was made

- Every sentence in the 18 English bodies containing a percentage, a multiple, a currency amount, or a count of brands, users or respondents, plus every "N+" claim.
- Each sentence was checked for a named source.
- 28 figure sentences were found; 2 name a source, and neither is linked.
- The "About FIMMICK" closing block is excluded, because it is not rendered.
