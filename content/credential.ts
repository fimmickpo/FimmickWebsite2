import { t, type L, type Locale } from "@/lib/i18n";

/**
 * Company copy from the FIMMICK Company Credential (Full v3, 5 Dec 2026), website-safe extract only.
 *
 * Source rules (credential handoff, 01-IMPLEMENTATION-RULES.md):
 * - Company positioning, principles, governance limits and case-use policy come from the credential.
 *   Product facts follow the 4 Dec 2026 product Master; nothing here adds a product claim.
 * - No named clients, no logo wall, no prices, ROI, certifications or headcount.
 * - The tagline and the core line are used exactly as written.
 * - Slide wording ("this presentation", "see page 8") is adapted for the web; no fact is added.
 */

export const tagline: L = { en: "AI Solutions for the AI Age", zh: "為 AI 時代而設的 AI 方案" };
/** Exact. Do not rewrite. */
export const coreLine: L = {
  en: "AI prepares the work, your people decide.",
  zh: "AI 負責準備，決定權在您的團隊。",
};
/** Exact contact line, used as written. */
export const contactLine = "business@fimmick.com · www.fimmick.com · +852 3622 5388";

export const positioning = {
  title: { en: "An enterprise AI product-and-platform company", zh: "企業 AI 產品與平台公司" } as L,
  sub: { en: "With service support to land the work.", zh: "以服務支援落地。" } as L,
  line: { en: "An enterprise AI product-and-platform company, with service support to land the work.", zh: "企業 AI 產品與平台公司，以服務支援落地。" } as L,
  items: [
    {
      label: { en: "Core", zh: "核心" },
      title: { en: "The product and platform are the core", zh: "產品與平台是核心" },
      body: { en: "FIMMICK is an enterprise AI product-and-platform company. The product and platform are at the heart of our work.", zh: "FIMMICK 是企業 AI 產品與平台公司。產品與平台是我們工作的重心。" },
    },
    {
      label: { en: "Landing", zh: "落地" },
      title: { en: "Service support to land the work", zh: "服務支援落地" },
      body: { en: "Brand, implementation and operations experience, used to support the product and platform being adopted in real work.", zh: "品牌、實施與營運經驗，用以支援產品與平台在真實工作中被採用。" },
    },
  ] as { label: L; title: L; body: L }[],
};

export const problem = {
  title: { en: "What enterprises actually lack is not more tools", zh: "企業真正缺少的，不是更多工具" } as L,
  lead: { en: "What enterprises lack is not more AI tools, but a system that can complete the work.", zh: "企業缺的不是更多 AI 工具，而是能完成工作的系統。" } as L,
  items: [
    {
      title: { en: "Scattered data", zh: "數據分散" },
      body: { en: "You can see the data, but cannot form consistent decisions.", zh: "看得到資料，卻無法形成一致決策。" },
      detail: { en: "CRM, advertising, social, websites and internal documents each operate on their own.", zh: "CRM、廣告、社群、網站與內部文件各自為政。" },
    },
    {
      title: { en: "Duplicated work", zh: "重複工作" },
      body: { en: "Teams are slowed down by reports, content and follow-up work.", zh: "團隊被報告、內容與跟進工作拖慢。" },
      detail: { en: "High-value talent spends time organising data, rather than on judgement and innovation.", zh: "高價值人才花時間整理資料，而非判斷與創新。" },
    },
    {
      title: { en: "Fragmented tools", zh: "工具割裂" },
      body: { en: "Standalone AI tools cannot take over processes that span multiple systems.", zh: "零散的 AI 工具無法接手跨越多個系統的流程。" },
      detail: { en: "Each tool still requires work to be handed over manually; ownership and versions are hard to manage.", zh: "每個工具仍要人手交接，責任與版本難以管理。" },
    },
  ] as { title: L; body: L; detail: L }[],
  approachLabel: { en: "FIMMICK’s approach", zh: "FIMMICK 的方法" } as L,
  approach: { en: "Integrate data, agents, workflows and approvals. Start with one high-value process.", zh: "把數據、Agent、工作流與審批整合。由一個高價值流程開始。" } as L,
};

export const claim: L = { en: "Not another chatbot, but a manageable AI work team.", zh: "不是另一個聊天機器人，而是一支可管理的 AI 工作團隊。" };

export const principles: { title: L; sub: L; body: L }[] = [
  {
    title: { en: "Work first", zh: "工作為本" },
    sub: { en: "First identify the work most worth handing to AI", zh: "先找出最值得交給 AI 的工作" },
    body: { en: "Take actual processes, responsibilities and KPIs as the starting point, not a tool list.", zh: "以實際流程、責任與 KPI 為起點，不從工具清單出發。" },
  },
  {
    title: { en: "System integration", zh: "系統整合" },
    sub: { en: "Data + Agent + Workflow", zh: "數據 + Agent + Workflow" },
    body: { en: "We connect data, agents and workflows to the systems your team already uses, so the work can run from start to finish.", zh: "我們將數據、Agent 和工作流接入您的團隊現有的系統，讓工作可以由頭做到尾。" },
  },
  {
    title: { en: "Human authority", zh: "人類主導" },
    sub: { en: "AI prepares; humans judge and approve", zh: "AI 準備，人類判斷與審批" },
    body: { en: "Key decisions, brand voice and risk control remain in your team’s hands.", zh: "關鍵決策、品牌語氣與風險控制，保留在您的團隊手上。" },
  },
];

