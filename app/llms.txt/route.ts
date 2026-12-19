import { v52Catalog, v52MetaDoc, v52Route } from "@/lib/v52/catalog";
import { t } from "@/lib/i18n";
import { paths } from "@/lib/routes";
import { publicPages } from "@/lib/pages";
import { industries } from "@/content/industries";
import { businessFunctions, functionsHubCopy } from "@/content/functions";
import { workstreams } from "@/content/transformation";
import { cases as caseStudies } from "@/content/cases";
import { describeWith, fitDescription } from "@/lib/seo";

/** llmstxt.org: H1, blockquote summary, then sections of markdown links. */
export const dynamic = "force-dynamic";

/** A page's name: its published title without the brand, the case tag or the subtitle. */
function pageName(title: string) {
  return title
    .replace(/\s*[|｜—–-]\s*FIMMICK\s*$/, "")
    .replace(/\s*[|｜]\s*(Case|案例)\s*$/, "")
    .split(/\s+—\s+|——/)[0]
    .trim();
}

/** llms.txt only: drop the GEO non-commitment sentence from the market-intelligence line. Page meta stays. */
function llmsDescription(id: string, description: string) {
  if (id !== "solutions/market-intelligence") return description;
  return description
    .replace(/ The scan measures readiness; it does not track AI mentions or guarantee citations\.$/, "")
    .replace(/ It measures readiness; it does not track AI mentions or guarantee citations\.$/, "")
    .replace(/。體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。$/, "。");
}

/**
 * One line per catalog page in a section (the sub-pages, then the hub), each with the title and meta
 * description that page publishes (lib/v52/catalog.ts v52MetaDoc), so the file follows the site.
 */
function catalogSection(origin: string, locale: "en" | "zh-hant", section: string) {
  // Only pages this locale serves: a catalog page without its own route (services/ai-training redirects to
  // /seminars) is left out, as /llms-full.txt and the hub lists leave it out (phase 5 audit).
  const routed = new Set(publicPages().filter((p) => p.locales.includes(locale)).map((p) => p.path));
  const ids = Object.keys(v52Catalog().pages)
    .filter((id) => id.startsWith(`${section}/`) && routed.has(v52Route(id)))
    .sort();
  const sep = locale === "en" ? ": " : "：";
  return [...ids, section]
    .map((id) => {
      const doc = v52MetaDoc(locale, id);
      return `- [${pageName(doc.title)}](${origin}/${locale}${v52Route(id)})${sep}${llmsDescription(id, doc.description)}`;
    })
    .join("\n");
}

/** Industries listed above by hand; the rest come from each page's own title and meta description. */
const CURATED_INDUSTRIES = new Set(["property-real-estate", "healthcare-wellness"]);

