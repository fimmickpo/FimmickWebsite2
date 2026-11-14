# Item 3 — zh-hans `<br>-` markup drafts

Status: **DRAFT only**. Markup-only: locked meaning is not rewritten. Head `23cb144` EN / 繁 counterpart pages have **0** `<br>-` occurrences.

## Inventory (catalog, head 23cb144)

72 `<br>-` occurrences in 9 `hans.*.main` strings:

| page | `<br>-` | also related (not in the 72) |
|---|---:|---|
| `hans/scan.main` | 22 | numbered `<br>1.` steps; bare `<p>-` labels |
| `hans/products/geo.main` | 24 | bare `<p>-` heading remnant |
| `hans/partners.main` | 8 | — |
| `hans/about.main` | 5 | numbered `<br>1.` “工作方式” list (4 `<br>` without the dash) |
| `hans/products/ai-website.main` | 3 | two numbered `<br>1.` lists |
| `hans/products/social-listening.main` | 3 | numbered `<br>1.` list; two bare `<p>-` lines |
| `hans/products/aip.main` | 2 | numbered `<br>1.` list |
| `hans/products/crm-ops.main` | 2 | — |
| `hans/solutions/property.main` | 3 | — |
| **Total** | **72** | converted as related markup when they were the same list-or-CTA problem |

No `<br>-` in `chrome`, in other hans fields, or in `content/*.ts`.

One typographic `<br>` remains on `hans/home` H1（「为 AI 时代而设的`<br>`AI 方案」）. It is not a list marker and was not changed.

## Patterns (see `patterns.md`)

1. **Hero lede as a fake list**, sometimes with CTA(s) as following `<br>-` items → a paragraph plus the same button markup as the EN / 繁 sibling (`btn btn-primary`, `mailto:business@fimmick.com`; scan CTA links to `/zh-hans/scan` or, on `/scan`, is the disabled static widget button).
2. **Genuine bullet lists** written as `<br>-` / `<br>1.` inside a `<p>` → `<ul class="bul">`, the class used on EN / 繁.
3. **Heading text repeated as the first list item** under the same `h2` → drop the duplicate marker, keep the body.
4. **Empty** `<br>-`, `<br>- <br>`, trailing empty items → remove (no meaning).
5. **Scan URL / placeholder / hint** listed as `<br>-` items → the same `scan-widget` + `#results-call` static form markup as 繁 / EN (labels already present in the hans text; form fields modeled on `pages.scan.zh-hant.main`, Simplified).
6. **「预约 20 分钟咨询」as a list item** → the button for hero and an already-existing page-foot CTA, never left as a dash line. Fiona QC 2026-11-14 exceptions: on `products/geo`, the three mid-page list lines stay prose (`<p>预约 20 分钟咨询</p>`), not buttons (only the existing foot button remains; do not add a button to match 繁/EN). On `products/social-listening`, do not add a button under「6. 与我们讨论所需信息」; keep the original sentence and the existing foot button, so exact consult CTA count stays 2 (hero + foot).

Each folder has `current.html` (exact catalog `main` from head 23cb144) and `proposed.html` (0 `<br>-`, 0 leftover `<p>-`, 0 leftover `<br>`).

Apply later as a whole-`main` replace per page (longest-first / unique once at page level).

## Not done in this item (flagged)

- Empty hans FAQ shells on `scan`, `products/geo`, and `products/ai-website` (the heading is there, the items are not). EN / 繁 have FAQ content, including the AI Website question「上線前由誰審批？」which is handled as wording in item 4 on those locales. Filling empty FAQ bodies would add meaning, so it is not part of this markup draft.
- Empty hans `scan` section「可见结果」left as-is.
- Hans pages remain on the shorter `tess-body` outline (numbered leftover headings such as「2. …」「5. …」). This item does not restyle those pages to the longer EN / 繁 template.
- CRM-ops「审批队列／审批备注」left unchanged here (item 4: keep as UI labels).

## Tess QC note (2026-11-14)

Restored the unique first line under「3. 修正材料与人工审核」on `products__geo/proposed.html` (「由您的网站团队审阅及套用的修正。」). Bare heading remnants under an existing `h2` (for example「适用对象」「体检量度的范围」) were left dropped.

Fiona QC 2026-11-14: 简 GEO mid-page CTA lines were put back to prose (one existing foot button only); social-listening mid-section extra button removed (consult CTA count 2); 简 `/scan` keeps the existing page-foot mailto and the sibling static form (placement difference with 繁/EN accepted). WA-03-008 proposed.html also includes the accepted 简 wording from WA-04-111／WA-04-113. See `../TESS-QC.md`.