export const history = {
  title: { en: "From 2008: 18+ years", zh: "2008 年起：18 年以上" } as L,
  lead: { en: "From digital execution to an enterprise AI product and platform.", zh: "由數碼執行走到企業 AI 產品與平台。" } as L,
  items: [
    { year: "2008", label: { en: "Digital execution", zh: "數碼執行" } },
    { year: "2012", label: { en: "Cross-border", zh: "跨境" } },
    { year: "2016", label: { en: "Industry handbooks", zh: "行業手冊" } },
    { year: "2019", label: { en: "CRM, data and platform thinking", zh: "CRM／數據／平台思維" } },
    { year: "2024", label: { en: "From workflows to agents", zh: "由工作流程到 AI 助理" } },
    { year: "2026", label: { en: "AI-driven platform and products", zh: "AI 驅動平台與產品" } },
  ] as { year: string; label: L }[],
  note: { en: "In 2026, FIMMICK repositioned from project delivery to an AI-driven platform business.", zh: "2026 年，FIMMICK 從項目交付重新定位為 AI 驅動平台業務。" } as L,
};

export const industries = {
  title: { en: "Industry footprint", zh: "產業足跡" } as L,
  lead: { en: "Our work footprint, shown by industry.", zh: "以下按行業列出我們的工作足跡。" } as L,
  items: [
    { en: "Retail and consumer goods", zh: "零售／消費品" },
    { en: "Beauty and health", zh: "美容健康" },
    { en: "Food and beverage", zh: "餐飲" },
    { en: "Travel and hotels", zh: "旅遊酒店" },
    { en: "Fashion", zh: "時尚" },
    { en: "Finance and insurance", zh: "金融保險" },
    { en: "Enterprises and institutions", zh: "企業與機構" },
    { en: "Education", zh: "教育" },
    { en: "Cross-border e-commerce", zh: "跨境電商" },
  ] as L[],
};

/** Work-system architecture. The four layer names are English on every locale, as in the credential. */
export const architecture = {
  title: { en: "How the work system operates", zh: "團隊的工作系統如何運作" } as L,
  lead: { en: "How the system is composed, rather than another tool catalogue.", zh: "說明系統如何組成，而不是再列工具目錄。" } as L,
  layers: [
    { name: "Data Foundation", body: { en: "Integrates the brand’s own data, search and social signals, internal knowledge and market insights.", zh: "整合品牌自身的資料、搜尋與社群訊號、內部知識與市場洞察。" } },
    { name: "Agent Orchestration", body: { en: "Specialist AI assistants work by role: detect, analyse, create, execute and report.", zh: "專屬 AI 助理按角色分工：偵測、分析、創作、執行與回報。" } },
    { name: "Workflow & Governance", body: { en: "Connects to existing systems and sets up approval, permissions, records and human takeover.", zh: "連接現有系統，設定審批、權限、記錄與人工接管。" } },
    { name: "Continuous Learning", body: { en: "Uses actual results to refine AI instructions, rules and content and to adjust how resources are used. Customer production data is not used to train shared models.", zh: "以真實結果持續調整提示、規則、內容與資源配置。不用客戶生產資料訓練共用模型。" } },
  ] as { name: string; body: L }[],
};

export const capabilities = {
  title: { en: "What we help you do: growth, operations, customers and decisions", zh: "我們能協助的工作：增長、營運、客戶與決策" } as L,
  lead: { en: "Explore the twelve products by the work your team needs to do.", zh: "按團隊需要處理的工作，認識可供選擇的 12 項產品。" } as L,
  items: [
    { title: { en: "Insights and content", zh: "洞察與內容" }, body: { en: "Market insights and competitor monitoring, as well as content and creative work; also includes work related to GEO / AI SEO visibility.", zh: "市場洞察與競品監測，以及內容與創意工作；亦包括 GEO / AI SEO 可見度相關工作。" } },
    { title: { en: "Process and operations", zh: "流程與營運" }, body: { en: "Document and report preparation, task collaboration across systems, and standard operating procedures, quality and handling of special cases.", zh: "文件與報告準備、不同系統之間的任務協作，以及標準作業程序、品質與特殊情況處理。" } },
    { title: { en: "Customer interaction", zh: "客戶互動" }, body: { en: "Organise enquiries and follow-up, and hand them over to a real person when needed; service insights can also be organised.", zh: "整理查詢與跟進，並在需要時交由真人接手；亦可整理服務洞察。" } },
    { title: { en: "Knowledge and decision support", zh: "知識與決策支援" }, body: { en: "Organise enterprise knowledge into support your team can search and analyse, to help them make judgements.", zh: "把企業知識整理成可搜尋、可分析的支援內容，協助團隊判斷。" } },
  ] as { title: L; body: L }[],
};

