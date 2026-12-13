import type { Product, ProductId } from "./types";

/**
 * Availability is "discuss": public release status was not verified for this
 * redesign, so pages offer "Discuss Configuration" and a labelled illustrative
 * workflow. Update per product once confirmed.
 *
 * Public names are the product display names (t981u, 2026-11-11): GEO / AI SEO,
 * AI Website, AI Content Studio, AI Social Listening / Insight Discovery and
 * AI CRM. All locales use the English name. The older "… AIMax OS" internal
 * names are not shown publicly. WhatsApp AIGC stays as a page and an internal
 * id, and is omitted from public lists.
 */
export const products: Product[] = [
  {
    id: "social-listening",
    headlineAccent: { en: "conversation insight", zh: "社交討論洞察" },
    name: "AI Social Listening / Insight Discovery",
    descriptor: { en: "Source-linked conversation insight", zh: "附來源連結的社交討論洞察" },
    solution: "market-intelligence",
    availability: "discuss",
    exampleMode: "illustrative-sample",
    summary: {
      en: "Turns authorised public conversation about your brand and competitors into an insight brief with source links.",
      zh: "把可以使用的公開討論（品牌及競爭對手）整理成附來源連結的洞察簡報。",
    },
    whoFor: { en: "Brand, marketing and insight teams who need evidence, not screenshots.", zh: "需要證據而非截圖的品牌、市場推廣及市場研究團隊。" },
    supportedActions: {
      en: ["Track defined topics, brands and competitors", "Group mentions into themes with sentiment notes", "Draft an insight brief with linked evidence", "Flag spikes for an analyst to review"],
      zh: ["追蹤已界定的話題、品牌及競爭對手", "把提及內容歸納成主題並附情緒觀察", "草擬附證據連結的洞察簡報", "標示討論急升情況供分析師審閱"],
    },
    exclusions: {
      en: ["Private groups or messages", "Measuring how AI assistants answer questions (that is GEO)", "Replying to or engaging with posts"],
      zh: ["私人群組或訊息", "量度 AI 助手如何回答問題（屬 GEO 範圍）", "回覆或互動貼文"],
    },
    dependencies: {
      en: ["Source coverage available through the licensed listening provider", "Agreed keyword and competitor set", "Analyst time for review"],
      zh: ["授權社交聆聽供應商可提供的來源", "已確認的關鍵字及競爭對手組合", "分析師審閱時間"],
    },
    output: { en: "Insight brief with themes, evidence links, priority list and open questions.", zh: "包含主題、證據連結、優先清單及待釐清問題的洞察簡報。" },
    workflow: [
      { title: { en: "Topic set", zh: "話題組合" }, copy: { en: "Brands, competitors, products and exclusions are agreed.", zh: "確認品牌、競爭對手、產品及排除字詞。" } },
      { title: { en: "Collection", zh: "收集" }, copy: { en: "We collect mentions from authorised sources for the period covered by your brief.", zh: "於指定期間從可以使用的來源收集提及內容。" } },
      { title: { en: "Themes and draft", zh: "主題與草稿" }, copy: { en: "AI groups themes and drafts the brief with links.", zh: "AI 歸納主題並草擬附連結的簡報。" } },
      { title: { en: "Analyst sign-off", zh: "分析師確認" }, copy: { en: "An analyst checks, edits and prioritises before sharing.", zh: "分析師檢查、修改及排序後才發出。" } },
    ],
    distinction: {
      en: "Social Listening measures what people say in public conversation. It uses different data from AI-search answers, which GEO reviews.",
      zh: "社交聆聽量度公開討論的內容，與 GEO 所檢視的 AI 搜尋答案屬不同資料。",
    },
    example: "intelligence",
    faqs: [
      { q: { en: "How is this different from the Social Listening service?", zh: "與社交聆聽服務有何分別？" }, a: { en: "The product prepares the evidence and draft brief. The service adds FIMMICK analysts who define scope, interpret results and present recommendations.", zh: "產品負責整理證據及草擬簡報；服務則加入 FIMMICK 分析師，負責界定範圍、解讀結果及提出建議。" } },
      { q: { en: "How often is a brief produced?", zh: "多久出一份簡報？" }, a: { en: "We agree the schedule with you at the start. Briefs are usually monthly, and an analyst reviews ad-hoc alerts.", zh: "我們會在開始時與您議定簡報頻率，一般為每月一次，另由分析師審閱不定期警示。" } },
    ],
    services: ["social-listening", "business-intelligence"],
  },
  {
    id: "aiso",
    headlineAccent: { en: "and improvements", zh: "檢視與改善" },
    name: "GEO / AI SEO",
    descriptor: { en: "Defined AI-search review and improvements", zh: "具明確範圍的 AI 搜尋檢視與改善" },
    solution: "market-intelligence",
    availability: "discuss",
    exampleMode: "illustrative-sample",
    summary: {
      en: "Records how named AI assistants answer questions about your category, and prioritises page improvements.",
      zh: "記錄指定 AI 助手如何回答關於您品類的問題，並排列頁面改善的優先次序。",
    },
    whoFor: { en: "Marketing, SEO and web teams who want to know how their brand appears when people ask AI for recommendations.", zh: "想知道顧客向 AI 查詢推薦時品牌如何出現的市場推廣、SEO 及網站團隊。" },
    supportedActions: {
      en: ["Maintain a defined question set", "Record answers from named assistants on a date", "Compare mentions and cited sources", "Prioritise page and content improvements"],
      zh: ["維護一組既定問題", "按日期記錄指定 AI 助手的答案", "比較品牌被提及情況及引用來源", "排列頁面及內容改善的優先次序"],
    },
    exclusions: {
      en: ["Guaranteed rankings or placements", "Changing third-party AI systems", "Social conversation analysis (that is Social Listening)"],
      zh: ["保證排名或位置", "更改第三方 AI 系統", "社交討論分析（屬社交聆聽範圍）"],
    },
    dependencies: {
      en: ["Access to the AI assistants in scope", "An agreed question set and markets", "Ability to update your own web pages"],
      zh: ["可使用範圍內的 AI 助手", "已確認的問題組合及市場", "可更新自家網頁"],
    },
    output: { en: "A dated AI-search review and a prioritised improvement list.", zh: "註明日期的 AI 搜尋檢視及優先改善清單。" },
    workflow: [
      { title: { en: "Question set", zh: "問題組合" }, copy: { en: "Define the questions buyers actually ask.", zh: "界定買家真正會問的問題。" } },
      { title: { en: "Answer capture", zh: "記錄答案" }, copy: { en: "Record answers from named assistants on a date.", zh: "按日期記錄指定 AI 助手的答案。" } },
      { title: { en: "Gap analysis", zh: "差距分析" }, copy: { en: "AI checks the answers against the facts and pages you’ve approved.", zh: "AI 根據您已確認的資料及頁面核對答案。" } },
      { title: { en: "Prioritise", zh: "排序" }, copy: { en: "A specialist decides which improvements to make first.", zh: "由專家決定先處理哪些改善。" } },
    ],
    distinction: {
      en: "GEO reviews AI-assistant answers for defined questions. It does not measure social conversation, and it cannot promise how an assistant will answer.",
      zh: "GEO 檢視 AI 助手就既定問題的答案，不量度社交討論，亦不能保證 AI 助手的回答方式。",
    },
    example: "intelligence",
    faqs: [
      { id: "seo", q: { en: "How does GEO relate to SEO?", zh: "GEO 與 SEO 有何關係？" }, a: { en: "GEO focuses on AI-generated answers; SEO focuses on search engines. The improvements often overlap — clear facts, structured pages and credible sources — so they are planned together in the SEO, GEO & AEO service.", zh: "GEO 聚焦於 AI 生成的答案，SEO 聚焦於搜尋引擎；兩者的改善方向常有重疊（清晰資料、結構化頁面、可信來源），因此會在 SEO、GEO 及 AEO 服務中一併規劃。" } },
    ],
    services: ["seo-aeo"],
  },
  {
    id: "creativemax",
    headlineAccent: { en: "and visual variants", zh: "文案及視覺版本" },
    name: "AI Content Studio",
    descriptor: { en: "Editable copy and visual variants", zh: "可編輯的文案及視覺版本" },
    solution: "content-production",
    availability: "discuss",
    exampleMode: "illustrative-sample",
    summary: {
      en: "Drafts editable copy and visuals from approved brand facts, recording every review before export.",
      zh: "根據已確認的品牌資料草擬可編輯的文案及視覺，並在匯出前記錄每次審閱。",
    },
    whoFor: { en: "Brand and content teams producing recurring campaign, product and social content.", zh: "需要經常製作宣傳、產品及社交內容的品牌及內容團隊。" },
    supportedActions: {
      en: ["Draft copy variants per channel format", "Prepare visual directions or generated variants", "Show source facts beside each draft", "Record review, edits and selected exports"],
      zh: ["按渠道格式草擬文案版本", "準備視覺方向或生成視覺版本", "在每份草稿旁列出來源資料", "記錄審閱、修改及選定的匯出內容"],
    },
    exclusions: {
      en: ["Publishing to channels", "Media buying", "Making claims that are not in the approved facts"],
      zh: ["發佈到各渠道", "媒體採購", "作出已確認資料以外的宣稱"],
    },
    dependencies: {
      en: ["Approved product facts and brand rules", "A named reviewer", "Agreed channel formats"],
      zh: ["已確認的產品資料及品牌規範", "指定審閱人", "已確認的渠道格式"],
    },
    output: { en: "Reviewed copy and visual variants in a labelled export file.", zh: "已審閱的文案及視覺版本，以已標示的匯出檔提供。" },
    workflow: [
      { title: { en: "Brief", zh: "簡報" }, copy: { en: "Campaign goal, audience and formats.", zh: "宣傳目標、受眾及格式。" } },
      { title: { en: "Draft", zh: "草稿" }, copy: { en: "AI Content Studio drafts different versions using the approved facts.", zh: "AI Content Studio 根據已確認的資料草擬不同版本。" } },
      { title: { en: "Review", zh: "審閱" }, copy: { en: "Edit, approve or return; edits reset approval.", zh: "修改、批准或退回；修改後須重新批准。" } },
      { title: { en: "Export", zh: "匯出" }, copy: { en: "Selected items exported with history.", zh: "選定內容連同記錄一併匯出。" } },
    ],
    distinction: {
      en: "AI Content Studio prepares and organises content for review. Publishing, scheduling and media buying stay with your team or the relevant service.",
      zh: "AI Content Studio 負責準備及整理內容供審閱；發佈、排程及媒體採購仍由您的團隊或相關服務處理。",
    },
    example: "content",
    faqs: [
      { q: { en: "Can we edit the drafts?", zh: "可以修改草稿嗎？" }, a: { en: "Yes — every draft is editable. Editing an approved draft returns it to review so the record stays accurate.", zh: "可以，每份草稿都能修改；已批准的草稿一經修改便會退回審閱，確保記錄準確。" } },
      { q: { en: "What does the export contain?", zh: "匯出檔包含甚麼？" }, a: { en: "The selected copy, the source facts used, the review status and the reviewer’s notes.", zh: "選定的文案、所用的來源資料、審閱狀態及審閱人備註。" } },
    ],
    services: ["content-creative", "digitalmarketing"],
  },
  {
    id: "whatsapp-aigc",
    headlineAccent: { en: "content workflow", zh: "內容流程" },
    name: "WhatsApp AIGC",
    promoted: false,
    descriptor: { en: "Material-submission content workflow", zh: "素材提交內容流程" },
    solution: "content-production",
    availability: "discuss",
    exampleMode: "illustrative-sample",
    summary: {
      en: "Turns photos and details that participants send on WhatsApp into content drafts for review.",
      zh: "把參與者透過 WhatsApp 提交的相片及資料，整理成供審閱的內容草稿。",
    },
    whoFor: { en: "Brands that collect content materials from many people in the field.", zh: "需要從前線多人收集內容素材的品牌。" },
    supportedActions: {
      en: ["Collect participant submissions through the WhatsApp number set up for your programme", "Check that each submission includes the required details", "Prepare content drafts from the materials", "Put drafts on the brand review list"],
      zh: ["透過為您的計劃設定的 WhatsApp 號碼接收參與者提交的素材", "檢查每份提交的素材是否包含所需資料", "根據素材準備內容草稿", "把草稿排入品牌審閱清單"],
    },
    exclusions: {
      en: ["Customer-service chat or enquiry replies", "Broadcast marketing messages", "Publishing without review"],
      zh: ["客戶服務對話或查詢回覆", "群發推廣訊息", "未經審閱即發佈"],
    },
    dependencies: {
      en: ["A WhatsApp Business number set up with your provider", "Participant consent and submission rules", "A brand reviewer"],
      zh: ["透過供應商設定的 WhatsApp Business 號碼", "參與者同意及提交規則", "品牌審閱人"],
    },
    output: { en: "Review-ready content drafts linked to the submitted materials.", zh: "與提交素材連結、可供審閱的內容草稿。" },
    workflow: [
      { title: { en: "Submit", zh: "提交" }, copy: { en: "Participants send photos and details.", zh: "參與者傳送相片及資料。" } },
      { title: { en: "Check", zh: "檢查" }, copy: { en: "If details are missing, participants are asked to supply them. Missing details are not invented.", zh: "如資料不齊，參與者會收到補交資料的要求，不會自行虛構。" } },
      { title: { en: "Draft", zh: "草擬" }, copy: { en: "Content is prepared from the materials.", zh: "根據素材準備內容。" } },
      { title: { en: "Review", zh: "審閱" }, copy: { en: "The brand team approves the draft or sends it back for edits.", zh: "品牌團隊審閱草稿後，可批准或退回修改。" } },
    ],
    distinction: {
      en: "WhatsApp AIGC is a content workflow for incoming materials. It is not a customer-service chatbot — enquiry and notification journeys belong to the WhatsApp Automation service.",
      zh: "WhatsApp AIGC 是處理傳入素材的內容流程，並不是客戶服務聊天機械人；查詢及通知流程屬 WhatsApp 自動化服務。",
    },
    example: "content",
    faqs: [
      { q: { en: "Is this a chatbot?", zh: "這是聊天機械人嗎？" }, a: { en: "No. It receives materials and prepares content drafts. Customer conversations are handled through the separate WhatsApp Automation service.", zh: "不是。它負責接收素材並準備內容草稿；顧客對話由另一項 WhatsApp 自動化服務處理。" } },
    ],
    services: ["content-creative", "koc-community"],
  },
  {
    id: "customer-ops",
    headlineAccent: { en: "and next tasks", zh: "下一步工作" },
    name: "AI CRM",
    descriptor: { en: "Enquiry records, owners and next tasks", zh: "查詢紀錄、負責人及下一步工作" },
    solution: "customer-engagement",
    availability: "discuss",
    exampleMode: "illustrative-sample",
    summary: {
      en: "Each enquiry gets a proposed owner, a draft reply from approved answers, and a next task.",
      zh: "每個查詢都會有建議負責人、根據已確認答案草擬的回覆，以及下一步工作。",
    },
    whoFor: { en: "Sales, service and admin teams handling enquiries from several channels.", zh: "處理多渠道查詢的銷售、客戶服務及行政團隊。" },
    supportedActions: {
      en: ["Create one record per enquiry", "Suggest what the enquiry is about, its owner and priority", "Draft a response from approved answers", "Track the next task and follow-up date"],
      zh: ["每個查詢建立一份紀錄", "建議查詢內容、負責人及優先次序", "根據已確認答案草擬回覆", "追蹤下一步工作及跟進日期"],
    },
    exclusions: {
      en: ["Sending messages before the channel is set up and approved", "Changing CRM records before a connection is set up", "Handling categories you mark as human-only"],
      zh: ["未經批准及設定渠道即發送訊息", "未經設定連接即更改 CRM 紀錄", "處理您標示為只限專人處理的類別"],
    },
    dependencies: {
      en: ["Access to enquiry sources", "Assignment rules and owners", "Approved answer library"],
      zh: ["可存取查詢來源", "分派規則及負責人", "已確認的答案庫"],
    },
    output: { en: "Enquiry record: owner, proposed response, next task and history.", zh: "查詢紀錄：負責人、建議回覆、下一步工作及歷史記錄。" },
    workflow: [
      { title: { en: "Capture", zh: "記錄" }, copy: { en: "One record per enquiry.", zh: "每個查詢一份紀錄。" } },
      { title: { en: "Propose", zh: "建議" }, copy: { en: "Owner, priority and draft response.", zh: "負責人、優先次序及回覆草稿。" } },
      { title: { en: "Decide", zh: "決定" }, copy: { en: "Owner edits and approves.", zh: "負責人修改及批准。" } },
      { title: { en: "Follow up", zh: "跟進" }, copy: { en: "Next task tracked to close.", zh: "追蹤下一步直至完成。" } },
    ],
    distinction: {
      en: "Preparing a response is different from sending it, and recording a next task is different from updating a CRM. Each action needs its own setup and approval.",
      zh: "準備回覆不等於發送回覆；記錄下一步工作亦不等於更新 CRM。每項行動均需分別設定及批准。",
    },
    example: "follow-up",
    faqs: [
      { q: { en: "Can it work with our CRM?", zh: "可以配合我們的 CRM 嗎？" }, a: { en: "It can run alongside one. Before it can update your CRM, we agree with you what it can do and test it together.", zh: "可以並行使用；更新 CRM 前，我們會與您一同界定連接可做甚麼並一併測試。" } },
    ],
    services: ["crm-sales", "customer-experience", "whatsapp-automation"],
  },
  {
    id: "website-cms",
    headlineAccent: { en: "to reviewed page updates", zh: "經審閱的頁面更新" },
    name: "AI Website",
    descriptor: { en: "Records organised by field to reviewed page updates", zh: "由按欄位整理的資料紀錄到經審閱的頁面更新" },
    solution: "website-operations",
    availability: "discuss",
    exampleMode: "illustrative-sample",
    summary: {
      en: "Ties page content to records organised by field, previews each change and logs who approved it.",
      zh: "令頁面內容與按欄位整理的資料紀錄保持一致，預覽每次更新，並記錄批核人。",
    },
    whoFor: { en: "Teams maintaining product, property, service or location pages.", zh: "負責維護產品、物業、服務或分店頁面的團隊。" },
    supportedActions: {
      en: ["Check each record against its rules", "Draft page copy from record fields", "Show before/after field changes", "Export or publish approved updates through the content management system set up for your updates"],
      zh: ["按規則核對每份紀錄", "根據紀錄欄位草擬頁面文字", "顯示欄位更新前後對照", "透過已設定的內容管理系統匯出或發佈已獲批准的更新"],
    },
    exclusions: {
      en: ["Inventory, payment, refund or order management", "Publishing without an approval rule", "Inventing missing field values"],
      zh: ["庫存、付款、退款或訂單管理", "未設批核規則即發佈", "虛構缺漏的欄位資料"],
    },
    dependencies: {
      en: ["A data source organised by field", "Page templates", "Access to your content management system if publishing is included"],
      zh: ["按欄位整理的資料來源", "頁面範本", "如服務範圍包括發佈，便須有內容管理系統的存取權限"],
    },
    output: { en: "Checked record, reviewed page update, preview/export and change history.", zh: "已檢查紀錄、經審閱的頁面更新、預覽／匯出檔及變更紀錄。" },
    workflow: [
      { title: { en: "Record", zh: "紀錄" }, copy: { en: "Change the source record.", zh: "更新來源紀錄。" } },
      { title: { en: "Check", zh: "檢查" }, copy: { en: "The system checks the record against its rules and flags missing information.", zh: "系統按規則核對紀錄，並標示缺漏的資料。" } },
      { title: { en: "Review", zh: "審閱" }, copy: { en: "Review and approve the before/after changes and preview.", zh: "審閱並批核更新前後對照及預覽。" } },
      { title: { en: "Export", zh: "匯出" }, copy: { en: "Export or publish, and keep a record of changes.", zh: "匯出或發佈，並保留變更紀錄。" } },
    ],
    distinction: {
      en: "Website / content management system manages content accuracy. It does not run your shop’s transactions.",
      zh: "網站／內容管理系統負責內容準確性，不處理網店交易。",
    },
    example: "website-ops",
    faqs: [
      { q: { en: "Do we need a new content management system?", zh: "需要更換現有的內容管理系統嗎？" }, a: { en: "Not necessarily. We check whether your current system can receive updates. If it can’t, we provide an export file.", zh: "未必。我們會檢查您現有的系統能否接收更新。如未能接收，我們會提供匯出檔。" } },
    ],
    services: ["ecommerce-growth", "workflow-automation", "data-hub"],
  },
];

export const productById = (id: ProductId) => products.find((p) => p.id === id)!;

/** Shown in the main menu. The product page and other listings use `name`. */
export const productMenuLabel = (id: ProductId) => {
  const product = productById(id);
  return product.menuLabel ?? product.name;
};

export const isPromotedProduct = (id: ProductId) => productById(id).promoted !== false;

/** Products included in nav, overviews, tiles and other inspectable lists. */
export const promotedProducts = products.filter((p) => p.promoted !== false);

export const promotedProductIds = (ids: readonly ProductId[]) => ids.filter(isPromotedProduct);
