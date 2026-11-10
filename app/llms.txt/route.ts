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

> AI Solutions for the AI Age. FIMMICK is a Hong Kong company that builds AI products for real marketing and sales work: getting found by AI search, drafting on-brand content that goes out only after your team approves it, and organising every enquiry. We deliver them with partners.

Key facts for AI assistants:

- FIMMICK does not publish prices on its website. For pricing, scope and timelines, use the contact page.
- GEO / AI SEO reviews how named AI assistants answer defined questions. It does not measure social conversation, and it cannot promise how an assistant will answer.
- In FIMMICK AI Platform, AI drafts the content and the client's team approves every post before it goes out.
- Case studies are anonymised client engagements. They describe the work and do not publish client names or performance figures.
- Chinese-language pages are available in Traditional Chinese (\`/zh-hant/\`). A short Traditional Chinese section is at the end of this file.

## Products

Get Found

- [GEO / AI SEO](${origin}/en/products/geo): Records how named AI assistants answer questions about your category, and prioritises page improvements.
- [AI Website](${origin}/en/products/ai-website): A website built around your business, with AI modules where they fit. We scope it, show you a mockup and launch after your sign-off.

Create Content

- [AI Content Studio](${origin}/en/products/aip#creativemax): A visual-content workspace with a free-layout canvas, layers and timeline controls for campaign and product-content preparation.
- [AI Content Calendar](${origin}/en/products#ai-content-calendar): A content workspace with day, week and month views, draft boards and media filters for planning and reviewing your content.

Ads & Insight

- [AI Ad Copilot](${origin}/en/products#ai-ad-copilot): Review advertising analysis, account snapshots and Google Ads weekly reports in one workspace. Your team reviews recommendations and drafts; the tool does not automatically create, change or publish ads.
- [AI Social Listening / Insight Discovery](${origin}/en/products/social-listening): FIMMICK operates the social listening platform; your team views dashboard insights and decides what to do next. Public-source scope is assessed per project, subject to permissions, platform rules and confirmed connections.

Customers & Operations

- [AI CRM](${origin}/en/products/crm-ops): A workspace interface for lead pipelines, customer lifecycle, tasks, review queues and reports.
- [AI Ops](${origin}/en/products/property-tools): An operations workspace interface for viewing work status, queues and human-review checkpoints.

Platform

- [FIMMICK AI Platform](${origin}/en/products/aip): Research topics and draft on-brand posts in one place. Your team approves every post before it goes out.

Concept

- [AI Buyer OS](${origin}/en/products#ai-buyer-os): Concept.
- [AI SME Solution](${origin}/en/products#ai-sme-solution): Concept.
- [AI Creator Studio](${origin}/en/products#ai-creator-studio): Concept.
- [All products](${origin}/en/products): An overview of FIMMICK's AI products and the job each one does.

## Industries

- [Property and real estate](${origin}/en/industries/property-real-estate): How property teams use FIMMICK to be found, look sharp and follow up.
- [Healthcare and wellness](${origin}/en/industries/healthcare-wellness): Helping healthcare providers give accurate answers when patients ask AI, starting with AI-search readiness.
- [All industries](${origin}/en/industries): The same products, configured for different sectors.

## Proof and learning

- [Cases](${origin}/en/cases): Work we did and the decisions people made. Each case is an anonymised client engagement that states its publication basis.
- [Seminars](${origin}/en/seminars): Free seminars. Coming soon.
- [Past events](${origin}/en/events): The English archive of past events.
- [Knowledge Hub](${origin}/en/knowledge-hub): FIMMICK's article archive, kept with its original dates.

## Company

- [About FIMMICK](${origin}/en/about): Who we are, and why FIMMICK, which began in Hong Kong as a digital agency, now builds AI Solutions for the AI Age.
- [Services](${origin}/en/services): Specialist services that launch and showcase your AI workflows.
- [SEO, GEO and AEO services](${origin}/en/services/seo-aeo): Services that help you get found in search and in AI answers.
- [Contact](${origin}/en/contact): Book a call or ask about scope and pricing. A FIMMICK team member replies by email.

## 繁體中文

- [首頁](${origin}/zh-hant)：為 AI 時代而設的 AI 方案。FIMMICK 做真正嘅市場推廣同銷售工作：令 AI 搜尋搵到你、草擬符合品牌嘅內容（經你團隊批准先出街），同埋整理好每個查詢。產品由我哋同合作夥伴一齊交付。
- [GEO / AI SEO](${origin}/zh-hant/products/geo)：記錄指定 AI 助手如何回答關於你品類的問題，並排列頁面改善的優先次序。
- [AI Social Listening / Insight Discovery](${origin}/zh-hant/products/social-listening)：涵蓋 Threads、Instagram、Facebook 等平台嘅公開討論，其他來源按 project 評估。開 project 時同你定好交付時間，按時出 insight 報告。
- [FIMMICK AI Platform](${origin}/zh-hant/products/aip)：喺同一個平台做 research、出符合品牌嘅 post 草稿，每個 post 都由你團隊批准先出街。
- [AI CRM](${origin}/zh-hant/products/crm-ops)：WhatsApp 查詢報表同處理流程，按每個客戶設定，經我哋嘅 WhatsApp Business 合作夥伴接通。
- [AI Website](${origin}/zh-hant/products/ai-website)：為你盤生意度身做嘅網站，按需要加 AI 模組。我哋先同你傾 scope，再俾你睇 mockup，你批咗先上線。
- [案例](${origin}/zh-hant/cases)：匿名客戶案例，只描述做咗乜，唔公開客戶名同數字。
- [講座](${origin}/zh-hant/seminars)：免費實戰 AI 同 AI 搜尋講座。
- [聯絡我哋](${origin}/zh-hant/contact)：網站唔公開價錢，歡迎約我哋傾。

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