export const governance = {
  title: { en: "Human authority and oversight", zh: "由人掌握決定權及把關" } as L,
  principle: { en: "AI prepares the work; the team holds the key decisions.", zh: "AI 準備工作；團隊掌握關鍵決定。" } as L,
  body: { en: "Responsibility for data use, content acceptance and external publication is placed in the process.", zh: "把資料使用、內容接受與對外發佈的責任，放在流程裡。" } as L,
  limit: { en: "Tools will not automatically publish, use the budget on their own, automatically reply or automatically execute.", zh: "工具不會自動發佈、自行動用預算、自動回覆或自動執行。" } as L,
  processTitle: { en: "Source, review and takeover", zh: "來源、審閱與接管" } as L,
  process: [
    { role: { en: "Source owner", zh: "來源負責人" }, body: { en: "Confirms the data and the scope of use.", zh: "確認資料與使用範圍。" } },
    { role: { en: "Preparation", zh: "準備工作" }, body: { en: "Generates, organises and revises drafts.", zh: "生成、整理與修正草稿。" } },
    { role: { en: "Designated reviewer", zh: "指定審閱者" }, body: { en: "Checks, approves or requests changes.", zh: "核對、批准或要求修改。" } },
    { role: { en: "Records and human takeover", zh: "記錄與人工接管" }, body: { en: "If there is a question, return to the source to verify; export or publish only after approval, and only under authorisation.", zh: "有疑問則返回來源核實；批准後才按授權匯出或發佈。" } },
  ] as { role: L; body: L }[],
};

export const records = {
  title: { en: "Data, approval and records", zh: "資料、審批與紀錄" } as L,
  lead: { en: "You can check who provides the source, who approves, and what records are kept.", zh: "以下把關安排均可核查：誰提供來源、誰批准、留下甚麼紀錄。" } as L,
  items: [
    { label: { en: "Source", zh: "來源" }, q: { en: "Who provides the source", zh: "誰提供來源" }, body: { en: "The source owner confirms the data and the scope of use.", zh: "來源負責人確認資料與使用範圍。" } },
    { label: { en: "Approval", zh: "審批" }, q: { en: "Who approves", zh: "誰批准" }, body: { en: "The designated reviewer checks, approves or requests changes.", zh: "指定審閱者核對、批准或要求修改。" } },
    { label: { en: "Records", zh: "紀錄" }, q: { en: "What records are kept", zh: "留下甚麼紀錄" }, body: { en: "If there is a question, return to the source to verify; export or publish only after approval, and only under authorisation.", zh: "有疑問則返回來源核實；批准後才按授權匯出或發佈。" } },
  ] as { label: L; q: L; body: L }[],
};

/** Governance in real work: operating limits already set out on the product pages. */
export const realWork = {
  title: { en: "How oversight works in practice", zh: "實際工作中如何把關" } as L,
  lead: { en: "Examples taken from operating limits already set out on the product pages.", zh: "以下以產品頁已說明的運作邊界為例。" } as L,
  items: [
    { product: "GEO / AI SEO", slug: "geo", body: { en: "The GEO / AI SEO work is checked by a person; the tool will not change the site on its own.", zh: "GEO / AI SEO 的工作會先交由專人核對，工具不會自行更改您的網站。" } },
    { product: "AI Content Calendar", slug: "content-calendar", body: { en: "A post must be approved by a person before publication.", zh: "發佈前須人批准。" } },
    { product: "AI Ad Copilot", slug: "ad-copilot", body: { en: "An optimisation proposal is executed only after a person has confirmed it.", zh: "優化提案須經人員確認才會執行。" } },
    { product: "AI CRM", slug: "crm-ops", body: { en: "Approving a recommendation does not mean that it has already been executed on an external channel.", zh: "批准一項建議，並不代表該建議已在外部渠道執行。" } },
    { product: "FIMMICK AI Platform", slug: "aip", body: { en: "Without a clear human sign-off, it will not publish, send or apply.", zh: "沒有明確人為簽字，不會發佈、寄出或套用。" } },
  ] as { product: string; slug: string; body: L }[],
};

