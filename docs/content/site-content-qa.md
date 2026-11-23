# Site content check

`node scripts/content/site-content-qa.mjs` on the built site: 297 locale pages (archive excluded; see docs/brand). Report only. Full list: `site-content-qa.csv`.

## By rule

| Rule | Type | Pages | Example |
| --- | --- | --- | --- |
| 你 instead of 您 on the website (§6.2, review) | review | 97 | /zh-hans/about/asia-delivery: 1× — 在未有书面证据前，我们不会在此页公布市场数目、客户数目或区域数字；欢迎查询我们在你所在市场的相关经验。 市场拓展流程 → 与 FIMMICK 合作 如何开始 → |
| 口語／粵語字 on the website (§6.2) | fix | 6 | /zh-hans/platform/intelligence: 3× — 属不同资料组合，不会合并成单一分数。 准备好的工作 已连结证据 「今年第二个水樽喺返工袋入面漏水。」 E-101 社交贴文 2026-09-02 负面 「就系因为 |
| Mostly English on a Chinese page | review | 5 | /zh-hans/cookies: CJK share 0.06 — 首页 Cookie 政策 Cookie 政策 最后更新 : May 2026 此政策以英文发布，以下为英文原文。 1. What Are Cookies Coo |
| Exclamation mark (§6.3) | fix | 3 | /en/insights: 4× — 2 Facebook︰有 Collaborative Ads 沒有自家網店也不怕！ 如果你依靠網上購物平台出售貨品，沒有零售商的 Facebook Pixel，怎 |
| 避免用字 (§6.6) | fix | 3 | /zh-hans/insights: 2× — 日 诚邀参加 FIMMICK x Shoptoplus 数码零售网上分享会【电商全方位突破销售新机遇】 想了解如何利用第三方推广平台的流量 及 优化网店商品 SEO |
| Placeholder or draft marker | fix | 2 | /zh-hant/data-deletion: 4× — 除其已經持有的 Meta 平台資料。中斷連接應用程式會否自動刪除已存放的副本，為待確認。 2. 要求 Fimmick Limited 刪除其持有的資料 如要求  |
| "best" (§6.6, review) | review | 1 | /en/insights: 1× — vert browsers into buyers? Discover the best practices and tips for ecommerce SEO. R |

## Pages with a "fix" finding, by family

| Family | Pages |
| --- | --- |
| solutions | 5 |
| insights | 3 |
| platform | 2 |
| data-deletion | 1 |
| privacy | 1 |
