/**
 * Product pages for AI Content Calendar (NEW-004) and AI Ad Copilot (NEW-005), asked for by Willy on
 * 30 Nov 2026 and published the same day ("publish them and link the hub cards"). Sources, nothing invented:
 * - the /products hub cards (approved copy) for the summary and boundary lines;
 * - the website-animation allow-list (AI product pack, ALLOW-LIST.md) for the features: one line per form
 *   row whose screen was captured, worded to what the screen shows. Rows that are 待確認 or not captured
 *   (Calendar L584–L588, day and board views; Ad Copilot L709, L713, budget settings) are left out.
 * Must not imply: auto-publish, auto-send, auto-approve, ads or budgets changing themselves, an execute
 * confirmation, or publishing to Xiaohongshu (it has no publishing API; marking only changes the calendar).
 */
export const PRODUCT_DRAFTS_DATE = "2026-11-30";

type Text = { en: string; zh: string };
type Feature = { formLine: string; text: Text };
type Card = { title: Text; text: Text };
type Step = { title: Text; text: Text };
type Qa = { q: Text; a: Text };
export type ProductDraft = {
  slug: string;
  name: string;
  title: Text;
  /** The phrase in the title set as the display accent (every legacy-layout headline carries one). */
  accent: Text;
  /** The customer's problem, in their words (selling-page rewrite, Willy, 30 Nov 2026). */
  problem: Text;
  lead: Text;
  pains: { heading: Text; items: Card[] };
  steps: { heading: Text; items: Step[] };
  boundary: Text;
  features: Feature[];
  faqs: Qa[];
  /** Related client work, when a published case fits. */
  proof?: { text: Text; href: string; label: Text };
};