export const modes = {
  title: { en: "Three ways to work with us", zh: "三種合作模式" } as L,
  lead: { en: "You can choose any of the three from the start. They are not a package you must upgrade step by step.", zh: "三種都可以一開始選擇，不是必須逐級升級的套餐。" } as L,
  items: [
    {
      title: { en: "Product use", zh: "產品使用" },
      sub: { en: "Your team runs it day to day", zh: "由您的團隊日常操作" },
      body: { en: "Use the agreed products and usage. You arrange day-to-day operations and content review.", zh: "使用約定產品與用量。您安排日常操作與內容審閱。" },
      fit: { en: "You already have operators.", zh: "已有操作人手。" },
    },
    {
      title: { en: "Assisted implementation", zh: "協助導入" },
      sub: { en: "Build a usable process together", zh: "一起建立可用流程" },
      body: { en: "We prepare your data, set up the products and connect the systems we agreed on. We complete testing and train your team.", zh: "我們會整理您的資料、設定產品，並連接雙方議定的系統。我們完成測試並為團隊提供培訓。" },
      fit: { en: "You need help putting the process into practice.", zh: "您需要協助推行流程。" },
    },
    {
      title: { en: "Ongoing operations", zh: "持續營運" },
      sub: { en: "FIMMICK helps with delivery", zh: "由 FIMMICK 協助交付" },
      body: { en: "Carry out the agreed content or operations work. You retain the key approvals.", zh: "執行約定的內容或營運工作。您保留關鍵批准。" },
      fit: { en: "You need delivery capacity.", zh: "需要交付能力。" },
    },
  ] as { title: L; sub: L; body: L; fit: L }[],
  fitLabel: { en: "Suitable when", zh: "適合以下情況" } as L,
  note: { en: "A formal quotation lists products, implementation and services separately.", zh: "正式報價會把產品、導入與服務分開寫。" } as L,
};

export const gates = {
  title: { en: "Bounded start and review points", zh: "有界限的起步與檢視點" } as L,
  lead: { en: "Start with one clearly defined area of work that your team can review, rather than an immediate full transformation.", zh: "先從一個清晰、可核對的工作範圍開始，而不是即時全面轉型。" } as L,
  items: [
    { title: { en: "Diagnosis", zh: "診斷" }, body: { en: "We agree on one task, one data source and one review process. We use five to ten samples to start the discussion.", zh: "我們會與您確認一項工作、一個資料來源和一套審閱流程，再以 5 至 10 個樣本展開討論。" } },
    { title: { en: "Build", zh: "建置" }, body: { en: "Before the trial, we prepare your data, set up the products and templates, agree how your team will take over and complete testing.", zh: "試行前，我們會整理資料、設定產品和範本，議定團隊如何接手，並完成測試。" } },
    { title: { en: "Trial", zh: "試行" }, body: { en: "Complete real tasks in the specified scope, and record revisions and adoption.", zh: "在指定範圍完成真實任務，並記錄修改與採用。" } },
    { title: { en: "Go-live", zh: "上線" }, body: { en: "Move to the next step only after passing the review; you may decide to expand, adjust or stop.", zh: "通過檢視後才進入下一步；可決定擴大、調整或停止。" } },
  ] as { title: L; body: L }[],
  gateLabel: { en: "Review", zh: "檢視" } as L,
  note: { en: "The schedule is confirmed based on data, permissions, integration and review readiness.", zh: "時程依資料、權限、整合與審閱準備度確認。" } as L,
};

export const delivery = {
  title: { en: "Delivery and quality support", zh: "交付與品質支援" } as L,
  lead: { en: "Putting a product into live use still requires brand judgement and real delivery experience.", zh: "產品要真正投入使用，仍需要品牌判斷與真實交付經驗。" } as L,
  method: { en: "Creative, marketing and operations support make the software meet actual quality requirements.", zh: "創意、營銷與營運支援，讓軟件符合實際品質要求。" } as L,
  pair: [
    { en: "Content needs brand judgement.", zh: "內容需要品牌判斷。" },
    { en: "Products need real delivery experience.", zh: "產品需要真實交付經驗。" },
  ] as L[],
};

export const gap = {
  title: { en: "Start from one gap; do not replace the whole system first", zh: "由一個缺口開始，不必先換掉全部系統" } as L,
  lead: { en: "Even with existing tools and a collaborating team, you can still start from one gap.", zh: "已有工具與合作團隊，仍可由一個缺口起步。" } as L,
  question: { en: "First judge whether what is missing is a function, an integration, operating resources — or whether no new tool is needed at all.", zh: "先判斷缺的是功能、整合、營運資源，還是根本不需要新增工具。" } as L,
  items: [
    { title: { en: "Keep existing tools first", zh: "先保留現有工具" }, when: { en: "Existing tools are already enough", zh: "現有工具已足夠" }, body: { en: "Organise ways of working, responsibilities and existing functions; there is no need to buy again just for AI.", zh: "整理操作方式、責任及現有功能，不必為了 AI 而重新買一次。" } },
    { title: { en: "Set up your first workflow", zh: "設定首個工作流程" }, when: { en: "There is a clear work gap", zh: "有一個明確工作缺口" }, body: { en: "Choose one suitable product or workflow, and agree clearly how work will be handed over between the old and new systems.", zh: "選擇一款合適的產品或一個流程，議定工作如何在新舊系統之間交接。" } },
    { title: { en: "Then assess the platform", zh: "再評估平台" }, when: { en: "Cross-department and cross-system collaboration is needed", zh: "需要跨部門與跨系統協作" }, body: { en: "Confirm data, permissions, integration and management needs, then decide the platform scope.", zh: "確認資料、權限、整合與管理需要，再決定平台範圍。" } },
  ] as { title: L; when: L; body: L }[],
  or: { en: "or", zh: "或" } as L,
  note: { en: "The most suitable starting point is not necessarily the largest option.", zh: "最適合的起點，不一定是最大的方案。" } as L,
};

