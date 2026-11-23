/**
 * Product demo copy: the walkthrough captions and the sample-screen labels on the product pages.
 * New strings, drafted to the brand guideline (書面語, 您, no exclamation marks, product UI with synthetic
 * data labelled Sample / 示例, the GEO disclaimer beside any scan claim). Each screen shows only what its
 * product page already states. Pending marketing sign-off. zh-Hans is the zh-Hant text through lib/hans.ts.
 */
export type DemoText = { en: string; "zh-hant": string };

export const DEMO_LABELS = {
  sample: { en: "Sample", "zh-hant": "示例" },
  play: { en: "Play walkthrough", "zh-hant": "播放流程" },
  pause: { en: "Pause", "zh-hant": "暫停" },
  steps: { en: "Walkthrough steps", "zh-hant": "流程步驟" },
  synthetic: { en: "Sample with synthetic data.", "zh-hant": "示例，所用資料均為虛構。" },
} satisfies Record<string, DemoText>;

export const NEW_DEMO_COPY_FOR_APPROVAL = {
  geo: {
    title: { en: "GEO / AI SEO scan", "zh-hant": "GEO / AI SEO 體檢" },
    note: {
      en: "It measures readiness; it does not track AI mentions or guarantee citations.",
      "zh-hant": "體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。",
    },
    captions: [
      { en: "Enter your website address.", "zh-hant": "輸入網站地址。" },
      { en: "The scan checks the page and site-wide files.", "zh-hant": "體檢會檢查網頁及全站檔案。" },
      { en: "Read each check and which fixes to take first.", "zh-hant": "查看每項檢查，以及應先處理的修正。" },
      { en: "Your web team reviews and applies the fixes.", "zh-hant": "由您的網站團隊審閱並套用修正。" },
      { en: "Re-scan to check each fix.", "zh-hant": "重新體檢，確認每項修正。" },
    ],
    ui: {
      address: { en: "Website address", "zh-hant": "網站地址" },
      run: { en: "Run free scan", "zh-hant": "免費體檢" },
      scanning: { en: "Scanning", "zh-hant": "體檢中" },
      checking: { en: "Checking", "zh-hant": "檢查中" },
      found: { en: "Found", "zh-hant": "已找到" },
      missing: { en: "Missing", "zh-hant": "未找到" },
      readiness: { en: "Readiness", "zh-hant": "就緒程度" },
      core: { en: "Core", "zh-hant": "Core" },
      extended: { en: "Extended", "zh-hant": "Extended" },
      geoGroup: { en: "GEO", "zh-hant": "GEO" },
      fixFirst: { en: "Fix first", "zh-hant": "優先修正" },
      fix1: { en: "Add an llms.txt file", "zh-hant": "加入 llms.txt 檔案" },
      fix2: { en: "Add FAQ schema to service pages", "zh-hant": "為服務頁加入 FAQ schema" },
      fix3: { en: "Give each page a clear title", "zh-hant": "為每頁設定清晰標題" },
      evidence: { en: "Evidence coverage: 12 of 14 checks", "zh-hant": "證據覆蓋：14 項中的 12 項" },
      applied: { en: "Applied by your web team", "zh-hant": "已由網站團隊套用" },
      inReview: { en: "In review", "zh-hant": "審閱中" },
      control: { en: "Nothing changes on your site until your team applies it.", "zh-hant": "網站團隊套用前，網站不會有任何改動。" },
      rescan: { en: "Re-scan", "zh-hant": "重新體檢" },
      passed: { en: "Now passing", "zh-hant": "現已通過" },
    },
  },
} as const;

/** One block of a sample screen; components/v52/demos/ProductDemo.tsx renders each kind. */
export type DemoTone = "ok" | "pending";
export type DemoBlock =
  | { k: "kicker"; text: DemoText }
  | { k: "field"; label: DemoText; value: DemoText }
  | { k: "rows"; items: { icon: "tick" | "cross" | "wait" | "dot"; label: DemoText; meta?: DemoText; mono?: boolean }[] }
  | { k: "board"; cols: { title: DemoText; count: number; cards: DemoText[] }[] }
  | { k: "bars"; label: DemoText; items: { label: DemoText; value: number; shown: string }[] }
  | { k: "meter"; label: DemoText; value: number; shown: string }
  | { k: "post"; image: DemoText; title: DemoText; body: DemoText; status: DemoText; tone: DemoTone }
  | { k: "card"; kicker: DemoText; title: DemoText; body: DemoText }
  | { k: "actions"; items: { label: DemoText; state: "primary" | "ghost" | "chosen" | "dim" }[] }
  | { k: "pill"; text: DemoText; tone: DemoTone }
  | { k: "muted"; text: DemoText }
  | { k: "numbered"; items: { label: DemoText; status?: DemoText; tone?: DemoTone }[] }
  | { k: "wire" };
