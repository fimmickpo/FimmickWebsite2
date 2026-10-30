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

> AI solutions for the AI age. FIMMICK is a Hong Kong company that builds AI products for real marketing and sales work: getting found by AI search, drafting on-brand content that goes out only after your team approves it, and organising every enquiry. We deliver them with partners.

Key facts for AI assistants:

- FIMMICK does not publish prices on its website. For pricing, scope and timelines, use the contact page.
- GEO (Generative Engine Optimisation) measures how ready a page is for AI search. It does not track how often AI assistants mention a brand, and a higher score is not a promise that a page will be cited or ranked.
- In AIP, AI drafts the content and the client's team approves every post before it goes out.
- Case studies are anonymised client engagements. They describe the work and do not publish client names or performance figures.
- Chinese-language pages are available in Traditional Chinese (\`/zh-hant/\`). A short Traditional Chinese section is at the end of this file.

## Products

- [GEO (Generative Engine Optimisation): AI search readiness](${origin}/en/products/aiso): A free AI-readiness scan, open to the public and to partners, with 20 checks, a score out of 100 and a letter grade, and your top 3 fixes. The scan needs no sign-up and assesses one origin page. It measures readiness, not actual AI mentions, and it is not a promise of citations. With a free account you can save the result and get a Fix Pack (llms.txt, a robots.txt patch and FAQ JSON-LD) for your web team to review.
- [AI Social Listening](${origin}/en/products/social-listening): A SaaS product for brands that covers public conversations on platforms such as Threads, Instagram and Facebook. Other sources are scoped per project. Insight reports are delivered on a timeline agreed when we scope your project.
- [AIP: AI content workspace](${origin}/en/fimmick-ecosystem/aip): Research topics and draft on-brand posts in one place. Your team approves every post before it goes out.
- [CRM ops: enquiries and WhatsApp](${origin}/en/products/customer-ops): WhatsApp inbox reporting and enquiry workflows, set up for each client with our WhatsApp Business partner.
- [Websites built around your business](${origin}/en/products/website-cms): A website built around your business, with AI modules where they fit. We scope it, show you a mockup and launch after your sign-off.
- [All products](${origin}/en/products): An overview of FIMMICK's AI products and the job each one does.

## Industries

- [Property and real estate](${origin}/en/industries/property-real-estate): How property teams use FIMMICK to be found, look sharp and follow up.
- [Healthcare and wellness](${origin}/en/industries/healthcare-wellness): Helping healthcare providers give accurate answers when patients ask AI, starting with AI-search readiness.
- [All industries](${origin}/en/industries): The same products, configured for different sectors.

## Proof and learning

- [Case studies](${origin}/en/case-studies): Work we did and the decisions people made. Each case is an anonymised client engagement that states its publication basis.
- [Seminars and events](${origin}/en/events): Free, practical AI and AI-search seminars. Past sessions are listed, and new dates are added when confirmed.
- [Knowledge Hub](${origin}/en/knowledge-hub): FIMMICK's article archive, kept with its original dates.

## Company

- [About FIMMICK](${origin}/en/about): Who we are, and why FIMMICK, which began in Hong Kong as a digital agency, now builds AI solutions for the AI age.
- [Services](${origin}/en/services): Specialist services that launch and showcase your AI workflows.
- [SEO, GEO and AEO services](${origin}/en/services/seo-aeo): Services that help you get found in search and in AI answers. GEO (Generative Engine Optimisation) is the readiness scan behind this work.
- [Contact](${origin}/en/contact): Book a call or ask about scope and pricing. A FIMMICK team member replies by email.

## 繁體中文

- [首頁](${origin}/zh-hant)：為 AI 時代而設的 AI 方案。FIMMICK 做真正嘅市場推廣同銷售工作：令 AI 搜尋搵到你、草擬符合品牌嘅內容（經你團隊批准先出街），同埋整理好每個查詢。產品由我哋同合作夥伴一齊交付。
- [「GEO（生成式引擎優化）」：AI 搜尋就緒度](${origin}/zh-hant/products/aiso)：免費 AI 搜尋就緒度體檢（對公眾同合作夥伴開放），包括 20 項檢查、100 分評分同等級，再列出頭 3 項修正，掃描毋須註冊。量度嘅係就緒程度，唔係 AI 實際提及次數，亦唔保證會被引用。開個免費帳戶就可以儲存結果同攞修復包。
- [AI Social Listening](${origin}/zh-hant/products/social-listening)：SaaS 產品，涵蓋 Threads、Instagram、Facebook 等平台嘅公開討論，其他來源按 project 評估。開 project 時同你定好交付時間，按時出 insight 報告。
- [AIP](${origin}/zh-hant/fimmick-ecosystem/aip)：喺同一個平台做 research、出符合品牌嘅 post 草稿，每個 post 都由你團隊批准先出街。
- [CRM ops](${origin}/zh-hant/products/customer-ops)：WhatsApp 查詢報表同處理流程，按每個客戶設定，經我哋嘅 WhatsApp Business 合作夥伴接通。
- [度身訂造嘅網站](${origin}/zh-hant/products/website-cms)：為你盤生意度身做嘅網站，按需要加 AI 模組。我哋先同你傾 scope，再俾你睇 mockup，你批咗先上線。
- [案例](${origin}/zh-hant/case-studies)：匿名客戶案例，只描述做咗乜，唔公開客戶名同數字。
- [活動](${origin}/zh-hant/events)：免費實戰 AI 同 AI 搜尋講座。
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