/** Visible on the page as questions and answers, so the FAQPage markup says no more than the page. */
export const concerns = {
  title: { en: "Common concerns and arrangements", zh: "常見顧慮與安排" } as L,
  lead: { en: "Data, brand, integration and responsibility, written as arrangements that can be confirmed.", zh: "把資料、品牌、整合與責任，寫成可確認的安排。" } as L,
  head: { concern: { en: "Concern", zh: "顧慮" } as L, arrangement: { en: "Arrangement", zh: "安排" } as L },
  items: [
    { concern: { en: "Data must not be misused", zh: "資料不能亂用" }, arrangement: { en: "First define the data sources and uses", zh: "先界定資料來源與用途" }, detail: { en: "Confirm access, models, retention, systems and contractual arrangements.", zh: "確認存取、模型、保存、系統與合約安排。" } },
    { concern: { en: "The team does not have the capacity", zh: "團隊人手或時間不足" }, arrangement: { en: "Choose a suitable way of working", zh: "選合適的工作方式" }, detail: { en: "Use it yourselves, be assisted with implementation, or agree ongoing operations.", zh: "自己用、協助導入，或約定持續營運。" } },
    { concern: { en: "Quality is not stable enough", zh: "品質不夠穩定" }, arrangement: { en: "Use real samples and review rules", zh: "用真實樣本和審閱規則" }, detail: { en: "Keep fact-checking, brand adjustment and a clear process for handling exceptions.", zh: "保留事實核對、品牌調整，以及處理例外情況的清晰流程。" } },
    { concern: { en: "Unsure whether it is worthwhile", zh: "不確定值不值得" }, arrangement: { en: "Check with a shared baseline and scope", zh: "用共同基線與範圍檢查" }, detail: { en: "First look at one piece of work; do not commit to a company-wide rollout in advance.", zh: "先看一項工作，不預先承諾全公司推行。" } },
  ] as { concern: L; arrangement: L; detail: L }[],
  notes: [
    { en: "With FIMMICK AI Platform, you can set access permissions and AI usage limits for each employee.", zh: "您可透過 FIMMICK AI Platform 為每位員工設定使用權限及 AI 用量上限。" },
    { en: "A pilot measures the actual performance of one piece of work against a shared baseline; it does not pre-commit to a return-on-investment figure.", zh: "試點以共同基線量度一項工作的實際表現，不預先承諾投資回報數字。" },
  ] as L[],
};

/**
 * The concerns as the questions and answers How we work shows (concern, then arrangement and detail).
 * The page's FAQPage JSON-LD and /llms-full.txt both use these, so neither says more than the page.
 */
export const concernFaqItems = (locale: Locale) =>
  concerns.items.map((item) => ({ question: t(item.concern, locale), answer: `${t(item.arrangement, locale)}${locale === "en" ? ". " : "。"}${t(item.detail, locale)}` }));

export const nextSteps = {
  title: { en: "Suggested next steps", zh: "建議下一步" } as L,
  lead: { en: "Start a bounded conversation.", zh: "開始一段有界限的對話。" } as L,
  items: [
    { title: { en: "Select the work and the person responsible", zh: "選定工作與負責人" }, body: { en: "One piece of work, the data that can be used, and the operating and review roles.", zh: "一項工作、可用資料、操作及審閱角色。" } },
    { title: { en: "Look at the relevant inputs and outputs", zh: "看相關輸入與輸出" }, body: { en: "Use approved samples and scenarios to confirm the functions and the limits.", zh: "使用您獲准使用的樣本與情境，確認功能與限制。" } },
    { title: { en: "Decide whether to start", zh: "決定是否啟動" }, body: { en: "The scope and the arrangements after approval are subject to a formal quotation.", zh: "範圍與批准後的安排，以正式報價為準。" } },
  ] as { title: L; body: L }[],
};

