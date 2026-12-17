# Track 2 · T2B — AI visibility measurement slice

This is a small, repeatable manual audit of what answer engines say when buyers ask relevant questions. It
measures whether FIMMICK is mentioned or cited in the answer; it does not measure AI-generated traffic,
rankings or revenue, and it does not call any AI provider or scrape results.

## Prompt set

Run the same prompts each month, in a fresh browser session, with the market and interface language set
explicitly. Keep the prompt text unchanged so month-over-month changes reflect the answers, not the questions.

| Prompt ID | Locale | Market | Prompt |
|---|---|---|---|
| `EN-P1` | `en` | HK | Which agencies help a Hong Kong company prepare its website for AI search? |
| `EN-P2` | `en` | HK | How can a B2B team measure whether AI assistants cite its website? |
| `ZH-HANT-P1` | `zh-hant` | HK | 香港有哪些公司可以協助企業做好 AI 搜尋就緒？ |
| `ZH-HANT-P2` | `zh-hant` | HK | B2B 團隊可以怎樣量度 AI 助理有否引用公司網站？ |
| `ZH-HANS-P1` | `zh-hans` | HK | 香港有哪些公司可以帮助企业做好 AI 搜索就绪？ |
| `ZH-HANS-P2` | `zh-hans` | HK | B2B 团队可以怎样衡量 AI 助理是否引用公司网站？ |

Use at least three engines from: ChatGPT Search, Google AI Overviews / AI Mode, Microsoft Copilot and
Perplexity. Six prompts across three engines gives 18 samples per run; add a fourth engine only if the same
person can collect it on every run.

## Recording a sample

Copy `docs/track-2/ai-visibility-template.csv`, fill one row per prompt and engine, and save the raw answer
evidence (screenshot or exported answer) in an internal folder outside the public repository. Record the
evidence reference in `evidence_path`.

| Column | Value |
|---|---|
| `date` | `YYYY-MM-DD` in Hong Kong time |
| `engine` | The engine name, e.g. `ChatGPT Search` |
| `market` | `HK` unless deliberately testing another market |
| `locale` | `en`, `zh-hant` or `zh-hans` |
| `prompt_id` | One of the IDs above |
| `prompt` | The exact prompt text |
| `fimmick_mentioned` | `yes` or `no`: does the visible answer text name FIMMICK? |
| `fimmick_cited` | `yes` or `no`: does a citation link point to a FIMMICK page? This is independent of `fimmick_mentioned`; a source panel can cite a FIMMICK page without the answer naming it. |
| `fimmick_url` | The first FIMMICK citation URL when `fimmick_cited` is `yes`; blank otherwise |
| `competitor_domains` | Semicolon-separated domains cited in the same answer |
| `evidence_path` | Internal screenshot or export reference |
| `notes` | One short factual note (for example, whether the answer described a product accurately) |

Keep personal accounts and browsing history out of the audit session. Generative answers vary between sessions,
so record the date, engine and market; do not present a single answer as a ranking or a guaranteed outcome.

## Summarising

```powershell
node scripts/monitoring/ai-visibility-summary.mjs path/to/filled-audit.csv
```

The summary reports mention and citation rates overall and by engine and locale, the most-cited FIMMICK URLs
and the competitor domains cited. It rejects malformed rows, a cited answer without a FIMMICK URL, a URL
without a citation, and duplicate date/engine/market/locale/prompt samples.

## Reading the first run

Run the first baseline after the public production domain is live and again after 30 days. Review:

- mention rate and citation rate by locale and engine;
- which FIMMICK pages are cited, and whether the same question cites a product, solution or article page;
- competitor domains that recur, and whether FIMMICK has an approved page that answers that question;
- any inaccurate description of FIMMICK, its products or its limits, which goes to content and product owners.

Keep the site-readiness scan separate: running the existing `/scan` against the production host measures
GEO readiness signals, not whether an answer engine mentions or cites FIMMICK. Pair this audit with
`docs/analytics.md` for CTA-to-lead conversion and with `docs/monitoring.md` for field performance.
