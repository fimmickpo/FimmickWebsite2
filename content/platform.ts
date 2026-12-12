import type { L } from "@/lib/i18n";

export type LayerId = "data" | "tasks" | "approvals" | "records";

export type PlatformLayer = {
  id: LayerId;
  number: string;
  name: L;
  question: L;
  explanation: L;
  shows: L<string[]>;
  /** What this layer contributes in the shared sample scenario. */
  scenario: { label: L; items: L<string[]> };
};

/**
 * One coherent scenario runs through the platform page, the content example
 * and the explainer film: a sample brand launching a reusable bottle.
 * All values are illustrative sample data.
 */
export const sampleScenario = {
  brand: { en: "Sample brand · Reusable bottle", zh: "示例品牌·可重用水樽" },
  steps: [
    { en: "Brand context", zh: "品牌資料" },
    { en: "Content preparation", zh: "內容準備" },
    { en: "Human review", zh: "人手審閱" },
    { en: "Selected export", zh: "選定匯出" },
    { en: "Record", zh: "記錄" },
  ],
} satisfies { brand: L; steps: L[] };

export const platformLayers: PlatformLayer[] = [
  {
    id: "data",
    number: "01",
    name: { en: "Data & Knowledge", zh: "資料與知識" },
    question: { en: "What information is this based on?", zh: "這項工作根據甚麼資料？" },
    explanation: {
      en: "Each workflow can use only the sources approved for that job, such as your brand facts, product records, answer library or external data.",
      zh: "每個流程只可查閱該項工作已批准使用的資料，例如您的品牌資料、產品紀錄、答案庫或外部資料。",
    },
    shows: {
      en: ["Source record", "Approved facts and claims", "Access permissions for each workflow"],
      zh: ["來源紀錄", "已確認的資料及宣稱", "按流程設定的存取權限"],
    },
    scenario: {
      label: { en: "Approved brand facts", zh: "已確認品牌資料" },
      items: {
        en: ["Product: 750 ml reusable bottle", "Double-wall stainless steel", "Colours: Harbour Blue, Stone, Lime", "No price supplied — do not mention price"],
        zh: ["產品：750 毫升可重用水樽", "雙層不銹鋼", "顏色：海港藍、岩石灰、青檸", "未提供價格——不得提及價錢"],
      },
    },
  },
  {
    id: "tasks",
    number: "02",
    name: { en: "AI Tasks & Tools", zh: "AI 任務與工具" },
    question: { en: "What work can AI prepare or carry out?", zh: "AI 可以準備或執行哪些工作？" },
    explanation: {
      en: "At each step, AI uses approved tools to draft, sort, compare or check the work. You can see what each step should produce and which actions it can and cannot take.",
      zh: "AI 按步驟使用已批准的工具草擬、分類、比較或核對資料。您可看到每一步要交付甚麼，以及哪些行動可以執行、哪些禁止執行。",
    },
    shows: {
      en: ["Named steps", "What AI is allowed to do with each tool", "Outputs prepared for review"],
      zh: ["各步驟的名稱", "AI 可如何使用各項工具", "供審閱的成果"],
    },
    scenario: {
      label: { en: "Prepared work", zh: "準備好的工作" },
      items: {
        en: ["Draft Instagram caption (EN + 繁中)", "Draft store-invitation copy", "Visual direction: three colourway variants", "Check: no price, no unapproved claims"],
        zh: ["草擬 Instagram 文案（英文＋繁中）", "草擬門市邀請文案", "視覺方向：三款顏色版本", "檢查：沒有價錢、沒有未確認宣稱"],
      },
    },
  },
  {
    id: "approvals",
    number: "03",
    name: { en: "Reviews and decisions", zh: "審閱與決策分工" },
    question: { en: "Where does my team decide?", zh: "團隊在哪些環節作決定？" },
    explanation: {
      en: "You choose when someone needs to approve, correct or reject the work. Your team knows who decides next. If someone edits an approved item, it goes back for review.",
      zh: "您可決定哪些環節需要專人批准、修改或拒絕已準備的工作。團隊知道下一步由誰決定。已批准的內容如有修改，便會退回重新審閱。",
    },
    shows: {
      en: ["Reviewer action", "Correction or rejection", "Who decides next"],
      zh: ["審閱人的行動", "修改或拒絕", "下一步由誰負責"],
    },
    scenario: {
      label: { en: "Brand reviewer decision", zh: "品牌審閱人決定" },
      items: {
        en: ["Caption edited: tone softened", "Store invitation approved", "One visual variant returned: wrong colour name", "Owner: Brand Manager (sample)"],
        zh: ["文案已修改：語氣調整得更親切", "門市邀請已批准", "一款視覺版本被退回：顏色名稱錯誤", "負責人：品牌經理（示例）"],
      },
    },
  },
  {
    id: "records",
    number: "04",
    name: { en: "Records & Improvement", zh: "紀錄與改善" },
    question: { en: "What happened, and what can we improve?", zh: "發生了甚麼？有甚麼可以改善？" },
    explanation: {
      en: "Each export includes the selected output, its sources, review notes and any exceptions. Your team can use this record to reuse the work and see what to improve next time.",
      zh: "每份匯出檔都包含所選成果、相關資料來源、審閱意見及任何例外情況。您的團隊可參照這份紀錄重用成果，找出下次要改善的地方。",
    },
    shows: {
      en: ["Output reference", "Review history", "Exception record"],
      zh: ["輸出編號", "審閱歷史", "例外紀錄"],
    },
    scenario: {
      label: { en: "Export record", zh: "匯出紀錄" },
      items: {
        en: ["Exported: caption + invitation (sample file)", "Review notes attached", "Exception: colour name mismatch logged", "Next round: add colour names to the facts list"],
        zh: ["已匯出：文案＋邀請（示例檔案）", "附上審閱意見", "例外：已記錄顏色名稱不符", "下一輪：把顏色名稱加入資料清單"],
      },
    },
  },
];