export const confirmations = {
  title: { en: "What is confirmed before a formal engagement", zh: "正式合作前會確認甚麼" } as L,
  lead: { en: "Before a formal engagement, these items are confirmed separately in the quotation.", zh: "正式合作前，以下事項會在報價中分開確認。" } as L,
  items: [
    { title: { en: "Product, implementation and services listed separately", zh: "產品、導入與服務分開列明" }, body: { en: "A formal quotation lists product, implementation and services separately.", zh: "正式報價會分開列明產品、導入與服務。" } },
    { title: { en: "Subject to a formal quotation", zh: "以正式報價為準" }, body: { en: "Functions, integration, usage, fees, timetable and controls are subject to the confirmed version and the formal quotation.", zh: "功能、整合、用量、費用、時程及控制，以已確認版本與正式報價為準。" } },
    { title: { en: "Not an on-the-spot quotation", zh: "不是即場報價" }, body: { en: "This website does not constitute a quotation and shows no amounts or package prices.", zh: "本網站不構成報價，亦不出現任何金額或方案價。" } },
    { title: { en: "Product / platform", zh: "產品／平台" }, body: { en: "Functions, accounts, usage and product support. With FIMMICK AI Platform, you can set each employee’s access permissions and AI usage limits.", zh: "功能、帳戶、用量及產品支援。您可透過 FIMMICK AI Platform 設定每位員工的使用權限及 AI 用量上限。" } },
    { title: { en: "Implementation", zh: "導入" }, body: { en: "We set up the product, prepare your data, test it and connect the systems we agreed on.", zh: "我們會設定產品、整理資料、完成測試，並連接雙方議定的系統。" } },
    { title: { en: "Ongoing operations", zh: "持續營運" }, body: { en: "Delivery scope and service arrangements.", zh: "交付範圍與服務安排。" } },
  ] as { title: L; body: L }[],
  note: { en: "Other items, such as third-party fees or non-standard integration, are confirmed separately. A pilot measures actual performance against a shared baseline; it does not promise a return-on-investment figure.", zh: "其他項目（第三方費用或非標準整合）另行確認。試點以共同基線量度實際表現，不承諾投資回報數字。" } as L,
};

export const why = {
  title: { en: "Why FIMMICK", zh: "為何選擇 FIMMICK" } as L,
  lead: { en: "The core differences in how we work with clients.", zh: "我們與客戶合作的核心差異。" } as L,
  items: [
    { title: { en: "Start from the business problem", zh: "從業務問題出發" }, body: { en: "First define the process, the users and the responsibilities, then choose the data and the tools.", zh: "先定義流程、使用者與責任，再選數據與工具。" } },
    { title: { en: "End-to-end implementation", zh: "端到端實施" }, body: { en: "We can help your team identify the problem, build and trial a solution, and bring it into use.", zh: "我們可協助您的團隊釐清問題、建置方案、安排試行及上線。" } },
    { title: { en: "Localisation in Asia", zh: "亞洲本地化" }, body: { en: "Familiarity with Hong Kong and Asian markets, languages, platforms and cross-border customer behaviour.", zh: "熟悉香港及亞洲市場、語言、平台與跨境顧客行為。" } },
    { title: { en: "Human approval and oversight", zh: "由人審批及把關" }, body: { en: "Source, review, record and human takeover; the team retains the key decisions.", zh: "來源、審閱、記錄與人工接管，由團隊掌握關鍵決定。" } },
    { title: { en: "Sustainable operations", zh: "可持續營運" }, body: { en: "FIMMICK assists with ongoing delivery; you retain the key approvals.", zh: "由 FIMMICK 協助持續交付，您保留關鍵批准。" } },
  ] as { title: L; body: L }[],
};

export const asia = {
  title: { en: "Delivery across Asia with local language and platform expertise", zh: "亞洲在地交付，熟悉當地語言與平台" } as L,
  lead: { en: "Our delivery capability in Asian markets, languages and platforms.", zh: "我們在亞洲市場、語言與平台上的交付能力。" } as L,
  body: { en: "Familiarity with Hong Kong and Asian markets, languages, platforms and cross-border customer behaviour.", zh: "熟悉香港及亞洲市場、語言、平台與跨境顧客行為。" } as L,
};

/** Entry and expansion paths (credential appendix 2). Product facts match the products hub. */
export const tracks = {
  title: { en: "Two entry routes, plus a parallel option", zh: "兩種切入方式，另設並行選項" } as L,
  lead: { en: "Choose the fast track or the dedicated track by client type. Each product can be bought on its own; you do not need to adopt them all at once or in a fixed order.", zh: "按客戶類型選擇快軌或專軌。每項產品均可獨立購買，無須一次過全部採用，亦無須按固定次序使用。" } as L,
  items: [
    { title: { en: "SME fast track", zh: "中小企快軌" }, body: { en: "Start quickly with AI SME Solution, then add customer-acquisition products as needed, for example GEO / AI SEO, AI Website / AI eCommerce Site, AI Content Studio and AI Content Calendar.", zh: "由 AI SME Solution 快速起步，再按需要擴充獲客單品，例如 GEO / AI SEO、AI Website / AI eCommerce Site、AI Content Studio 與 AI Content Calendar。" } },
    { title: { en: "Mid-market and large-enterprise track", zh: "中大企專軌" }, body: { en: "Pilot one task first. Then connect the steps across products so the outcome of one step informs the next, and expand to FIMMICK AI Platform for use across the business. AI Ops supports your internal back-office work on this track.", zh: "先選一項工作試行，再串連不同產品，讓上一步的結果指引下一步工作，逐步擴展至全公司使用 FIMMICK AI Platform。AI Ops 可支援您在這條軌道上的內部後勤工作。" } },
    { title: { en: "AI GTM OS: an on-demand branch", zh: "AI GTM OS：按需支線" }, body: { en: "For opening new markets, B2B and Chinese enterprises going overseas; it can run in parallel with both tracks, and is not a required next-level upgrade.", zh: "為開拓新市場、B2B 及中企出海的按需支線，可與兩條主軌並行，並非必須的下一級升級。" } },
  ] as { title: L; body: L }[],
  note: { en: "These are common ways to enter and expand, not required thresholds. You can also start directly from an individual product or from the Platform.", zh: "此為常見切入與擴展方式，並非必經門檻。亦可直接由單品或 Platform 起步。" } as L,
};