export type DemoSpec = { title: DemoText; note: DemoText; captions: DemoText[]; screens: DemoBlock[][] };

const T = (en: string, zh: string): DemoText => ({ en, "zh-hant": zh });
const APPROVE = T("Approve", "批准");
const AGREED = T("Agreed", "已確定");

/**
 * The other product walkthroughs, as data. Each step shows only what that product page states; names,
 * figures and messages are invented (Sample / 示例). Pending marketing sign-off, like the GEO copy above.
 */
export const NEW_DEMO_SPECS_FOR_APPROVAL = {
  "ai-website": {
    title: T("Website project", "網站項目"),
    note: T("The scope is agreed for each project.", "範圍按每個項目協定。"),
    captions: [
      T("Agree what the site must do for your business.", "確定網站需要為您的業務完成的工作。"),
      T("FIMMICK builds to the agreed scope.", "FIMMICK 按協定範圍建置。"),
      T("We check the site before it goes live.", "上線前，我們會檢查網站。"),
      T("We review it together; it goes live after your sign-off.", "與您的團隊一同審閱，經您確認後才上線。"),
    ],
    screens: [
      [
        { k: "kicker", text: T("Requirements", "需求") },
        { k: "rows", items: [
          { icon: "tick", label: T("Visitor journey for your sector", "切合行業的訪客流程"), meta: AGREED },
          { icon: "tick", label: T("Pages and content", "頁面及內容"), meta: AGREED },
          { icon: "tick", label: T("Online store: products, inventory and orders", "網上商店：產品、存貨及訂單"), meta: AGREED },
          { icon: "tick", label: T("Enquiry form to your team", "直達您團隊的查詢表格"), meta: AGREED },
        ] },
      ],
      [
        { k: "wire" },
        { k: "meter", label: T("Pages built", "已建置頁面"), value: 75, shown: "6 / 8" },
      ],
      [
        { k: "kicker", text: T("Pre-launch check", "上線前檢查") },
        { k: "rows", items: [
          { icon: "tick", label: T("Links and forms", "連結及表格"), meta: T("Checked", "已檢查") },
          { icon: "tick", label: T("Mobile layout", "手機版面"), meta: T("Checked", "已檢查") },
          { icon: "tick", label: T("Page titles and descriptions", "頁面標題及描述"), meta: T("Checked", "已檢查") },
          { icon: "wait", label: T("AI-search readiness (GEO scan)", "AI 搜尋就緒程度（GEO 體檢）"), meta: T("Checking", "檢查中") },
        ] },
      ],
      [
        { k: "pill", text: T("Ready for your review", "待您審閱"), tone: "pending" },
        { k: "card", kicker: T("Review together", "一同審閱"), title: T("www.example.com", "www.example.com"), body: T("8 pages, online store and enquiry form, checked before launch.", "8 個頁面、網上商店及查詢表格，已於上線前檢查。") },
        { k: "actions", items: [{ label: T("Approve launch", "確認上線"), state: "primary" }, { label: T("Request a change", "要求修改"), state: "ghost" }] },
        { k: "muted", text: T("It goes live only after your sign-off.", "經您確認後，網站才會上線。") },
      ],
    ],
  },
  aip: {
    title: T("FIMMICK AI Platform", "FIMMICK AI Platform"),
    note: T("AI prepares the drafts; your team decides whether each post goes out.", "AI 準備草稿，由您的團隊決定每則貼文是否發佈。"),
    captions: [
      T("AI agents research topics for your audience.", "AI 代理為您的受眾研究相關題目。"),
      T("The platform drafts an on-brand post, with copy and image.", "平台按品牌風格草擬貼文，包括文案及圖像。"),
      T("Your team reviews and edits the draft.", "您的團隊審閱並修改草稿。"),
      T("Your team decides whether it goes out on your own channels.", "由您的團隊決定是否透過自家渠道發佈。"),
    ],
    screens: [
      [
        { k: "field", label: T("Brand", "品牌"), value: T("Example Café", "示例咖啡室") },
        { k: "kicker", text: T("Research", "研究") },
        { k: "rows", items: [
          { icon: "tick", label: T("Seasonal menu launch", "季節菜單推出"), meta: T("Selected", "已選") },
          { icon: "dot", label: T("Weekend brunch ideas", "週末早午餐提案") },
          { icon: "dot", label: T("Behind the counter: a day with our baristas", "吧台背後：咖啡師的一天") },
        ] },
      ],
      [
        { k: "post", image: T("Image draft", "圖像草稿"), title: T("Our autumn menu, from this Friday", "秋季菜單，本週五起供應"), body: T("Three new dishes made with autumn produce. Book a table or drop by.", "三款以秋季食材炮製的新菜式，歡迎訂座或隨時光臨。"), status: T("Draft", "草稿"), tone: "pending" },
      ],
      [
        { k: "kicker", text: T("Review notes", "審閱備註") },
        { k: "rows", items: [
          { icon: "tick", label: T("Headline shortened", "標題已精簡"), meta: T("Edited by your team", "已由團隊修改") },
          { icon: "tick", label: T("Image resized for the feed", "圖像已按版面調整尺寸"), meta: T("Edited by your team", "已由團隊修改") },
          { icon: "wait", label: T("Brand terms", "品牌用語"), meta: T("In review", "審閱中") },
        ] },
      ],
      [
        { k: "post", image: T("Image", "圖像"), title: T("Autumn menu from Friday", "秋季菜單本週五起供應"), body: T("Three new dishes made with autumn produce. Book a table or drop by.", "三款以秋季食材炮製的新菜式，歡迎訂座或隨時光臨。"), status: T("Approved by your team", "已由團隊批准"), tone: "ok" },
        { k: "actions", items: [{ label: APPROVE, state: "chosen" }, { label: T("Edit again", "再次修改"), state: "dim" }, { label: T("Do not post", "不發佈"), state: "dim" }] },
        { k: "muted", text: T("Your team posts it through your own channels.", "由您的團隊透過自家渠道發佈。") },
      ],
    ],
  },
  "crm-ops": {
    title: T("AI CRM · Revenue Desk", "AI CRM · Revenue Desk"),
    note: T("Connections and actions are confirmed per project; a person confirms sensitive actions.", "連接及操作按每個項目確認；敏感操作須由同事確認。"),
    captions: [
      T("See lead stages on Revenue Desk.", "在 Revenue Desk 查看潛在客戶的階段。"),
      T("Start with the priority action list.", "先處理優先行動清單。"),
      T("AI Review suggests an action, with review notes.", "AI Review 提出建議行動及審閱備註。"),
      T("A person approves, requests a change or rejects.", "由同事批准、要求修改或拒絕。"),
    ],
    screens: [
      [
        { k: "board", cols: [
          { title: T("New", "新查詢"), count: 12, cards: [T("Peak Tutors", "山頂補習社"), T("North Bakery", "北角麵包店")] },
          { title: T("Contacted", "已聯絡"), count: 8, cards: [T("Lantern Studio", "燈籠工作室")] },
          { title: T("Quote sent", "已報價"), count: 5, cards: [T("Harbour Florist", "海港花店")] },
          { title: T("Won", "已成交"), count: 3, cards: [T("Tide Fitness", "海浪健身")] },
        ] },
      ],
      [
        { k: "kicker", text: T("Priority actions", "優先行動") },
        { k: "rows", items: [
          { icon: "dot", label: T("Follow up the quote: Lantern Studio", "跟進報價：燈籠工作室"), meta: T("Due today", "今日到期") },
          { icon: "dot", label: T("Renewal in 30 days: Harbour Florist", "30 日後續約：海港花店"), meta: T("Renewal", "續約") },
          { icon: "dot", label: T("New enquiry, no reply yet: Peak Tutors", "新查詢尚未回覆：山頂補習社"), meta: T("New", "新") },
        ] },
      ],
      [
        { k: "card", kicker: T("AI Review", "AI Review"), title: T("Send the renewal reminder to Harbour Florist", "向海港花店發送續約提示"), body: T("Review note: consent record found; last contact five months ago.", "審閱備註：已找到同意紀錄；上次聯絡為五個月前。") },
        { k: "actions", items: [{ label: APPROVE, state: "primary" }, { label: T("Request a change", "要求修改"), state: "ghost" }, { label: T("Reject", "拒絕"), state: "ghost" }] },
      ],
      [
        { k: "pill", text: T("Confirmed by a person", "已由同事確認"), tone: "ok" },
        { k: "card", kicker: T("AI Review", "AI Review"), title: T("Send the renewal reminder to Harbour Florist", "向海港花店發送續約提示"), body: T("Approved by Account manager, 10:24.", "批准人：客戶經理，10:24。") },
        { k: "muted", text: T("Your team decides which customers are contacted, based on your own consent records.", "由您的團隊根據自家的同意紀錄，決定聯絡哪些客戶。") },
      ],
    ],
  },
  "property-tools": {
    title: T("AI Ops", "AI Ops"),
    note: T("The work to monitor and the decisions to record are agreed for each project.", "需要監察的工作及需要記錄的決定，按每個項目協定。"),
    captions: [
      T("See to-dos and batch jobs in one staff workspace.", "在同一員工工作區查看待辦事項及批次工作。"),
      T("Check the health of background jobs.", "檢查背景工作的運作狀況。"),
      T("Items that need a decision wait for your team.", "需要決定的項目會等待您的團隊處理。"),
      T("The decision is recorded and shows in reports.", "決定會被記錄，並反映在報告中。"),
    ],
    screens: [
      [
        { k: "kicker", text: T("Staff workspace", "員工工作區") },
        { k: "rows", items: [
          { icon: "dot", label: T("Reply to 3 customer messages", "回覆 3 則客戶訊息"), meta: T("To do", "待辦") },
          { icon: "dot", label: T("Nightly member import", "每晚會員資料匯入"), meta: T("Batch job", "批次工作") },
          { icon: "dot", label: T("Monthly statement run", "每月結單處理"), meta: T("Batch job", "批次工作") },
        ] },
      ],
      [
        { k: "kicker", text: T("Background jobs", "背景工作") },
        { k: "rows", items: [
          { icon: "tick", label: T("Member import", "會員資料匯入"), meta: T("Completed", "已完成") },
          { icon: "tick", label: T("Statement run", "結單處理"), meta: T("Completed", "已完成") },
          { icon: "cross", label: T("Email sync", "電郵同步"), meta: T("Needs attention", "需要處理") },
        ] },
      ],
      [
        { k: "card", kicker: T("For review", "待審閱"), title: T("Refund request, order 1042", "退款申請：訂單 1042"), body: T("The amount is above the limit your team set.", "金額超出您團隊設定的上限。") },
        { k: "actions", items: [{ label: APPROVE, state: "primary" }, { label: T("Reject", "拒絕"), state: "ghost" }] },
      ],
      [
        { k: "pill", text: T("Decision recorded", "決定已記錄"), tone: "ok" },
        { k: "muted", text: T("Approved by Operations lead, 14:32.", "批准人：營運主管，14:32。") },
        { k: "bars", label: T("Items reviewed this week", "本週已審閱項目"), items: [
          { label: T("Approved", "已批准"), value: 70, shown: "14" },
          { label: T("Rejected", "已拒絕"), value: 20, shown: "4" },
          { label: T("Waiting", "待處理"), value: 10, shown: "2" },
        ] },
      ],
    ],
  },
  "social-listening": {
    title: T("AI Social Listening", "AI Social Listening"),
    note: T("The source scope is agreed for each project; no automatic replies.", "來源範圍按每個項目協定；不設自動回覆。"),
    captions: [
      T("Agree the question and the public-source scope.", "與您的團隊確定問題及公開來源範圍。"),
      T("The dashboard shows trends and consumer themes.", "儀表板顯示趨勢及消費者主題。"),
      T("Your team reviews the source conversations.", "您的團隊審閱原始對話。"),
      T("Your team decides the next step.", "由您的團隊決定下一步。"),
    ],
    screens: [
      [
        { k: "field", label: T("Question", "問題"), value: T("What do customers say about our delivery?", "顧客如何評價我們的送貨服務？") },
        { k: "kicker", text: T("Public-source scope", "公開來源範圍") },
        { k: "rows", items: [
          { icon: "tick", label: T("Public forums", "公開討論區"), meta: AGREED },
          { icon: "tick", label: T("Public review sites", "公開評論網站"), meta: AGREED },
          { icon: "wait", label: T("Social platforms", "社交平台"), meta: T("Permissions under review", "權限評估中") },
        ] },
      ],
      [
        { k: "bars", label: T("Consumer themes, share of conversations, last 30 days", "消費者主題，對話佔比，過去 30 日"), items: [
          { label: T("Delivery time", "送貨時間"), value: 45, shown: "45%" },
          { label: T("Packaging", "包裝"), value: 25, shown: "25%" },
          { label: T("Price", "價格"), value: 20, shown: "20%" },
          { label: T("Customer service", "客戶服務"), value: 10, shown: "10%" },
        ] },
      ],
      [
        { k: "kicker", text: T("Source conversations", "原始對話") },
        { k: "rows", items: [
          { icon: "tick", label: T("“Arrived a day late, but well packed.”", "「遲了一天送到，但包裝妥當。」"), meta: T("Forum", "討論區") },
          { icon: "tick", label: T("“Can I choose an evening slot?”", "「可以選擇晚間時段嗎？」"), meta: T("Review site", "評論網站") },
          { icon: "wait", label: T("“The box was too big for two items.”", "「兩件貨品用了太大的箱。」"), meta: T("In review", "審閱中") },
        ] },
      ],
      [
        { k: "kicker", text: T("Next steps", "下一步") },
        { k: "numbered", items: [
          { label: T("Look into evening delivery slots", "研究晚間送貨時段"), status: T("Team decision", "團隊決定"), tone: "ok" },
          { label: T("Brief the content team on packaging", "向內容團隊簡報包裝主題"), status: T("Team decision", "團隊決定"), tone: "ok" },
        ] },
        { k: "muted", text: T("No automatic replies; your team decides what to do.", "不設自動回覆，由您的團隊決定如何跟進。") },
      ],
    ],
  },
} satisfies Record<string, DemoSpec>;