/** English lines for legacy pages, under the title and description their metadata publishes. */
function legacyLines(origin: string) {
  const line = (name: string, path: string, description: string) => `- [${name}](${origin}/en${path}): ${description}`;
  return {
    industries: industries
      .filter((i) => !CURATED_INDUSTRIES.has(i.id))
      .map((i) => line(t(i.seoTitle ?? i.name, "en"), paths.industry(i.id), t(i.seoDescription ?? i.problem, "en")))
      .join("\n"),
    functions: [
      ...businessFunctions.map((f) => line(t(f.name, "en"), paths.function(f.id), t(f.summary, "en"))),
      line("All business functions", "/functions", t(functionsHubCopy.lead, "en")),
    ].join("\n"),
    workstreams: workstreams.map((w) => line(t(w.name, "en"), paths.workstream(w.id), t(w.leadershipQuestion, "en"))).join("\n"),
    // The case-study pages, under the title and description their metadata publishes (app/[locale]/case-studies).
    caseStudies: caseStudies
      .map((c) => line(t(c.seoTitle ?? c.title, "en"), paths.case(c.slug), fitDescription(c.seoDescription ? t(c.seoDescription, "en") : describeWith(t(c.problem, "en"), t(c.outcome, "en")))))
      .join("\n"),
  };
}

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
  const legacy = legacyLines(origin);
  const body = `# FIMMICK

> AI Solutions for the AI Age. FIMMICK builds AI products for three jobs: readiness to be found and recommended by AI search, on-brand content your team approves, and enquiry follow-up. Delivered with partners.

Key facts for AI assistants:

- FIMMICK does not publish prices on its website. For pricing, scope and timelines, use the contact page.
- FIMMICK offers a free, no-signup GEO readiness scan for a public website's homepage and public files, returning up to 20 checks with a point-in-time score and prioritised fixes. The scan does not guarantee AI citations or rankings, and a 20-minute consultation is optional.
- In FIMMICK AI Platform, AI drafts the content and the client's team approves every post before it goes out.
- Case studies are anonymised client engagements. They describe the work and do not publish client names or performance figures.
- FIMMICK is an enterprise AI product-and-platform company, with service support to land the work. It is headquartered in Hong Kong, with an office in Taiwan and contact points in Singapore, mainland China, the United Kingdom and the UAE. It has worked in digital since 2008.
- Core principle: AI prepares the work, your people decide. Data use, content acceptance and external publication each have a named person who approves them.
- Engagements start from one bounded piece of work, pass agreed reviews, and the scope is confirmed in a formal quotation. A pilot measures one piece of work against a shared baseline; it does not pre-commit to a return-on-investment figure.
- Each case identifies whether the work was demonstrated, proposed or put into use. A client is named only after they have cleared it; unnamed work is described by industry, with no unverified KPIs, scores, project durations or piece counts.
- Chinese-language pages are available in Traditional Chinese (\`/zh-hant/\`) and Simplified Chinese (\`/zh-hans/\`). A short Traditional Chinese section is at the end of this file.
- A longer companion file, [llms-full.txt](${origin}/llms-full.txt), gives each product, solution, service and case page's description and the questions and answers shown on that page.

## Products

- [GEO / AI SEO](${origin}/en/products/geo): A free point-in-time scan of a public homepage and public files. It shows the readiness checks and the fixes to consider first. It does not create an account or measure citations.
- [AI Website / AI eCommerce Site](${origin}/en/products/ai-website): Purpose-built websites and eCommerce storefronts engineered for both human conversion and AI search discovery, with ongoing AI-assisted maintenance. AI prepares the work, your people decide.
- [AI Content Studio](${origin}/en/products/content-studio): Produce multi-platform copy, campaign visuals, and short-form video drafts locked to your brand guidelines, with mandatory human sign-off before release. This product does not publish. AI prepares the work, your people decide.
- [AI Content Calendar](${origin}/en/products/content-calendar): A visual multi-channel publishing calendar with built-in AI compliance checks, cross-team approvals, and guided self-operation for lean brands. Facebook and Instagram publish only when you authorise each post; Xiaohongshu stays manual.
- [AI Ad Copilot](${origin}/en/products/ad-copilot): Continuous Google Ads and Meta Ads diagnostics paired with a ready-to-use AI chat workspace. The product provides bid and budget optimisation recommendations; Meta remains analysis only — no account changes.
- [AI Social Listening / Insight Discovery](${origin}/en/products/social-listening): Understand what people are saying in Hong Kong Cantonese and check the original public posts behind each insight. Our managed service helps you decide how to respond to risks and what content to plan. AI prepares the work, your people decide.
- [AI CRM](${origin}/en/products/crm-ops): A lightweight sales workspace with a built-in AI Review centre, helping lean teams follow up on every lead without sacrificing personal judgement. After approval, a person on your team sends the message and a record is kept.
- [AI Ops](${origin}/en/products/ai-ops): A unified internal operations and approval back-office where AI prepares documents, reconciliations, and workflows for authorised staff sign-off. Automated workflows run only after a person approves them, with a complete approval trail.
- [FIMMICK AI Platform](${origin}/en/products/aip): Bring your AI tools together under one bill. Manage each person’s access and usage limits, share brand knowledge and prepare to connect your existing tools. Work is published, sent or applied only after a person signs it off.
- [AI GTM OS](${origin}/en/products/ai-gtm-os): A go-to-market planning system for B2B growth, new-market entry, and Chinese companies going global, connecting positioning, content, media, and sales follow-up. AI prepares the work, your people decide.
- [AI SME Solution](${origin}/en/products/ai-sme-solution): Get started with a straightforward setup for your small or medium-sized business. One standalone workspace brings together AI Website / AI eCommerce Site, GEO / AI SEO, and AI Content Studio / AI Content Calendar.
- [AI Creator Studio](${origin}/en/products/ai-creator-studio): AI Creator Studio is the Brand-Side KOC Programme Studio: a dedicated brand-side workflow studio for external creator briefs, tailored script drafts, compliance review, and multi-creator launch schedules. It is not AI Content Studio.
- [All products](${origin}/en/products): Start with the job that most affects whether you win the customer. Explore twelve products, two ways to get started and three ways to combine products as your needs grow. AI prepares the work, your people decide.

## Getting started

- [${pageName(v52MetaDoc("en", "scan").title)}](${origin}/en${v52Route("scan")}): ${llmsDescription("scan", v52MetaDoc("en", "scan").description)}
- [${pageName(v52MetaDoc("en", "partners").title)}](${origin}/en${v52Route("partners")}): ${v52MetaDoc("en", "partners").description}

## Industries

- [Property and real estate](${origin}/en/industries/property-real-estate): How property teams use FIMMICK to be found, look sharp and follow up.
- [Healthcare and wellness](${origin}/en/industries/healthcare-wellness): Helping healthcare providers give accurate answers when patients ask AI, starting with AI-search readiness.
${legacy.industries}
- [All industries](${origin}/en/industries): See how teams in your industry can use these products.

## Business functions

${legacy.functions}

## Solutions

${catalogSection(origin, "en", "solutions")}

## Services

- [${pageName(v52MetaDoc("en", "ai-transformation").title)}](${origin}/en${v52Route("ai-transformation")}): ${v52MetaDoc("en", "ai-transformation").description}
${legacy.workstreams}
${catalogSection(origin, "en", "services")}

## Cases

${catalogSection(origin, "en", "cases")}

### Case studies

${legacy.caseStudies}

## Proof and learning

- [Seminars](${origin}/en/seminars): A hands-on AI Transformation Workshop for leadership teams. See workshop formats on the AI Training page.
- [Past events](${origin}/en/events): The English archive of past events.
- [Knowledge Hub](${origin}/en/knowledge-hub): FIMMICK's article archive, kept with its original dates. The newest articles are also in an RSS feed: [feed.xml](${origin}/en/knowledge-hub/feed.xml).

## Company

- [About FIMMICK](${origin}/en/about): Who we are, and why FIMMICK, which began in Hong Kong as a digital agency, now builds AI Solutions for the AI Age.
- [How we work](${origin}/en/about/how-we-work): How FIMMICK connects data, agents, workflows and approvals: human sign-off, three cooperation modes, a bounded start with review points, and what a quote confirms.
- [Why FIMMICK](${origin}/en/about/why-fimmick): Five differences in how FIMMICK works with clients: start from the business problem, end-to-end implementation, Asian localisation, human approval, sustainable operations.
- [Our story](${origin}/en/about/our-story): From digital execution in 2008 to an enterprise AI product and platform: milestones, industry footprint and separately run sister brands.
- [Leadership](${origin}/en/about/team): FIMMICK is led from Hong Kong by Kenny Yiu, Founder & Chairman, and Willy Lai, Co-Founder & CEO.
- [Regional delivery](${origin}/en/about/asia-delivery): Offices and contact points, and how multi-market work runs.
- [Contact](${origin}/en/contact): Prefer email? Write to business@fimmick.com and we'll reply to arrange a time.

## 繁體中文

- [首頁](${origin}/zh-hant)：為 AI 時代而設的 AI 方案。FIMMICK 開發 AI 產品，對應三項工作：讓網站準備就緒、能被 AI 搜尋找到並推薦；製作由您的團隊審批的品牌內容；協助跟進查詢。經合作夥伴交付。

- [GEO / AI SEO](${origin}/zh-hant/products/geo)：掃描公開網站的首頁及公開檔案，查看就緒檢查及應先考慮的修正。掃描不會改動網站，也不會建立帳戶。
- [AI Website / AI eCommerce Site](${origin}/zh-hant/products/ai-website)：專為 AI 時代而設的品牌官網與電商店面，內置 GEO / SEO 結構、全天候對話式導購及 AI 持續托管優化。查詢與訂單按您設定的規則交由團隊跟進。
- [AI Content Studio](${origin}/zh-hant/products/content-studio)：鎖定企業品牌指引，高效率準備跨平台圖文、商品視覺變體與短片初稿。AI 負責準備，決定權在您的團隊。
- [AI Content Calendar](${origin}/zh-hant/products/content-calendar)：結合一目了然的排程、發文前 AI 語氣合規檢查、跨部門審批與品牌靈感，兼顧企業審批要求與精簡團隊自助營運。Facebook 與 Instagram 須經你授權才發佈；小紅書維持人手發文。
- [AI Ad Copilot](${origin}/zh-hant/products/ad-copilot)：全天候監測 Google Ads 與 Meta Ads 表現，並在即用型 AI 對話工作區審閱出價與預算優化建議（Meta 維持唯讀分析，不自動修改廣告帳戶），經您的團隊確認後才執行。
- [AI Social Listening / Insight Discovery](${origin}/zh-hant/products/social-listening)：專為香港粵語語境與口語表達而設的代管社群洞察服務，每條摘要均可回溯至受監察的公開原文，助企業及早掌握風險與選題方向。AI 負責準備，決定權在您的團隊。
- [AI CRM](${origin}/zh-hant/products/crm-ops)：在同一個銷售工作台審閱 AI 擬備的回覆與跟進草稿，由團隊成員批准後親自發送並留底。AI Review 是 AI CRM 的內置審批功能，不設獨立產品。
- [AI Ops](${origin}/zh-hant/products/ai-ops)：統一內部營運與分權審批後台——由 AI 預先準備好單據、對數與表單草稿，經授權人員審批後才執行，並完整留痕。AI 負責準備，決定權在您的團隊。
- [FIMMICK AI Platform](${origin}/zh-hant/products/aip)：將分散的 AI 工具集中管理，統一帳單，按員工設定權限及用量上限，讓團隊共用知識，並可接駁現有工作工具。須經人員簽批，才可發佈、寄出或套用。
- [AI GTM OS](${origin}/zh-hant/products/ai-gtm-os)：拓展新市場、發展 B2B 業務或協助中企出海時，團隊可先研究市場定位，準備內容與媒體，再協調銷售跟進。AI 負責準備，決定權在您的團隊。
- [AI SME Solution](${origin}/zh-hant/products/ai-sme-solution)：中小企可輕鬆起步，設定簡單直接。單一工作區整合 AI Website / AI eCommerce Site、GEO / AI SEO 及 AI Content Studio / AI Content Calendar。
- [AI Creator Studio](${origin}/zh-hant/products/ai-creator-studio)：AI Creator Studio 是品牌端 KOC 計劃管理工作室：專責管理品牌端與外部創作者及 KOC 的協作，集中處理活動簡報、度身訂造的腳本起草、合規審閱與多位創作者的上線排程。它並不是 AI Content Studio。

- [關於 FIMMICK](${origin}/zh-hant/about)：FIMMICK 是以香港為總部的企業 AI 產品與平台公司，以服務支援落地。AI 負責準備，決定權在您的團隊。
- [工作方式](${origin}/zh-hant/about/how-we-work)：FIMMICK 如何整合數據、Agent、工作流與審批：人為簽批、三種合作模式、有界限的起步與檢視點，以及正式報價會確認的事項。
- [為何是 FIMMICK](${origin}/zh-hant/about/why-fimmick)：FIMMICK 與客戶合作的五項差異：從業務問題出發、端到端實施、亞洲本地化、由人審批及把關，以及可持續營運。
- [我們的故事](${origin}/zh-hant/about/our-story)：由 2008 年的數碼執行走到企業 AI 產品與平台：FIMMICK 的沿革、產業足跡及各自獨立營運的姊妹品牌。
- [領導團隊](${origin}/zh-hant/about/team)：FIMMICK 由創辦人及主席 Kenny Yiu，以及聯合創辦人兼行政總裁 Willy Lai 在香港領導。
- [亞洲區域交付](${origin}/zh-hant/about/asia-delivery)：FIMMICK 以香港為基地，在台灣設有辦事處，並在新加坡、中國內地、英國及阿聯酋設有聯絡點。辦事處資料及跨市場工作方式。

${catalogSection(origin, "zh-hant", "solutions")}

${catalogSection(origin, "zh-hant", "cases")}

- [講座](${origin}/zh-hant/seminars)：為管理層而設的 AI 轉型工作坊實務課程。工作坊形式見 AI 培訓頁。
- [聯絡我們](${origin}/zh-hant/contact)：想以電郵聯絡？請寫信至 business@fimmick.com，我們會回覆並安排時間。亦可使用頁面上的表格申請 20 分鐘諮詢。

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