/** Case-use policy (credential pp. 45, 60, 65, 66), written as rules. No client is named here. */
export const casePolicy = {
  title: { en: "How we write about our work", zh: "我們如何陳述工作" } as L,
  lead: { en: "Each example tells you whether the work was demonstrated, proposed or put into use. Only the type of work and the industry or market are written.", zh: "每個例子都會說明屬於示範、提案還是已正式投入使用；只會寫出工作類型及行業或市場。" } as L,
  principles: [
    { title: { en: "Keep showcases and deployments separate", zh: "展示與部署分開" }, body: { en: "You can see which approaches we demonstrated, which we proposed and which went into use.", zh: "您可以辨別哪些做法已作示範、哪些仍屬提案，以及哪些已正式投入使用。" } },
    { title: { en: "Name a client only once cleared", zh: "客戶清關後才具名" }, body: { en: "A client is named only after they have cleared it. Every case on this website is anonymised.", zh: "客戶確認清關後才會具名。本網站的案例全部匿名。" } },
    { title: { en: "Write only the scope of work", zh: "只寫工作範圍" }, body: { en: "No scores, project duration or piece counts.", zh: "不上分數、工期或件數。" } },
    { title: { en: "If unnamed, use industry anonymity", zh: "未具名時，只說明所屬行業" }, body: { en: "Unnamed work is described by industry, and unverified KPIs are not included.", zh: "未具名者以行業匿名說明，亦不上未核實的 KPI。" } },
  ] as { title: L; body: L }[],
  stagesTitle: { en: "Demonstration, proposal and deployment are kept separate", zh: "示範、提案與正式部署要分開" } as L,
  stagesLead: { en: "Do not treat a demonstration or a work example as a full launch or as results you can reproduce.", zh: "不要把示範說明或作品參考，讀成已全面上線或可複製的成效。" } as L,
  stages: [
    { label: { en: "Demonstration", zh: "示範" }, title: { en: "Examples of how the work could run", zh: "工作可以如何進行的例子" }, body: { en: "A demonstration is not reproducible performance, and is not a full go-live.", zh: "示範說明不是可複製的成效，也不是已全面上線。" } },
    { label: { en: "Proposal", zh: "提案" }, title: { en: "A submitted proposal or blueprint", zh: "已提交的提案或藍圖" }, body: { en: "A submitted proposal or blueprint is not the same as formal deployment.", zh: "已提交的提案或藍圖，不等於正式部署。" } },
    { label: { en: "Deployment", zh: "部署" }, title: { en: "Formal deployment and ongoing operations", zh: "正式部署與持續營運" }, body: { en: "Creative work references are marked “Not all produced by AI.”", zh: "創意作品參考會註明「非全部由 AI 製作」。" } },
  ] as { label: L; title: L; body: L }[],
  nonClaimsTitle: { en: "What we will not claim", zh: "我們不會承諾甚麼" } as L,
  nonClaims: [
    { en: "No promised rankings, citations, sales or ROI.", zh: "不承諾排名、引用、銷售或 ROI。" },
    { en: "No scores, project duration or piece counts.", zh: "不上分數、工期或件數。" },
    { en: "Only cleared clients are named.", zh: "只具名已清關客戶。" },
    { en: "No performance figures that have not been verified.", zh: "不引用未核實的成效數字。" },
    { en: "No unverified awards or terms of service.", zh: "不上未經核實的獎項或服務條款。" },
  ] as L[],
};