export const PRODUCT_PAGE_COPY = {
  products: { en: "Products", zh: "產品" },
  features: { en: "What’s in the product", zh: "產品包括甚麼" },
  problem: { en: "The problem", zh: "問題所在" },
  how: { en: "How it works", zh: "運作方式" },
  faq: { en: "Questions", zh: "常見問題" },
  proof: { en: "In client work", zh: "客戶實例" },
  finalTitle: { en: "Talk it through in a 20-minute consultation.", zh: "與我們詳細商討。" },
  cta: { en: "Book a 20-minute consultation", zh: "預約 20 分鐘諮詢" },
  back: { en: "All products", zh: "所有產品" },
  pages: {
    "content-calendar": {
      slug: "content-calendar",
      name: "AI Content Calendar",
      title: { en: "See every post on one calendar, and check it before it goes out.", zh: "在同一日曆看清每篇帖文，發出前先檢查。" },
      accent: { en: "one calendar", zh: "同一日曆" },
      problem: {
        en: "Content plans live in spreadsheets and chat threads, drafts go missing, and nobody checks a post until it is already live.",
        zh: "內容計劃散落在試算表和聊天記錄中，草稿容易遺失，帖文往往上線後才有人檢查。",
      },
      lead: {
        en: "A content workspace for planning and reviewing your posts: calendar views, draft editing with a pre-post check, an Instagram grid preview and a guided flow for making a complete post.",
        zh: "用於規劃及檢視帖文的內容工作空間：日曆檢視、附發文前檢查的草稿編輯、IG 格狀預覽，以及製作完整貼文的引導流程。",
      },
      pains: {
        heading: { en: "Why content calendars fall apart", zh: "為何內容日曆總是失控" },
        items: [
          { title: { en: "The plan lives in five places", zh: "計劃分散在多處" }, text: { en: "Ideas in chat, dates in a spreadsheet, drafts in documents. Nobody sees the whole month at once.", zh: "靈感在聊天記錄，日期在試算表，草稿在文件。沒有人能一眼看清整個月。" } },
          { title: { en: "Posts go out unchecked", zh: "帖文未經檢查便發出" }, text: { en: "Under deadline pressure, a post is published before anyone looks at it again.", zh: "趕期限時，帖文往往未經再次檢查便已發出。" } },
          { title: { en: "The feed looks uneven", zh: "版面看來雜亂" }, text: { en: "Without seeing posts side by side, the Instagram grid ends up inconsistent.", zh: "不把帖文並排檢視，IG 格狀版面便容易參差。" } },
        ],
      },
      steps: {
        heading: { en: "From idea to a checked draft", zh: "由靈感到經檢查的草稿" },
        items: [
          { title: { en: "Plan the month", zh: "規劃整個月" }, text: { en: "Lay out posts in month or week view, with a status label on each, such as draft or idea.", zh: "以月或週檢視編排帖文，每篇附狀態標籤，例如草稿或靈感。" } },
          { title: { en: "Make the post", zh: "製作貼文" }, text: { en: "A step-by-step flow takes you from platform and template to your idea. Xiaohongshu, Instagram and Facebook are platform options.", zh: "分步流程由選擇平台及範本，帶您到輸入靈感。平台選項包括小紅書、Instagram 及 Facebook。" } },
          { title: { en: "Check before posting", zh: "發文前先檢查" }, text: { en: "Edit the draft and run the pre-post check before it goes anywhere.", zh: "編輯草稿，並在發出前完成發文前檢查。" } },
          { title: { en: "Preview the grid", zh: "預覽格狀版面" }, text: { en: "See how posts sit together in an Instagram grid preview.", zh: "以 IG 格狀預覽，查看帖文並排的效果。" } },
        ],
      },
      faqs: [
        { q: { en: "Does it post to Xiaohongshu for us?", zh: "會代我們在小紅書發文嗎？" }, a: { en: "No. Xiaohongshu has no publishing API: post it yourself on Xiaohongshu, then mark it as published here. Marking only changes the calendar status.", zh: "不會。小紅書沒有發佈 API：請先到小紅書手動發文，再回來標記為已發佈。標記只會更改日曆狀態。" } },
        { q: { en: "Which platforms can we plan for?", zh: "可以為哪些平台規劃內容？" }, a: { en: "Xiaohongshu, Instagram and Facebook are platform options in the post flow.", zh: "貼文流程的平台選項包括小紅書、Instagram 及 Facebook。" } },
        { q: { en: "Who checks a post before it goes out?", zh: "帖文發出前由誰檢查？" }, a: { en: "Your team. The pre-post check helps, and drafts need human checks; publishing arrangements are agreed separately.", zh: "由您的團隊檢查。發文前檢查可提供協助，草稿須經人工檢查；發布安排另行議定。" } },
      ],
      proof: {
        text: { en: "A food and beverage group runs a shared menu promotion calendar with variants for each branch, and each branch manager reviews every post before it goes out.", zh: "一個餐飲集團以共用的餐單推廣日曆，為每間分店準備不同版本，每間分店的經理在發出前審閱每篇內容。" },
        href: "/cases/food-and-beverage",
        label: { en: "Read the case", zh: "閱讀個案" },
      },
      boundary: {
        en: "Publishing arrangements and supported actions are agreed separately; drafts need human checks.",
        zh: "發布安排與可支援操作另行議定；草稿須經人工檢查。",
      },
      features: [
        { formLine: "L590", text: { en: "Month and week calendar views.", zh: "月及週日曆檢視。" } },
        { formLine: "L591", text: { en: "A status label on each post, such as draft or idea.", zh: "每篇帖文附狀態標籤，例如草稿或靈感。" } },
        { formLine: "L592", text: { en: "Edit a draft, with a pre-post check.", zh: "編輯草稿，並附發文前檢查。" } },
        {
          formLine: "L593",
          text: {
            en: "Xiaohongshu has no publishing API: post it yourself on Xiaohongshu, then mark it as published here. Marking only changes the calendar status.",
            zh: "小紅書沒有發佈 API：請先到小紅書手動發文，再回來標記為已發佈。標記只會更改日曆狀態。",
          },
        },
        { formLine: "L594", text: { en: "Instagram grid preview.", zh: "IG 格狀預覽。" } },
        { formLine: "L595", text: { en: "A step-by-step flow for making a complete post, from platform and template to your idea.", zh: "製作完整貼文的分步流程，由選擇平台及範本到輸入靈感。" } },
      ],
    },
    "ad-copilot": {
      slug: "ad-copilot",
      name: "AI Ad Copilot",
      title: { en: "Ask your ad accounts what changed. Your team decides what to do.", zh: "直接問廣告帳戶有何變化，由您的團隊決定怎樣做。" },
      accent: { en: "Your team decides", zh: "由您的團隊決定" },
      problem: {
        en: "Ad reports take hours to pull together, and a dashboard shows that cost per acquisition rose, not why.",
        zh: "整理廣告報告要花上數小時；儀表板只顯示每次轉換成本上升了，卻說不出原因。",
      },
      lead: {
        en: "Review advertising analysis, account snapshots and Google Ads weekly reports in one workspace. Your team reviews the recommendations; the tool does not automatically create, change or publish ads.",
        zh: "在同一工作空間檢視廣告分析、帳戶快照及 Google Ads 週報。您的團隊審閱建議；工具不會自動建立、更改或發布廣告。",
      },
      pains: {
        heading: { en: "Why ad reviews take so long", zh: "為何檢視廣告總是費時" },
        items: [
          { title: { en: "Reports take hours", zh: "報告耗時" }, text: { en: "Pulling numbers from each account into one view eats the time meant for thinking.", zh: "把各帳戶的數字整合成一個畫面，佔去了原本用來思考的時間。" } },
          { title: { en: "Numbers without reasons", zh: "只有數字，沒有原因" }, text: { en: "A chart shows a change. Finding which period, campaign or search term caused it is manual work.", zh: "圖表顯示了變化，但要找出是哪段期間、哪個廣告系列或搜尋字詞造成，仍要人手逐一查。" } },
          { title: { en: "Changes made in a hurry", zh: "倉促作出改動" }, text: { en: "Adjustments happen under pressure, with no record of the evidence behind them.", zh: "改動往往在壓力下作出，卻沒有記錄背後的證據。" } },
        ],
      },
      steps: {
        heading: { en: "How your team uses it", zh: "您的團隊如何使用" },
        items: [
          { title: { en: "Start from the overview", zh: "由總覽開始" }, text: { en: "See what needs attention across your accounts, such as a rise in cost per acquisition.", zh: "查看各帳戶需要留意的項目，例如每次轉換成本上升。" } },
          { title: { en: "Ask in a conversation", zh: "以對話方式查詢" }, text: { en: "Ask about Google Ads or Meta Ads accounts assigned to your workspace. Answers say which period, campaigns and search terms were checked.", zh: "就工作區已指派的 Google Ads 或 Meta Ads 帳戶提問；回覆會說明查了哪段期間、哪些廣告系列及搜尋字詞。" } },
          { title: { en: "Review the recommendations", zh: "審閱建議" }, text: { en: "Each recommendation waits for a person: view the evidence, then mark it done or skip it.", zh: "每項建議都由人員處理：先看證據，再標記完成或略過。" } },
          { title: { en: "Read the weekly report", zh: "閱讀週報" }, text: { en: "Weekly reports summarise Google Ads accounts in the same workspace.", zh: "週報在同一工作空間總結 Google Ads 帳戶的表現。" } },
        ],
      },
      faqs: [
        { q: { en: "Will it change our ads?", zh: "它會更改我們的廣告嗎？" }, a: { en: "No. It analyses and recommends. Your team reviews the recommendations; the tool does not create, change or publish ads on its own.", zh: "不會。它負責分析及提出建議，由您的團隊審閱；工具不會自行建立、更改或發布廣告。" } },
        { q: { en: "Which ad platforms does it cover?", zh: "涵蓋哪些廣告平台？" }, a: { en: "Conversation-based analysis covers Google Ads and Meta Ads accounts assigned to your workspace. Weekly reports cover Google Ads.", zh: "對話式分析涵蓋工作區已指派的 Google Ads 及 Meta Ads 帳戶；週報涵蓋 Google Ads。" } },
        { q: { en: "How does the confirmation work?", zh: "確認如何運作？" }, a: { en: "The permission mode is shown on screen: confirm each time.", zh: "畫面顯示「權限模式：每次確認」。" } },
      ],
      boundary: {
        en: "Weekly reports cover Google Ads; data access and the scope of each analysis must be agreed.",
        zh: "週報範圍為 Google Ads；資料存取與每項分析範圍須先議定。",
      },
      features: [
        { formLine: "L712", text: { en: "An account overview that lists what needs attention, such as a rise in cost per acquisition.", zh: "帳戶總覽，列出需要留意的項目，例如每次轉換成本上升。" } },
        { formLine: "L710", text: { en: "Ask about an account in a conversation. The permission mode is shown on screen: confirm each time.", zh: "以對話方式查詢帳戶。畫面顯示「權限模式：每次確認」。" } },
        { formLine: "L711", text: { en: "Recommendations wait for a person: view the evidence, mark as done or skip.", zh: "建議須由人員處理：看證據、標記完成或略過。" } },
      ],
    },
  } satisfies Record<string, ProductDraft>,
};

export type ProductDraftSlug = keyof typeof PRODUCT_PAGE_COPY.pages;
