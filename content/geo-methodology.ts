/**
 * GEO scan methodology. DRAFT: the statements match the public stateless scan. Scoring details
 * that the site does not publish stay under `toConfirm`. The page is noindex, outside the sitemap
 * and unlinked until approved (see app/[locale]/geo/methodology/page.tsx).
 */
export const GEO_METHODOLOGY_DRAFT_DATE = "2026-12-18";

export const NEW_GEO_METHOD_COPY_FOR_APPROVAL = {
  draftNote: {
    en: "Draft for review. This page is not linked from the site and is not indexed until the remaining scoring details below are approved.",
    zh: "審閱草稿。在下列評分細節獲得確認前，本頁不會在網站內連結，亦不會被搜尋引擎收錄。",
  },
  eyebrow: { en: "GEO / AI SEO", zh: "GEO / AI SEO" },
  title: { en: "How the GEO scan works.", zh: "GEO 掃描如何運作。" },
  accent: { en: "GEO scan", zh: "GEO 掃描" },
  lead: {
    en: "What the scan reads, what it checks, how the result is shown, and what it does not measure.",
    zh: "掃描讀取甚麼、檢查甚麼、結果如何顯示，以及不量度甚麼。",
  },
  reviewed: { en: "Draft dated", zh: "草稿日期" },
  sections: [
    {
      title: { en: "What the scan reads", zh: "掃描讀取的內容" },
      items: [
        { en: "The public homepage at the address you enter.", zh: "您輸入的公開網址所指的首頁。" },
        { en: "Public files such as robots.txt, llms.txt and sitemap.xml, where they exist.", zh: "如存在，亦會讀取 robots.txt、llms.txt 及 sitemap.xml 等公開檔案。" },
        { en: "Public information only. It does not log in, run page JavaScript, or open private pages.", zh: "只讀取公開資料。掃描不會登入、不會執行頁面 JavaScript，亦不會開啟私密頁面。" },
      ],
    },
    {
      title: { en: "What it checks", zh: "檢查的範圍" },
      items: [
        { en: "Up to 20 checks covering technical access, structured content and GEO content signals.", zh: "最多 20 項檢查，涵蓋技術可及性、結構化內容及 GEO 內容訊號。" },
        { en: "The llms.txt check looks for a short, plain-language summary of the site and its key pages.", zh: "llms.txt 檢查會查看檔案有否以簡短淺白的文字介紹網站及主要頁面。" },
        { en: "A check is marked not assessed when its file or optional provider is unavailable. Unassessed checks are not counted as failures.", zh: "檔案或可選供應商不可用時，該項檢查會標為未能評估。未能評估的項目不會計入失敗。" },
      ],
    },
    {
      title: { en: "How the result is shown", zh: "結果如何顯示" },
      items: [
        { en: "The scan is free and requires no signup.", zh: "掃描無需註冊。" },
        { en: "When the required checks can be assessed, the result shows a 0–100 score and an A+ to F grade, with the fixes to consider first.", zh: "必需檢查可以評估時，結果會顯示 0 至 100 分、A+ 至 F 評級，以及應先考慮的修正。" },
        { en: "The result is shown for the current visit. The site does not create an account, save the result, or provide a share link.", zh: "結果只在這次到訪顯示。網站不會建立帳戶、儲存結果，亦不會提供分享連結。" },
        { en: "You can use your browser’s print function before leaving. The site does not store a PDF.", zh: "離開前，您可以使用瀏覽器的列印功能。網站不會儲存 PDF。" },
      ],
    },
    {
      title: { en: "What it does not do", zh: "掃描不會做的事" },
      items: [
        { en: "It does not change the website. Your team reviews any fix and applies it through its own process.", zh: "掃描不會改動網站。團隊審閱任何修正，並按自己的流程決定是否套用。" },
        { en: "It measures readiness. It does not measure mentions, citations, rankings or business results.", zh: "掃描量度的是就緒程度，並非提及、引用、排名或業務結果。" },
        { en: "A 20-minute consultation is optional. A meeting exists only after a time is confirmed by email.", zh: "20 分鐘諮詢並非必須。雙方以電郵確認時間後，才算是已安排會面。" },
      ],
    },
  ],
  toConfirmTitle: { en: "To confirm before publishing", zh: "發佈前須確認" },
  toConfirm: [
    { en: "The weight of each check in the score.", zh: "每項檢查在分數中所佔的比重。" },
    { en: "Which AI crawlers the robots.txt check names.", zh: "robots.txt 檢查所列出的 AI 爬蟲名單。" },
    { en: "The version and date of the current check set, and how changes are announced.", zh: "現行檢查項目的版本及日期，以及如何公佈更新。" },
  ],
  cta: { en: "Run the GEO readiness scan", zh: "執行 GEO 就緒度掃描" },
} as const satisfies Record<string, unknown>;
