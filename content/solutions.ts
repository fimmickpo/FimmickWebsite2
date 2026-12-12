import type { Solution, SolutionId } from "./types";

export const solutions: Solution[] = [
  {
    id: "market-intelligence",
    headlineAccent: { en: "then decide what to do next.", zh: "再決定下一步行動" },
    number: "01",
    name: { en: "Market Intelligence & AI Visibility", zh: "市場洞察與 AI 搜尋曝光" },
    short: { en: "Market insights", zh: "市場洞察" },
    job: {
      en: "Understand what customers and AI answers are saying about your category, then decide what to do next.",
      zh: "了解顧客及 AI 答案如何談論您的品類，再決定下一步行動。",
    },
    problem: {
      en: "Conversation data sits in screenshots and exports, and nobody can say with confidence how the brand appears when people ask AI assistants for a recommendation.",
      zh: "社交討論散落在截圖和匯出檔之中；當顧客向 AI 助手查詢推薦時，品牌如何出現，沒有人能清楚說明。",
    },
    deliverable: {
      en: "You get an insight brief with links to its sources. We review AI answers to the agreed questions and recommend which improvements to make first.",
      zh: "您會收到一份附有來源連結的洞察簡報。我們會檢視 AI 搜尋如何回答已確認的問題，並建議優先改善哪些地方。",
    },
    inputs: {
      en: ["Approved topics, brands and competitors", "Public sources we may use, or data you supply as an export", "A defined set of AI-search questions", "Your website pages and approved facts"],
      zh: ["已確認的話題、品牌及競爭對手", "我們可以使用的公開來源，或您提供的匯出資料", "一組已界定的 AI 搜尋問題", "您的網站頁面及已確認資料"],
    },
    outputs: {
      en: ["Insight brief with linked evidence", "Themes, sentiment notes and open questions", "AI-search answer review for the defined questions", "Prioritised content and page improvements"],
      zh: ["附證據連結的洞察簡報", "主題、情緒觀察及待釐清問題", "針對已界定問題的 AI 搜尋答案檢視", "按優先次序排列的內容及頁面改善建議"],
    },
    products: ["social-listening", "aiso"],
    example: "intelligence",
    workflow: [
      { title: { en: "Define the question", zh: "界定問題" }, copy: { en: "Agree the topics, competitors, markets and AI-search questions that matter to a decision.", zh: "先確認與決策相關的話題、競爭對手、市場及 AI 搜尋問題。" } },
      { title: { en: "Gather evidence from sources we may use", zh: "從可以使用的來源收集證據" }, copy: { en: "We use separate, authorised sources for social listening and AI-search checks. The two datasets are never mixed.", zh: "社交聆聽與 AI 搜尋檢查各自使用我們可以使用的來源，兩組資料不會混合計算。" } },
      { title: { en: "Prepare the brief", zh: "整理簡報" }, copy: { en: "AI groups themes, drafts the interpretation and links every point to its source.", zh: "AI 歸納主題、草擬解讀，並把每一點連結到來源。" } },
      { title: { en: "Analyst review", zh: "分析師審閱" }, copy: { en: "An analyst weighs the findings, removes weak evidence and decides which improvements come first.", zh: "分析師會衡量各項發現的重要性，剔除證據不足的內容，再決定優先改善哪些地方。" } },
    ],
    humanDecision: {
      en: "An analyst decides which signals are significant and which improvements are worth doing. AI never publishes a conclusion on its own.",
      zh: "由分析師判斷哪些訊號重要、哪些改善值得執行。AI 不會自行發佈任何結論。",
    },
    evidence: {
      en: "Listening evidence (what people said, where and when) and AI-search evidence (how named assistants answered the defined questions on a given date) are reported separately, with their own limitations.",
      zh: "社交聆聽證據（誰在何時何地說了甚麼）與 AI 搜尋證據（指定 AI 助手在特定日期如何回答已界定問題）分開報告，各自註明限制。",
    },
    startingScope: {
      en: "One brand, up to three competitors and one market, with a monthly brief and a single AI-search question set.",
      zh: "一個品牌、最多三個競爭對手及一個市場，每月一份簡報，加一組 AI 搜尋問題。",
    },
    faqs: [
      { q: { en: "Is AI-search visibility the same as social listening?", zh: "AI 搜尋曝光與社交聆聽是同一回事嗎？" }, a: { en: "No. Listening looks at public conversation. Our GEO scan shows how ready your website is to be found and recommended by AI search; it measures readiness, it does not track AI mentions or guarantee citations. The two use different data and are reported separately.", zh: "不是。社交聆聽著眼於網上公開討論；GEO 體檢顯示您的網站是否準備就緒、能被 AI 搜尋找到並推薦，體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。兩者資料來源不同，會分開報告。" } },
      { q: { en: "Which sources can you monitor?", zh: "可以監察哪些來源？" }, a: { en: "Only sources we have permission to use for your project — typically public platforms available through licensed tools, or exports you supply. We confirm coverage before starting.", zh: "我們只會使用這次合作可以使用的來源，一般是透過授權工具取得的公開平台資料，或由您提供的匯出檔。開始前會先確認覆蓋範圍。" } },
      { q: { en: "Can you guarantee where my brand appears in AI answers?", zh: "您能保證我的品牌在 AI 答案中出現在哪裡嗎？" }, a: { en: "No one can guarantee how an AI assistant will answer. We define the questions, record the answers on a date and recommend improvements you can act on.", zh: "沒有人能保證 AI 助手會如何回答。我們會界定問題、按日期記錄答案，並提出您可以執行的改善建議。" } },
    ],
    services: ["social-listening", "seo-aeo", "business-intelligence"],
    industries: ["beauty-luxury", "hospitality-travel", "b2b-professional-services", "food-beverage"],
  },
  {
    id: "content-production",
    headlineAccent: { en: "your team signs off.", zh: "團隊可以修改和批核" },
    number: "02",
    name: { en: "Content & Creative Production", zh: "內容創作與品牌素材" },
    short: { en: "Content production", zh: "內容製作" },
    job: {
      en: "Turn a brief and approved brand facts into editable copy and visual variants your team signs off.",
      zh: "把簡報及已確認的品牌資料，變成團隊可以修改和批核的文案及視覺版本。",
    },
    problem: {
      en: "Every campaign restarts from a blank page, product facts drift between versions, and approvals happen across chat threads nobody can trace later.",
      zh: "每次宣傳都由零開始，產品資料在不同版本之間走樣，批核散落在聊天記錄中，事後無從追查。",
    },
    deliverable: {
      en: "You receive editable copy, visual variants and a labelled export file. The workflow records the reviewer’s decision.",
      zh: "您會收到可編輯的文案、視覺版本及已標示的匯出檔。流程會記錄審閱人的決定。",
    },
    inputs: {
      en: ["Campaign or content brief", "Approved product facts and claims", "Brand tone and visual rules", "Channel formats required"],
      zh: ["宣傳或內容簡報", "已確認的產品資料及宣稱", "品牌語調及視覺規範", "所需的渠道格式"],
    },
    outputs: {
      en: ["Copy variants per channel", "Visual directions or generated variants", "Review status and comments", "Selected export set"],
      zh: ["按渠道劃分的文案版本", "視覺方向或生成的視覺版本", "審閱狀態及意見", "選定的匯出組合"],
    },
    products: ["creativemax", "whatsapp-aigc"],
    example: "content",
    workflow: [
      { title: { en: "Brief and facts", zh: "簡報與資料" }, copy: { en: "Start from the brief and the approved facts, so claims come from a source rather than memory.", zh: "由簡報及已確認資料出發，令每項宣稱都有來源，而不是憑記憶撰寫。" } },
      { title: { en: "Prepare variants", zh: "準備不同版本" }, copy: { en: "AI Content Studio prepares copy and visual options for each requested format.", zh: "AI Content Studio 按所需格式準備文案及視覺選項。" } },
      { title: { en: "Edit and review", zh: "修改與審閱" }, copy: { en: "Your team edits, approves or returns each variant before anything is used.", zh: "在採用任何內容之前，由團隊修改、批准或退回每個版本。" } },
      { title: { en: "Export and record", zh: "匯出與記錄" }, copy: { en: "Selected items are exported with their review history for reuse.", zh: "選定的內容連同審閱紀錄一併匯出，方便日後重用。" } },
    ],
    humanDecision: {
      en: "A named brand reviewer approves, edits or rejects each item before export. Nothing is published by the workflow.",
      zh: "由指定的品牌審閱人在匯出前批准、修改或退回每項內容。流程本身不會發佈任何內容。",
    },
    evidence: {
      en: "Drafts start from the brief and your approved facts, so reviewers can check each claim against its source.",
      zh: "草稿由簡報及您已確認的資料出發，審閱人可逐一對照來源核對每項宣稱。",
    },
    startingScope: {
      en: "One brand, one campaign type and up to three channel formats, with one review step.",
      zh: "一個品牌、一類宣傳及最多三種渠道格式，設一個審閱步驟。",
    },
    faqs: [
      { q: { en: "Who owns the approved content?", zh: "已批准的內容由誰擁有？" }, a: { en: "Your agreement with FIMMICK determines who owns the approved content. The workflow records who approved each item.", zh: "已批准的內容歸誰所有，按您與 FIMMICK 的協議而定。流程會記錄每項內容由誰批准。" } },
      { q: { en: "Can we use our own brand guidelines?", zh: "可以使用我們自己的品牌指引嗎？" }, a: { en: "Yes. Each workflow follows your approved guidance on tone, claims and visuals.", zh: "可以。每個流程都會遵循您已批准的語調、宣稱及視覺規範。" } },
    ],
    services: ["content-creative", "digitalmarketing", "koc-community"],
    industries: ["retail-ecommerce", "beauty-luxury", "food-beverage", "hospitality-travel"],
  },
  {
    id: "customer-engagement",
    headlineAccent: { en: "before it goes cold.", zh: "不會因延誤而流失" },
    number: "03",
    name: { en: "Customer Engagement & Follow-up", zh: "客戶互動與商機跟進" },
    short: { en: "Customer follow-up", zh: "客戶跟進" },
    job: {
      en: "Make sure every enquiry has an owner, a proposed response and a next task — before it goes cold.",
      zh: "確保每個查詢都有負責人、建議回覆及下一步工作，不會因延誤而流失。",
    },
    problem: {
      en: "Enquiries arrive through forms, messages and events. Some get answered twice, some never, and managers cannot see what happened.",
      zh: "查詢來自表格、訊息及活動；有些被重複回覆，有些無人跟進，管理層亦無法掌握實況。",
    },
    deliverable: {
      en: "Each enquiry record shows who owns it, the proposed reply, what happens next and the follow-up history.",
      zh: "每份查詢紀錄都列明由誰負責、建議如何回覆、下一步要做甚麼，以及過往的跟進情況。",
    },
    inputs: {
      en: ["Enquiry text and channel", "Assignment rules and team owners", "Approved answers and product facts", "Service-level expectations"],
      zh: ["查詢內容及來源渠道", "分派規則及團隊負責人", "已確認的標準答案及產品資料", "服務時限要求"],
    },
    outputs: {
      en: ["Structured enquiry record", "Proposed owner and priority", "Draft response for review", "Next task and follow-up date"],
      zh: ["結構化查詢紀錄", "建議負責人及優先次序", "待審閱的回覆草稿", "下一步工作及跟進日期"],
    },
    products: ["customer-ops"],
    example: "follow-up",
    workflow: [
      { title: { en: "Capture", zh: "記錄" }, copy: { en: "Each enquiry becomes one record, whichever channel it came from.", zh: "無論來自哪個渠道，每個查詢都成為一份紀錄。" } },
      { title: { en: "Classify and propose", zh: "分類與建議" }, copy: { en: "AI suggests what the enquiry is about, who should own it and its priority, and drafts a response from approved answers.", zh: "AI 建議查詢類別、負責人及優先次序，並根據已確認答案草擬回覆。" } },
      { title: { en: "Owner decides", zh: "負責人決定" }, copy: { en: "The owner accepts or changes the assignment and edits the response before anything is sent.", zh: "負責人確認或更改分派，並在發送前修改回覆。" } },
      { title: { en: "Track the next task", zh: "跟進下一步" }, copy: { en: "The next task and its date stay visible until it is closed.", zh: "下一步工作及日期會一直顯示，直至完成為止。" } },
    ],
    humanDecision: {
      en: "The assigned owner decides what is sent and when. Preparing a response is not the same as sending it, and no CRM record changes until the connection is set up and approved.",
      zh: "由獲分派的負責人決定發送內容及時間。準備回覆不等於發送回覆；未經設定及批准的系統串接，不會更改任何 CRM 紀錄。",
    },
    evidence: {
      en: "Each record keeps its source message, the proposed and final owner, and the edits made to the draft.",
      zh: "每份紀錄均保留原始訊息、建議及最終負責人，以及草稿的修改內容。",
    },
    startingScope: {
      en: "Start with one enquiry channel, one team and a set of approved answers. Review open enquiry records each week.",
      zh: "先從一個查詢渠道、一個團隊及一套已確認的答案開始，每週檢視尚待完成的查詢紀錄。",
    },
    faqs: [
      { q: { en: "Will it send WhatsApp or email replies automatically?", zh: "會自動發送 WhatsApp 或電郵回覆嗎？" }, a: { en: "No. The workflow prepares a draft and suggests the next step. A person sends each reply and records it.", zh: "不會。流程只會準備草稿並建議下一步，每個回覆均由人發送並記錄。" } },
      { q: { en: "Do we have to replace our current CRM?", zh: "我們要更換現有的 CRM 嗎？" }, a: { en: "Not necessarily. We look at how you track enquiries today and scope AI CRM around it; connecting to an existing system is scoped separately.", zh: "不一定。我們會先了解您現時如何記錄查詢，再按此界定 AI CRM 的範圍；與現有系統的連接另行界定。" } },
      { q: { en: "How are sensitive enquiries handled?", zh: "敏感查詢如何處理？" }, a: { en: "You define categories that always go straight to a person, with no AI-drafted response.", zh: "您可以界定某些類別必須直接交由專人處理，不會由 AI 草擬回覆。" } },
    ],
    services: ["crm-sales", "customer-experience", "whatsapp-automation"],
    industries: ["property-real-estate", "financial-services", "healthcare-wellness", "b2b-professional-services"],
  },
  {
    id: "website-operations",
    headlineAccent: { en: "into reviewed page updates.", zh: "保持準確" },
    number: "04",
    name: { en: "Website, Commerce & Operations", zh: "網站、電商與日常營運" },
    short: { en: "Website operations", zh: "網站營運" },
    job: {
      en: "Keep website and listing content accurate by turning records organised by field into reviewed page updates.",
      zh: "把按欄位整理的資料紀錄轉化為經審閱的頁面更新，令網站及產品／物業資料保持準確。",
    },
    problem: {
      en: "Product, property or service details change in spreadsheets, and the website catches up days later — sometimes with mistakes nobody reviewed.",
      zh: "產品、物業或服務資料在試算表中更新，網站卻要數日後才跟上，有時更出現無人審閱的錯誤。",
    },
    deliverable: {
      en: "A record organised by field, a reviewed content update, a page preview or export, and the change history.",
      zh: "按欄位整理的資料紀錄、經審閱的內容更新、頁面預覽或匯出檔，以及變更紀錄。",
    },
    inputs: {
      en: ["Product, listing or service records organised by field", "Field rules and required values", "Page templates", "Approval owner for each content type"],
      zh: ["按欄位整理的產品、物業或服務紀錄", "欄位規則及必填資料", "頁面範本", "各類內容的批核負責人"],
    },
    outputs: {
      en: ["Checked record with flagged gaps", "Before/after field comparison", "Page preview or export", "Change history"],
      zh: ["已檢查並標示缺漏的紀錄", "更新前後的欄位對照", "頁面預覽或匯出檔", "變更紀錄"],
    },
    products: ["website-cms"],
    example: "website-ops",
    workflow: [
      { title: { en: "Update the record", zh: "更新紀錄" }, copy: { en: "A change starts in the record organised by field, not in the page text.", zh: "每項變更都由按欄位整理的資料紀錄開始，而不是直接改動頁面文字。" } },
      { title: { en: "Check fields", zh: "檢查欄位" }, copy: { en: "Required fields and rules are checked; gaps are flagged instead of guessed.", zh: "檢查必填欄位及規則；缺漏會被標示，而不是自行猜測填補。" } },
      { title: { en: "Review the change", zh: "審閱變更" }, copy: { en: "The owner sees the before/after fields and the page preview, then approves or returns it.", zh: "負責人查看更新前後的欄位及頁面預覽，再決定批准或退回。" } },
      { title: { en: "Export and log", zh: "匯出與記錄" }, copy: { en: "Once your content management system is set up, approved updates can be exported or published through it. A record of each change is kept.", zh: "內容管理系統設定完成後，便可透過系統匯出或發佈已獲批准的更新。每項變更均有紀錄。" } },
    ],
    humanDecision: {
      en: "A content owner approves each change before it reaches a page. Listing preparation does not include inventory, payment, refund or order management.",
      zh: "每項變更在上載頁面前均須由內容負責人批准。準備上架資料並不包括庫存、付款、退款或訂單管理。",
    },
    evidence: {
      en: "The change history shows which field changed, who approved it and which page it affected.",
      zh: "變更紀錄會顯示哪個欄位改動了、由誰批准，以及影響了哪個頁面。",
    },
    startingScope: {
      en: "Start with one content type on one site, such as product or property listings. One person approves the updates.",
      zh: "先從一個網站的一類內容入手，例如產品或物業資料，由一人負責批核更新。",
    },
    faqs: [
      { q: { en: "Does this solution manage stock, payments or orders?", zh: "這個方案會管理庫存、付款或訂單嗎？" }, a: { en: "No. This solution prepares and reviews content. Commerce transactions stay in your commerce platform.", zh: "不會。此方案負責準備及審閱內容；交易仍在您的電商平台處理。" } },
      { q: { en: "Which content management systems do you work with?", zh: "支援哪些內容管理系統？" }, a: { en: "We confirm compatibility when we define the scope. If publishing is not connected, we provide an export file for your team to upload.", zh: "我們會在界定範圍時確認系統是否兼容。如未連接發佈功能，我們會提供匯出檔，由您的團隊上載。" } },
      { q: { en: "Can updates go live without approval?", zh: "更新可以不經負責人批准便上線嗎？" }, a: { en: "No. Every change needs its owner’s approval before it reaches a page, and the change history shows who approved it.", zh: "不可以。每項變更在上載頁面前都需要負責人批准，變更紀錄亦會顯示由誰批准。" } },
    ],
    services: ["ecommerce-growth", "workflow-automation", "data-hub"],
    industries: ["property-real-estate", "retail-ecommerce", "food-beverage", "hospitality-travel"],
  },
];

export const solutionById = (id: SolutionId) => solutions.find((s) => s.id === id)!;
