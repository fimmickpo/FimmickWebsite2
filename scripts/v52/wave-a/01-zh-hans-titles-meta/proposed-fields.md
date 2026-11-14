# Item 1 — remaining 8 pages / 16 zh-hans title & meta fields, plus social pins M20-065–068

Status: **DRAFT only**. Do not delete or edit `zh-hans-metadata-allowlist.json` in the repo in this pack. Updating or removing allowlist entries is a later code step and is only noted here.

Source of current values: `scripts/v52/fixtures/zh-hans-metadata-allowlist.json` (16 fields) and `scripts/v52/fixtures/known-baseline.json` (M20-065–068). Recomputed `v52Description` + `fitDescription` on head `23cb144` **matches** every allowlist value.

Catalog source: `content/v52/catalog.json` `hans.<key>.title` and `.description` currently equal the title (all < 70 characters), so the rendered meta description is `title + '. ' + stripped main excerpt`, then clipped to 155 characters.

Traditional 「產」 is changed only where it sits inside 「地產」 on **zh-hans** property title/meta/social pins. 繁 pages are not touched.

Rows: 20 (16 allowlist fields + 4 social pins).

| id | path | field | current | proposed | changed |
|---|---|---|---|---|---|
| WA-01-001 | /zh-hans/cases/b2b-exporter | title | B2B 出口商的 AI 搜尋就緒度｜案例｜FIMMICK | B2B 出口商的 AI 搜索就绪度｜案例｜FIMMICK | yes |
| WA-01-002 | /zh-hans/cases/b2b-exporter | meta_desc | B2B 出口商的 AI 搜尋就緒度｜案例｜FIMMICK. 案例 02：让 B2B 出口商准备就绪，能被 AI 搜索找到并推荐 客户 一家 B2B 工业产品出口商・行业：B2B／出口・市场：区域 匿名客户项目，以匿名方式刊登，不列数据。 | B2B 出口商的 AI 搜索就绪度｜案例｜FIMMICK. 案例 02：让 B2B 出口商准备就绪，能被 AI 搜索找到并推荐 客户 一家 B2B 工业产品出口商・行业：B2B／出口・市场：区域 匿名客户项目，以匿名方式刊登，不列数据。 | yes |
| WA-01-003 | /zh-hans/cases/cross-border-ecommerce | title | 跨境市場情報支援｜案例｜FIMMICK | 跨境市场情报支援｜案例｜FIMMICK | yes |
| WA-01-004 | /zh-hans/cases/cross-border-ecommerce | meta_desc | 跨境市場情報支援｜案例｜FIMMICK. 案例 23：定期市场简报，让策略团队作出决定 客户 一家跨境电商企业・行业：电子商务・市场：跨境 匿名客户项目，以匿名方式刊登，不列数据。 挑战 拓展新市场需要持续掌握当地竞争对手、平台、搜索需求及本地化风险的情报，而过往的研究均按个别市场临时进行。 | 跨境市场情报支援｜案例｜FIMMICK. 案例 23：定期市场简报，让策略团队作出决定 客户 一家跨境电商企业・行业：电子商务・市场：跨境 匿名客户项目，以匿名方式刊登，不列数据。 挑战 拓展新市场需要持续掌握当地竞争对手、平台、搜索需求及本地化风险的情报，而过往的研究均按个别市场临时进行。 | yes |
| WA-01-005 | /zh-hans/cases/education | title | 課程查詢處理｜案例｜FIMMICK | 课程查询处理｜案例｜FIMMICK | yes |
| WA-01-006 | /zh-hans/cases/education | meta_desc | 課程查詢處理｜案例｜FIMMICK. 案例 15：以已审批资料回复课程查询，敏感个案交由职员处理 客户 一家香港教育机构・行业：教育・市场：香港 匿名客户项目，以匿名方式刊登，不列数据。 挑战 有关课程、时间表及入学的重复查询带来沉重的人手工作，回复内容亦不一致。 | 课程查询处理｜案例｜FIMMICK. 案例 15：以已确认的资料回复课程查询，敏感个案交由职员处理 客户 一家香港教育机构・行业：教育・市场：香港 匿名客户项目，以匿名方式刊登，不列数据。 挑战 有关课程、时间表及入学的重复查询带来沉重的人手工作，回复内容亦不一致。 | yes |
| WA-01-007 | /zh-hans/cases/food-and-beverage | title | 餐飲集團分店內容及評論回覆｜案例｜FIMMICK | 餐饮集团分店内容及评论回复｜案例｜FIMMICK | yes |
| WA-01-008 | /zh-hans/cases/food-and-beverage | meta_desc | 餐飲集團分店內容及評論回覆｜案例｜FIMMICK. 案例 20：每间分店有各自的草稿，由分店经理批准每则回复 客户 一家香港餐饮集团・行业：餐饮・市场：香港 匿名客户项目，以匿名方式刊登，不列数据。 挑战 各分店以各自的方式处理社交及评论内容；分店独立发文，评论亦未有定期回复。 | 餐饮集团分店内容及评论回复｜案例｜FIMMICK. 案例 20：每间分店有各自的草稿，每则回复均由分店经理审阅后才发出 客户 一家香港餐饮集团・行业：餐饮・市场：香港 匿名客户项目，以匿名方式刊登，不列数据。 挑战 各分店以各自的方式处理社交及评论内容；分店独立发文，评论亦未有定期回复。 | yes |
| WA-01-009 | /zh-hans/cases/hospitality | title | 酒店賓客體驗補救｜案例｜FIMMICK | 酒店宾客体验补救｜案例｜FIMMICK | yes |
| WA-01-010 | /zh-hans/cases/hospitality | meta_desc | 酒店賓客體驗補救｜案例｜FIMMICK. 案例 13：宾客补救回复须经经理批准方会发出 客户 一家日本酒店运营商・行业：酒店及款待・市场：日本 匿名客户项目，以匿名方式刊登，不列数据。 挑战 宾客意见分散于评论网站、问卷、电子邮件及前台纪录，过往须逐一来源阅读，补救工作亦逐宗个别处理。 | 酒店宾客体验补救｜案例｜FIMMICK. 案例 13：宾客补救回复须经经理审阅后方会发出 客户 一家日本酒店运营商・行业：酒店及款待・市场：日本 匿名客户项目，以匿名方式刊登，不列数据。 挑战 宾客意见分散于评论网站、问卷、电子邮件及前台纪录，过往须逐一来源阅读，补救工作亦逐宗个别处理。 | yes |
| WA-01-011 | /zh-hans/cases/property | title | 地產團隊如何運用 FIMMICK｜案例｜FIMMICK | 地产团队如何运用 FIMMICK｜案例｜FIMMICK | yes |
| WA-01-012 | /zh-hans/cases/property | meta_desc | 地產團隊如何運用 FIMMICK｜案例｜FIMMICK. 案例 01：地产团队如何运用 FIMMICK 客户 两个来自香港地产业的匿名例子，分属两个独立客户。例子一：一家香港地产代理（推行初期）。例子二：一个香港物业管理团队。・行业：地产・市场：香港 匿名客户项目，以匿名方式刊登，不列数据。 | 地产团队如何运用 FIMMICK｜案例｜FIMMICK. 案例 01：地产团队如何运用 FIMMICK 客户 两个来自香港地产业的匿名例子，分属两个独立客户。例子一：一家香港地产代理（推行初期）。例子二：一个香港物业管理团队。・行业：地产・市场：香港 匿名客户项目，以匿名方式刊登，不列数据。 | yes |
| WA-01-013 | /zh-hans/services | title | 服務——為特定工作而設的專門服務｜FIMMICK | 服务——为特定工作而设的专门服务｜FIMMICK | yes |
| WA-01-014 | /zh-hans/services | meta_desc | 服務——為特定工作而設的專門服務｜FIMMICK. 服务 协助推出及展示您 AI 工作流程的专项服务。 当产品需要专业支持方能顺利推出时，我们的团队会提供协助。服务范围与您共同确定，并由您的团队审批。 | 服务——为特定工作而设的专门服务｜FIMMICK. 服务 协助推出及展示您 AI 工作流程的专项服务。 当产品需要专业支持方能顺利推出时，我们的团队会提供协助。服务范围与您共同确定，并由您的团队决定。 | yes |
| WA-01-015 | /zh-hans/solutions/property | title | 地產｜FIMMICK | 地产｜FIMMICK | yes |
| WA-01-016 | /zh-hans/solutions/property | meta_desc | 地產｜FIMMICK. 被找到、形象专业、查询有人跟进——专为地产团队而设。 地产业务讲求速度与形象。我们为代理团队提供 AI 工具，处理三个关键时刻：被客户找到、妥善展示每个房源，以及跟进每一个查询。 2. 行业挑战 - 当客人向 AI 查询某一地区应找哪间代理，您的房源及网站应准备就绪，能被找到。 | 地产｜FIMMICK. 被找到、形象专业、查询有人跟进——专为地产团队而设。 地产业务讲求速度与形象。我们为代理团队提供 AI 工具，处理三个关键时刻：被客户找到、妥善展示每个房源，以及跟进每一个查询。 2. 行业挑战 当客人向 AI 查询某一地区应找哪间代理，您的房源及网站应准备就绪，能被找到。 | yes |
| WA-01-017 | /zh-hans/solutions/property | og:title (M20-066) | 地產｜FIMMICK | 地产｜FIMMICK | yes |
| WA-01-018 | /zh-hans/solutions/property | og:description (M20-065) | 地產｜FIMMICK. 被找到、形象专业、查询有人跟进——专为地产团队而设。 地产业务讲求速度与形象。我们为代理团队提供 AI 工具，处理三个关键时刻：被客户找到、妥善展示每个房源，以及跟进每一个查询。 2. 行业挑战 - 当客人向 AI 查询某一地区应找哪间代理，您的房源及网站应准备就绪，能被找到。 | 地产｜FIMMICK. 被找到、形象专业、查询有人跟进——专为地产团队而设。 地产业务讲求速度与形象。我们为代理团队提供 AI 工具，处理三个关键时刻：被客户找到、妥善展示每个房源，以及跟进每一个查询。 2. 行业挑战 当客人向 AI 查询某一地区应找哪间代理，您的房源及网站应准备就绪，能被找到。 | yes |
| WA-01-019 | /zh-hans/solutions/property | twitter:title (M20-068) | 地產｜FIMMICK | 地产｜FIMMICK | yes |
| WA-01-020 | /zh-hans/solutions/property | twitter:description (M20-067) | 地產｜FIMMICK. 被找到、形象专业、查询有人跟进——专为地产团队而设。 地产业务讲求速度与形象。我们为代理团队提供 AI 工具，处理三个关键时刻：被客户找到、妥善展示每个房源，以及跟进每一个查询。 2. 行业挑战 - 当客人向 AI 查询某一地区应找哪间代理，您的房源及网站应准备就绪，能被找到。 | 地产｜FIMMICK. 被找到、形象专业、查询有人跟进——专为地产团队而设。 地产业务讲求速度与形象。我们为代理团队提供 AI 工具，处理三个关键时刻：被客户找到、妥善展示每个房源，以及跟进每一个查询。 2. 行业挑战 当客人向 AI 查询某一地区应找哪间代理，您的房源及网站应准备就绪，能被找到。 | yes |

## Coordination
- `/zh-hans/services` meta contains 「并由您的团队审批」: the proposed meta uses 「并由您的团队决定」, the same string as item 4 for this lede.
- Education / food-and-beverage / hospitality / property case metas include item-4 phrases (已审批资料、经理批准). Proposed metas use the item-4 wording so one string is consistent.
- `/zh-hans/solutions/property` proposed meta is computed **after** the item 3 list markup (the dashed `<br>-` after 「2. 行业挑战」goes away in the text excerpt).
- Social pins are not stored separately in the catalog; they are emitted from the same title/description. Drafted here so the 6 產-in-地產 RISK pins are all visible for QC.

