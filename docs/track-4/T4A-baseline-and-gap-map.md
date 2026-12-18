# Track 4A — AI visibility baseline and content gap map

Collected 18 December 2026 (HKT), signed out, market set to Hong Kong where the engine exposed it. This is a partial baseline. It is not a ranking and it does not show how the public domain will behave after cutover.

Raw answer text and the scored CSV are outside this repository:

`../ai-visibility-evidence/2026-12-18/`

## Coverage

The protocol asks for 18 scored samples: six fixed prompts across three engines. This run scored six.

| Engine | Attempted | Scored | Result |
|---|---:|---:|---|
| Google AI Overviews | 6 | 6 | Completed answer and source panel for every prompt. `hl` was `zh-TW`, `zh-CN` or `en`, with `gl=hk`. Footer showed Hong Kong. |
| Perplexity | 1 | 0 | Anonymous Traditional Chinese P1 returned a registration wall and no answer. The other five prompts were not sent after that wall. |
| Microsoft Copilot | 1 | 0 | `copilot.microsoft.com` and Bing chat redirected to a sign-in page. No prompt was submitted. |
| ChatGPT Search | 1 | 0 | The public query URL opened the product home and did not submit a prompt. No answer was read. |

Unavailable attempts are not scored as “no mention” or “no citation”.

## Scored result

Google AI Overviews, 18 December 2026: FIMMICK was not mentioned in 6 of 6 answers and not cited in 6 of 6 source panels.

| Prompt | Mention | Citation | Verified source-card domains |
|---|---|---|---|
| `ZH-HANT-P1` | no | no | `rankpage.com.hk`, `rdigital.com.hk`, `grizzinc.com`, `wetechaihk.com`, `clickspo.hk` |
| `ZH-HANT-P2` | no | no | `trylectern.com`, `beyondorganictraffic.com`, `llmclicks.ai` |
| `ZH-HANS-P1` | no | no | `geo.thejourney.hk`, `aigeo.com.hk`, `grizzinc.com`, `rdigital.com.hk`, `adwire.com.hk`, `clickspo.hk` |
| `ZH-HANS-P2` | no | no | `anglia.com.hk` |
| `EN-P1` | no | no | `technine.io`, `grizzinc.com`, `1marketing.hk` |
| `EN-P2` | no | no | `legencymedia.com`, `ansvisor.com` |

Google hides many citation targets behind its own redirect. Domains above are the ones visible on the source cards. Names without a visible domain stay in the evidence notes and are not invented here. Ordinary web results below the overview are not treated as AI citations.

## What the answers actually did

Agency prompts (`P1`) returned lists of Hong Kong GEO, AI SEO and technical-readiness providers. Recurring names included Digitas Hong Kong, SDMC, Grizz, East Tech, HKGSEO, Rankpage, R-Digital, New iMedia and Clickspo. The answers also separated external AI-answer visibility from internal site search or knowledge-base work.

The buyer checks those answers repeated, and which the site can support without a new claim, are:

- whether the public site itself can be changed, including headings, answer pages, Schema and `llms.txt`, or whether the work stops at recommendations;
- whether English, Traditional Chinese and Simplified Chinese pages state the same facts;
- whether readiness, mentions, citations and visits are reported separately;
- whether a person approves a change before it reaches the live site.

Measurement prompts (`P2`) did not name a Hong Kong agency. They described fixed buyer questions, saved answers, mention versus citation versus visit, crawler or log access, and a self-reported “how did you hear about us” field. They also said one answer is too unstable to treat as a ranking. That method is already the rule in `docs/track-2/T2B-ai-visibility-measurement.md`, but it was not answered on a public product page.

## Gap map

| Buyer question | Current public page | Gap |
|---|---|---|
| Which Hong Kong partner can prepare a site for AI search? | `/products/geo` describes the readiness product. `/scan` runs up to 20 public checks. | Neither page answered the selection question in the buyer’s words. The new `#buyer-answers` section does, without naming competitors or promising inclusion. |
| How does a B2B team measure citations? | `/scan` says the scan does not measure mentions, citations or rankings. Track 2 defines the manual audit. | The product page did not explain the four-way split or the fixed-question record. `#buyer-answers` now does, in all three locales. |
| Will a readiness score produce a citation? | Both pages already deny that guarantee. | The new FAQ repeats the denial in the question’s own words so the FAQPage data and `llms-full.txt` carry it. |

## Open owner items

- This baseline is provisional until the same six prompts are repeated on three working engines after the public domain cutover. Do not quote 0/6 as a market share or as a durable result.
- `/products/geo` still describes a sign-in step and an authorised account in its “how it works” section. `/scan` is stateless and says it does not create an account or save the result. The new section does not repeat the account claim. The older section needs a product-owner decision before the next copy pass.
- `content/geo-methodology.ts` is still an unlinked draft and still mentions a GEO account, a saved result and a PDF. It was not republished.
- Several source cards carried pricing or success claims from other companies. None of those figures are used on the site.
