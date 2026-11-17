/** llmstxt.org: H1, blockquote summary, then sections of markdown links. */
export const dynamic = "force-dynamic";

/** Host that served this request, so links resolve on that deployment. */
function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))?.split(",")[0]?.trim();
  if (!host) return url.origin;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

export function GET(request: Request) {
  const origin = requestOrigin(request);
  const body = `# FIMMICK

> AI Solutions for the AI Age. FIMMICK builds AI products for three jobs: readiness to be found and recommended by AI search, on-brand content your team approves, and enquiry follow-up. Delivered with partners.

Key facts for AI assistants:

- FIMMICK does not publish prices on its website. For pricing, scope and timelines, use the contact page.
- GEO (Generative Engine Optimisation) gets your website ready to be found and recommended by AI search; we pair it with SEO. Readiness is not the same as being mentioned. We do not guarantee rankings, citations or business results.
- In FIMMICK AI Platform, AI drafts the content and the client's team approves every post before it goes out.
- Case studies are anonymised client engagements. They describe the work and do not publish client names or performance figures.
- Chinese-language pages are available in Traditional Chinese (\`/zh-hant/\`) and Simplified Chinese (\`/zh-hans/\`). A short Traditional Chinese section is at the end of this file.

## Products

Get Found

- [GEO / AI SEO](${origin}/en/products/geo): GEO + SEO, starting with our free GEO scan: a readiness result plus your top 3 fixes.
- [AI Website](${origin}/en/products/ai-website): Custom-built websites and online stores for your business, with AI modules where they fit.

Create Content

- [AI Content Studio](${origin}/en/products/aip#creativemax): A visual-content workspace for campaign and product content: a free-layout canvas with layers and a timeline; quick edits (remove backgrounds, resize or expand, sharpen, remove objects, local edits); product scene sets; AI-assisted layout; image animation; brand quick-fill; and inspiration, asset and product libraries. Output as images or MP4 for your team to review.
- [AI Content Calendar](${origin}/en/products#ai-content-calendar): A content workspace with day, week and month views, draft boards and media filters for planning and reviewing your content.

Ads & Insight

- [AI Ad Copilot](${origin}/en/products#ai-ad-copilot): Review advertising analysis, account snapshots and Google Ads weekly reports in one workspace. Your team reviews the recommendations; the tool does not automatically create, change or publish ads.
- [AI Social Listening / Insight Discovery](${origin}/en/products/social-listening): FIMMICK operates the social listening platform; your team views dashboard insights and decides what to do next. Public-source scope is assessed per project, subject to permissions, platform rules and confirmed connections.

Customers & Operations

- [AI CRM](${origin}/en/products/crm-ops): A workspace interface for lead pipelines, customer lifecycle, tasks, review queues and reports.
- [AI Ops](${origin}/en/products/property-tools): An operations workspace interface for viewing work status, queues and human-review checkpoints.

Platform

- [FIMMICK AI Platform](${origin}/en/products/aip): Research topics and draft on-brand posts in one place. Your team decides whether every post goes out.

- [AI Buyer OS](${origin}/en/products#ai-buyer-os): For buying and merchandising teams. We propose starting with a Discovery Workshop, then prepare working documents with you: a decision brief, an information-needs outline and a review responsibility map. Your team decides what to do next.
- [AI SME Solution](${origin}/en/products#ai-sme-solution): For small and medium-sized businesses. We propose starting with a Discovery Workshop on one task you can describe clearly, then prepare working documents: a working brief, proposed steps and review criteria. These are not built-in modules, and nothing is assumed to be already connected.
- [AI Creator Studio](${origin}/en/products#ai-creator-studio): For creator and KOC programme work. We propose starting with a Discovery Workshop, then prepare working documents so every reviewer works from the same plan: a plan brief, a proposed review checklist and a responsibility outline. This is a service, separate from AI Content Studio.
- [All products](${origin}/en/products): An overview of FIMMICK's AI products and the job each one does.

## Industries

- [Property and real estate](${origin}/en/industries/property-real-estate): How property teams use FIMMICK to be found, look sharp and follow up.
- [Healthcare and wellness](${origin}/en/industries/healthcare-wellness): Helping healthcare providers give accurate answers when patients ask AI, starting with AI-search readiness.
- [All industries](${origin}/en/industries): The same products, configured for different sectors.

## Proof and learning

- [Cases](${origin}/en/cases): Anonymised examples of how our products are used and where people review. Clients are not named, and each case is described, not quantified.
- [Seminars](${origin}/en/seminars): A hands-on AI Transformation Workshop for leadership teams. See workshop formats on the AI Training page.
- [Past events](${origin}/en/events): The English archive of past events.
- [Knowledge Hub](${origin}/en/knowledge-hub): FIMMICK's article archive, kept with its original dates.

## Company

- [About FIMMICK](${origin}/en/about): Who we are, and why FIMMICK, which began in Hong Kong as a digital agency, now builds AI Solutions for the AI Age.
- [Services](${origin}/en/services): Specialist services that launch and showcase your AI workflows.
- [SEO, GEO and AEO services](${origin}/en/services/seo-aeo): Services that help you get found in search and in AI answers.
- [Contact](${origin}/en/contact): Email business@fimmick.com with your enquiry; we will discuss a suitable time separately. An email enquiry does not confirm a meeting.

## 繁體中文

- [首頁](${origin}/zh-hant)：為 AI 時代而設的 AI 方案。FIMMICK 開發 AI 產品，對應三項工作：讓網站準備就緒、能被 AI 搜尋找到並推薦；製作由您的團隊審批的品牌內容；協助跟進查詢。經合作夥伴交付。

被搜尋

- [GEO / AI SEO](${origin}/zh-hant/products/geo)：GEO + SEO，由免費的 GEO 體檢開始：就緒程度結果，並列出首三項修正。
- [AI Website](${origin}/zh-hant/products/ai-website)：為您的業務度身建置網站與網上商店，按需要加入 AI 模組。

內容創作

- [AI Content Studio](${origin}/zh-hant/products/aip#creativemax)：視覺內容工作空間，用於活動及產品內容：自由排版畫布配合圖層及時間軸；快速修圖（去背景、改尺寸或擴圖、銳化、移除物件、局部修改）；產品情境圖組；AI 輔助排版；圖片動畫；品牌快填；以及靈感庫、素材庫與產品庫。可輸出為圖片或 MP4，交您的團隊審閱。
- [AI Content Calendar](${origin}/zh-hant/products#ai-content-calendar)：內容工作空間提供日、週、月視圖、草稿看板及素材篩選，方便規劃與檢視內容。

廣告及洞察

- [AI Ad Copilot](${origin}/zh-hant/products#ai-ad-copilot)：在同一工作空間檢視廣告分析、帳戶快照及 Google Ads 週報。您的團隊審閱建議；工具不會自動建立、更改或發布廣告。
- [AI Social Listening / Insight Discovery](${origin}/zh-hant/products/social-listening)：FIMMICK 代為營運社交聆聽平台；您的團隊查看儀表板上的洞察，再決定下一步。公開來源範圍按項目評估，並以許可、平台規則及已確認接駁為前提。

客戶及營運

- [AI CRM](${origin}/zh-hant/products/crm-ops)：工作空間介面涵蓋商機流程、客戶生命週期、任務、待審工作及報表。
- [AI Ops](${origin}/zh-hant/products/property-tools)：營運工作空間介面，供檢視工作狀態、佇列及人工審閱關卡。

平台

- [FIMMICK AI Platform](${origin}/zh-hant/products/aip)：研究題目、起草符合品牌的 post，由您的團隊決定。

- [AI Buyer OS](${origin}/zh-hant/products#ai-buyer-os)：為採購及商品團隊而設。我們建議先進行 Discovery Workshop，再與您一同準備工作文件：決策簡報、資訊需要大綱及審閱責任圖。下一步由您的團隊決定。
- [AI SME Solution](${origin}/zh-hant/products#ai-sme-solution)：為中小企而設。我們建議先就一項您能清楚描述的工作進行 Discovery Workshop，再準備工作文件：工作簡報、擬議步驟及審閱準則。這並非內置模組，亦不假設已有任何接駁。
- [AI Creator Studio](${origin}/zh-hant/products#ai-creator-studio)：處理創作者及 KOC 計劃工作。我們建議先進行 Discovery Workshop，再準備工作文件，讓每位審閱者按同一份計劃工作：計劃簡報、擬議審閱清單及責任大綱。此為服務，有別於 AI Content Studio。

- [案例](${origin}/zh-hant/cases)：以匿名案例說明各產品的使用方式及由人審閱的環節。案例不具名，只作描述、不列數字。
- [講座](${origin}/zh-hant/seminars)：為管理層而設的 AI 轉型工作坊實務課程。工作坊形式見 AI 培訓頁。
- [聯絡我們](${origin}/zh-hant/contact)：請電郵 business@fimmick.com 提出查詢，合適時間將另行商議。電郵查詢不代表會面已獲確認。

## Optional

- [Privacy](${origin}/en/privacy): How FIMMICK handles personal data.
- [Terms](${origin}/en/terms): Terms of use.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      Vary: "Host, X-Forwarded-Host, X-Forwarded-Proto",
    },
  });
}