export const integrationNotes: { title: L; copy: L }[] = [
  { title: { en: "Connections for each workflow", zh: "按工作需要串接系統" }, copy: { en: "For each workflow, we agree what your content management system, CRM, messaging service or data export needs to do. We then set up and test that connection. The connections in place determine whether products can share data, recognise the same users or coordinate tasks.", zh: "我們按每個流程的需要議定串接範圍，再設定及測試網站內容管理系統、客戶管理系統、訊息服務或資料匯出。產品之間能否共用資料、識別同一位使用者或協調工作，視乎實際串接安排。" } },
  { title: { en: "Read before write", zh: "先讀取，後寫入" }, copy: { en: "Most workflows start by reading approved sources and producing an export. Writing back to another system is a separate, explicitly approved step.", zh: "大部分流程先讀取已確認來源並產生匯出檔；寫回其他系統屬另一個需明確批准的步驟。" } },
  { title: { en: "Your systems stay yours", zh: "系統仍由您掌控" }, copy: { en: "Transactions, payments, customer messaging and CRM ownership remain in your existing platforms unless a connection is agreed.", zh: "除非另有協議，交易、付款、顧客訊息及 CRM 仍由您現有平台負責。" } },
  { title: { en: "Exports are the safe starting point", zh: "以匯出作為穩妥起點" }, copy: { en: "Where a connection is not yet available, the output is a labelled file your team can check and upload.", zh: "如暫未有串接，輸出會是已標示的檔案，由團隊檢查後自行上載。" } },
];

export const integrationTypes: { name: L; examples: L; mode: L }[] = [
  { name: { en: "Content management", zh: "內容管理" }, examples: { en: "Website content management system, product or listing records", zh: "網站內容管理系統、產品或上架資料紀錄" }, mode: { en: "Export by default. Publishing needs a separate setup and approval.", zh: "預設提供匯出檔，發佈須另作設定並經人手批准。" } },
  { name: { en: "Customer records", zh: "客戶紀錄" }, examples: { en: "CRM, enquiry inboxes, form submissions", zh: "CRM、查詢收件箱、表格提交" }, mode: { en: "Read records and prepare updates. Changes to your records require a separate agreement.", zh: "讀取紀錄並擬備更新內容。直接更改紀錄的範圍須另行議定。" } },
  { name: { en: "Messaging", zh: "訊息渠道" }, examples: { en: "WhatsApp Business via an approved provider, email", zh: "透過認可供應商的 WhatsApp Business、電郵" }, mode: { en: "Draft by default; sending only with approval rules", zh: "預設草擬；只在有批核規則時發送" } },
  { name: { en: "Analytics and listening data", zh: "分析及聆聽資料" }, examples: { en: "Licensed listening tools, analytics exports, supplied spreadsheets", zh: "授權聆聽工具、匯出的分析資料、客戶提供的試算表" }, mode: { en: "Read only", zh: "只讀" } },
];

export const governancePrinciples: { title: L; copy: L }[] = [
  { title: { en: "Purpose before access", zh: "先有目的，後有權限" }, copy: { en: "By default, each workflow can access only the data and tools it needs for its agreed purpose.", zh: "每個流程預設只可使用議定用途所需的資料及工具。" } },
  { title: { en: "People decide the outcomes that matter", zh: "重要結果由人決定" }, copy: { en: "Publishing, sending, spending, sensitive data and exceptions sit with named people.", zh: "發佈、發送、支出、敏感資料及例外情況，均由指定人員負責。" } },
  { title: { en: "Every change is visible", zh: "每項變更都清晰可見" }, copy: { en: "Drafts, edits, approvals, rejections and exports are recorded so the team can see what happened.", zh: "草稿、修改、批准、拒絕及匯出都有記錄，團隊可清楚知道發生了甚麼。" } },
  { title: { en: "Exceptions improve the system", zh: "從例外中改善" }, copy: { en: "Your team’s corrections and rejected items help refine the rules, facts and instructions AI uses next time.", zh: "團隊的修正及被拒絕的項目，會成為改善 AI 下次採用的規則、事實及指示的依據。" } },
];

export const governanceBoundary: L = {
  en: "For each engagement, FIMMICK confirms in writing where your workflow is hosted, how users sign in, what the audit log records and which compliance requirements apply. This description of our workflow design does not certify its security.",
  zh: "每次合作，FIMMICK 都會以書面確認託管安排、如何核實使用者身分、審計記錄涵蓋哪些操作，以及適用的合規要求。上述流程設計說明並非安全認證。",
};
