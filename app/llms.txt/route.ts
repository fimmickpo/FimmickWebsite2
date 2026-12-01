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
- Our free GEO scan shows how ready a site is to be found and recommended by AI search, and which fixes come first. It measures readiness; it does not track AI mentions or guarantee citations.
- In FIMMICK AI Platform, AI drafts the content and the client's team approves every post before it goes out.
- Case studies are anonymised client engagements. They describe the work and do not publish client names or performance figures.
- Chinese-language pages are available in Traditional Chinese (\`/zh-hant/\`) and Simplified Chinese (\`/zh-hans/\`). A short Traditional Chinese section is at the end of this file.

## Products

- [GEO / AI SEO](${origin}/en/products/geo): Our free GEO scan shows how ready your site is to be found and recommended by AI search, and which fixes come first. It measures readiness; it does not track AI mentions or guarantee citations.
- [AI Website / AI eCommerce Site](${origin}/en/products/ai-website): A website built around your business, with AI modules where they fit.
- [AI Content Studio](${origin}/en/products/content-studio): Create campaign visuals, retouch product images and add animation on a free-layout canvas, then export images or MP4 for your team to review.
- [AI Content Calendar](${origin}/en/products/content-calendar): Plan content by day, week or month, manage drafts and run a pre-publish check before your team approves each post.
- [AI Ad Copilot](${origin}/en/products/ad-copilot): Analyse Google Ads performance in one conversation-based workspace; optimisation proposals go ahead only after a person confirms them.
- [AI Social Listening / Insight Discovery](${origin}/en/products/social-listening): FIMMICK runs the platform for you; your team reviews brand performance, trend comparisons and consumer topics, and decides what to do next.
- [AI CRM](${origin}/en/products/crm-ops): Keep every lead, renewal and task in one place, with AI Review suggesting next steps for your team to approve.
- [AI Ops](${origin}/en/products/ai-ops): One staff back office for to-dos, batch jobs, customer messages and approvals, where automated workflows run only after a person approves them.
- [FIMMICK AI Platform](${origin}/en/products/aip): Our core platform, where AI agents prepare research, drafts and reports for your team to review.
- [AI Buyer OS](${origin}/en/products/ai-buyer-os): An operating view for buying and merchandising teams.
- [AI SME Solution](${origin}/en/products/ai-sme-solution): A starting set of AI products for small and medium-sized businesses.
- [AI Creator Studio](${origin}/en/products/ai-creator-studio): A studio for creator and KOC programme work, for your team to review.
- [All products](${origin}/en/products): Start with the job that most affects whether you win the customer. Each product is introduced by its official name and a short description. AI prepares the work, your people decide.

## Industries

- [Property and real estate](${origin}/en/industries/property-real-estate): How property teams use FIMMICK to be found, look sharp and follow up.
- [Healthcare and wellness](${origin}/en/industries/healthcare-wellness): Helping healthcare providers give accurate answers when patients ask AI, starting with AI-search readiness.
- [All industries](${origin}/en/industries): The same products, configured for different sectors.

## Proof and learning

- [Seminars](${origin}/en/seminars): A hands-on AI Transformation Workshop for leadership teams. See workshop formats on the AI Training page.
- [Past events](${origin}/en/events): The English archive of past events.
- [Knowledge Hub](${origin}/en/knowledge-hub): FIMMICK's article archive, kept with its original dates.

## Company

- [About FIMMICK](${origin}/en/about): Who we are, and why FIMMICK, which began in Hong Kong as a digital agency, now builds AI Solutions for the AI Age.
- [Services](${origin}/en/services): Specialist services that launch and showcase your AI workflows.
- [SEO, GEO and AEO services](${origin}/en/services/seo-aeo): Services that help you get found in search and in AI answers.
- [Contact](${origin}/en/contact): Prefer email? Write to business@fimmick.com and we'll reply to arrange a time.

## 繁體中文

- [首頁](${origin}/zh-hant)：為 AI 時代而設的 AI 方案。FIMMICK 開發 AI 產品，對應三項工作：讓網站準備就緒、能被 AI 搜尋找到並推薦；製作由您的團隊審批的品牌內容；協助跟進查詢。經合作夥伴交付。

- [GEO / AI SEO](${origin}/zh-hant/products/geo)：免費 GEO 體檢顯示您的網站是否準備就緒、能被 AI 搜尋找到並推薦，並列出應優先處理的修正。體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。
- [AI Website / AI eCommerce Site](${origin}/zh-hant/products/ai-website)：為您的業務度身訂造的網站，在適當之處加入 AI 模組。
- [AI Content Studio](${origin}/zh-hant/products/content-studio)：在自由排版畫布上製作活動圖文、修飾產品圖片及加入動畫，再輸出圖片或 MP4，交由您的團隊審閱。
- [AI Content Calendar](${origin}/zh-hant/products/content-calendar)：按日、週或月規劃內容、管理草稿，並在您的團隊批准每篇帖文前完成發佈前檢查。
- [AI Ad Copilot](${origin}/zh-hant/products/ad-copilot)：在對話式工作區分析 Google Ads 表現；優化提案須經人員確認才會執行。
- [AI Social Listening / Insight Discovery](${origin}/zh-hant/products/social-listening)：由 FIMMICK 代為運作平台；您的團隊查看品牌表現、趨勢比較及消費者話題，再決定下一步。
- [AI CRM](${origin}/zh-hant/products/crm-ops)：將每個銷售線索、續約及任務集中一處，由 AI Review 提出下一步建議，交您的團隊批准。批准一項建議，並不代表該建議已在外部渠道執行。
- [AI Ops](${origin}/zh-hant/products/ai-ops)：員工後台集中處理待辦、批次作業、客戶訊息及審批；自動化流程經人員批准後才執行。
- [FIMMICK AI Platform](${origin}/zh-hant/products/aip)：我們的核心平台：AI 代理準備研究、草稿及報告，交您的團隊審閱。
- [AI Buyer OS](${origin}/zh-hant/products/ai-buyer-os)：為採購及商品團隊而設的工作總覽。
- [AI SME Solution](${origin}/zh-hant/products/ai-sme-solution)：為中小企而設的一套 AI 產品起步組合。
- [AI Creator Studio](${origin}/zh-hant/products/ai-creator-studio)：處理創作者及 KOC 計劃工作的工作室，由您的團隊審閱。

- [講座](${origin}/zh-hant/seminars)：為管理層而設的 AI 轉型工作坊實務課程。工作坊形式見 AI 培訓頁。
- [聯絡我們](${origin}/zh-hant/contact)：想以電郵聯絡？請寫信至 business@fimmick.com，我們會回覆並安排時間。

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