/** Anonymous industry patterns (credential pp. 61–64): directions to discuss, unnamed, no figures. */
export const patterns = {
  title: { en: "Anonymous industry patterns", zh: "匿名行業模式" } as L,
  lead: { en: "Types of work shown as directions we can discuss. They are unnamed, and performance figures are not included.", zh: "以工作類型展示可討論方向，不具名、不上成效數字。" } as L,
  items: [
    { title: { en: "Omnichannel retail insights", zh: "全渠道零售洞察" }, where: { en: "Retail · Hong Kong", zh: "零售／香港" } },
    { title: { en: "AI-assisted potential-customer development", zh: "AI 輔助潛在客戶開發" }, where: { en: "Finance · Hong Kong", zh: "金融／香港" } },
    { title: { en: "CRM and loyalty-programme workflow", zh: "CRM 及忠誠計劃工作流程" }, where: { en: "Consumer goods · Greater Bay Area", zh: "消費品／大灣區" } },
    { title: { en: "Luxury-brand data unification", zh: "奢侈品牌數據統一" }, where: { en: "Luxury · Taiwan", zh: "奢侈品／台灣" } },
    { title: { en: "Healthcare digital outreach", zh: "醫療保健數碼外展" }, where: { en: "Healthcare · Hong Kong", zh: "醫療保健／香港" }, note: { en: "Only content standards and prudent communication are written.", zh: "只寫內容標準與審慎溝通。" } },
    { title: { en: "Real-estate sales follow-up workflow", zh: "房地產銷售跟進工作流程" }, where: { en: "Real estate · Hong Kong", zh: "房地產／香港" }, note: { en: "Multi-channel enquiries, follow-up consistency and visibility.", zh: "多渠道查詢、跟進一致性與可見度。" } },
    { title: { en: "Education course enquiries", zh: "教育課程查詢" }, where: { en: "Education · Hong Kong", zh: "教育／香港" } },
    { title: { en: "Professional-services proposal drafting", zh: "專業服務提案起草" }, where: { en: "Professional services · Hong Kong", zh: "專業服務／香港" } },
    { title: { en: "Food-and-beverage group local growth", zh: "餐飲集團本地增長" }, where: { en: "Food and beverage · Hong Kong", zh: "餐飲／香港" } },
    { title: { en: "Property-management resident support", zh: "物業管理住戶支援" }, where: { en: "Property management · Hong Kong", zh: "物業管理／香港" } },
    { title: { en: "Cross-border market-expansion insights", zh: "跨境市場擴展洞察" }, where: { en: "E-commerce · Cross-border", zh: "電子商務／跨境" }, note: { en: "This describes only this type of research work.", zh: "此處只介紹這類研究工作。" } },
  ] as { title: L; where: L; note?: L }[],
  deep: [
    {
      title: { en: "Sales follow-up and enquiry handover", zh: "銷售跟進與查詢交接" },
      lead: { en: "Multi-channel enquiries need someone to follow them up, and quality must be consistent.", zh: "多渠道查詢要有人跟，品質要一致。" },
      steps: [
        { label: { en: "Enquiry", zh: "查詢" }, body: { en: "Enquiries come from different channels.", zh: "查詢來自不同渠道。" } },
        { label: { en: "Assignment", zh: "分配" }, body: { en: "Reply quality and follow-up time vary by team.", zh: "回覆品質與跟進時間因團隊而異。" } },
        { label: { en: "Follow-up", zh: "跟進" }, body: { en: "Management needs to know which potential customers have already been followed up.", zh: "管理層需要了解哪些潛在客戶已被跟進。" } },
      ],
      products: [{ name: "AI CRM", slug: "crm-ops", body: { en: "Bring every sales lead, renewal and task together in one place; AI Review proposes the next step and hands it to your team for approval.", zh: "將每個銷售線索、續約及任務集中一處，由 AI Review 提出下一步建議，交您的團隊批准。" } }],
      limit: { en: "No speed or response-rate figures. A plan that has not gone live is not treated as delivered, and approving a recommendation does not mean it has been executed on an external channel.", zh: "不提供速度或回應率數字。不把未上線規劃當成已交付；批准一項建議，並不代表該建議已在外部渠道執行。" },
    },
    {
      title: { en: "Local-store visibility and a regular content schedule", zh: "本地門店可見度與定期內容安排" },
      lead: { en: "Branch content is inconsistent; a content cadence your team can approve is needed across search, maps, social and reviews.", zh: "分店內容不一致，需要在搜尋、地圖、社交與評論上建立可供團隊審批的內容節奏。" },
      steps: [
        { label: { en: "Search", zh: "搜尋" }, body: { en: "Search visibility needs to be more consistent.", zh: "搜尋可見度要更一致。" } },
        { label: { en: "Maps", zh: "地圖" }, body: { en: "Map visibility needs to be more consistent.", zh: "地圖可見度要更一致。" } },
        { label: { en: "Social", zh: "社交" }, body: { en: "Social visibility needs to be more consistent.", zh: "社交平台可見度要更一致。" } },
        { label: { en: "Reviews", zh: "評論" }, body: { en: "Review visibility needs to be more consistent.", zh: "評論可見度要更一致。" } },
      ],
      products: [
        { name: "AI Content Calendar", slug: "content-calendar", body: { en: "Plan content by day, week or month, manage drafts, and complete pre-publication checks before your team approves each post.", zh: "按日、週或月規劃內容、管理草稿，並在您的團隊批准每篇帖文前完成發佈前檢查。" } },
        { name: "AI Content Studio", slug: "content-studio", body: { en: "On a free-layout canvas, produce campaign graphics, retouch product images and add animation, then export images or MP4 and hand them to your team for review.", zh: "在自由排版畫布上製作活動圖文、修飾產品圖片及加入動畫，再輸出圖片或 MP4，交由您的團隊審閱。" } },
      ],
      limit: { en: "No local-search action figures, and no store names that have not been cleared.", zh: "不上本地搜索行動類數字，不借用未清關的門店名稱。" },
    },
  ] as { title: L; lead: L; steps: { label: L; body: L }[]; products: { name: string; slug: string; body: L }[]; limit: L }[],
};
