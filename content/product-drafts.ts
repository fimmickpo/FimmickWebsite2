/**
 * Draft product pages for AI Content Calendar (NEW-004) and AI Ad Copilot (NEW-005), asked for by Willy
 * on 30 Nov 2026. DRAFT: noindex, outside the sitemap and linked from nowhere (lib/draft-paths.mjs) until
 * the copy is approved. Sources, nothing invented:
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
export type ProductDraft = {
  slug: string;
  name: string;
  title: Text;
  lead: Text;
  boundary: Text;
  features: Feature[];
};

export const NEW_PRODUCT_DRAFT_COPY_FOR_APPROVAL = {
  draftNote: {
    en: "Draft for review. This page is not linked from the site or indexed by search engines until the copy is approved.",
    zh: "審閱草稿。在文案獲批准前，本頁不會在網站內連結，亦不會被搜尋引擎收錄。",
  },
  products: { en: "Products", zh: "產品" },
  features: { en: "Features", zh: "功能" },
  cta: { en: "Book a 20-minute call", zh: "預約 20 分鐘諮詢" },
  back: { en: "All products", zh: "所有產品" },
  pages: {
    "content-calendar": {
      slug: "content-calendar",
      name: "AI Content Calendar",
      title: { en: "Plan and review your content in one calendar.", zh: "在同一日曆規劃及檢視您的內容。" },
      lead: {
        en: "A content workspace for planning and reviewing your posts: calendar views, draft editing with a pre-post check, an Instagram grid preview and a guided flow for making a complete post.",
        zh: "用於規劃及檢視帖文的內容工作空間：日曆檢視、附發文前檢查的草稿編輯、IG 格狀預覽，以及製作完整貼文的引導流程。",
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
      title: { en: "Review your ad accounts with a copilot. Your team decides.", zh: "與 AI 一同檢視廣告帳戶，由您的團隊決定。" },
      lead: {
        en: "Review advertising analysis, account snapshots and Google Ads weekly reports in one workspace. Your team reviews the recommendations; the tool does not automatically create, change or publish ads.",
        zh: "在同一工作空間檢視廣告分析、帳戶快照及 Google Ads 週報。您的團隊審閱建議；工具不會自動建立、更改或發布廣告。",
      },
      boundary: {
        en: "Weekly reports cover Google Ads; data access and the scope of each analysis must be agreed.",
        zh: "週報範圍為 Google Ads；資料存取與每項分析範圍須先議定。",
      },
      features: [
        { formLine: "L712", text: { en: "An account overview with alerts, such as a rise in cost per acquisition.", zh: "帳戶總覽及警示，例如每次轉換成本上升。" } },
        { formLine: "L710", text: { en: "Ask about an account in a conversation. The permission mode is shown on screen: confirm each time.", zh: "以對話方式查詢帳戶。畫面顯示「權限模式：每次確認」。" } },
        { formLine: "L711", text: { en: "Recommendations wait for a person: view the evidence, mark as done or skip.", zh: "建議須由人員處理：看證據、標記完成或略過。" } },
      ],
    },
  } satisfies Record<string, ProductDraft>,
};

export type ProductDraftSlug = keyof typeof NEW_PRODUCT_DRAFT_COPY_FOR_APPROVAL.pages;
