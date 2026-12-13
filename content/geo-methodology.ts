/**
 * GEO scan methodology (audit R3): what the GEO / AI SEO scan reads, checks and reports, and what
 * it does not measure. DRAFT: every statement is taken from what the site already says about the scan
 * (products/geo, /scan, services/seo-aeo); what the site does not state (the check list, the scoring,
 * evidence coverage) is listed under `toConfirm` for the GEO team, not invented. The page is noindex,
 * outside the sitemap and unlinked until approved (see app/[locale]/geo/methodology/page.tsx).
 */
export const GEO_METHODOLOGY_DRAFT_DATE = "2026-11-25";

export const NEW_GEO_METHOD_COPY_FOR_APPROVAL = {
  draftNote: {
    en: "Draft for review. This page is not linked from the site or indexed by search engines until the GEO team approves the scoring details below.",
    zh: "審閱草稿。在 GEO 團隊確認下列評分細節前，本頁不會在網站內連結，亦不會被搜尋引擎收錄。",
  },
  eyebrow: { en: "GEO / AI SEO", zh: "GEO / AI SEO" },
  title: { en: "How the GEO scan works.", zh: "GEO 體檢如何運作。" },
  accent: { en: "GEO scan", zh: "GEO 體檢" },
  lead: {
    en: "What the scan reads, what it checks, how the result is reported, and what it does not measure.",
    zh: "體檢讀取甚麼、檢查甚麼、如何呈現結果，以及不量度甚麼。",
  },
  reviewed: { en: "Draft dated", zh: "草稿日期" },
  sections: [
    {
      title: { en: "What the scan reads", zh: "體檢讀取的內容" },
      items: [
        { en: "The page at the address you enter.", zh: "您輸入的網址所指的網頁。" },
        { en: "Site-wide files that guide search engines and AI tools, such as robots.txt, llms.txt and your sitemap.", zh: "引導搜尋引擎及 AI 工具的全站檔案，例如 robots.txt、llms.txt 及網站地圖。" },
        { en: "Public information only. It does not check every page of your site, and it needs no access to your systems.", zh: "只讀取公開資料。體檢不會檢查網站的每一頁，亦無需存取您的系統。" },
      ],
    },
    {
      title: { en: "What it checks", zh: "檢查的範圍" },
      items: [
        { en: "Whether your robots.txt file allows AI tools to read your pages.", zh: "您的 robots.txt 檔案是否允許 AI 工具讀取網頁。" },
        { en: "Whether your llms.txt file gives AI tools a short, plain-language summary of your site and its key pages.", zh: "您的 llms.txt 檔案有否以簡短淺白的文字，向 AI 工具介紹網站及主要頁面。" },
        { en: "Structured data that AI tools can read, such as FAQ JSON-LD.", zh: "AI 工具可讀取的結構化資料，例如 FAQ JSON-LD。" },
        { en: "Whether each page’s title, headings and description clearly explain what the page offers.", zh: "每頁的標題、小標題及描述有否清楚說明該頁提供甚麼。" },
        { en: "Checks are grouped as Core, Extended and GEO. Scans can be personalised by industry and region.", zh: "檢查分為 Core、Extended 及 GEO 三組。體檢可按行業及地區調整。" },
      ],
    },
    {
      title: { en: "How the result is reported", zh: "結果如何呈現" },
      items: [
        { en: "A readiness result: one view of how ready the site is for AI search.", zh: "就緒程度結果：一目了然地顯示網站為 AI 搜尋準備得如何。" },
        { en: "The report shows what the scan found for each check and which three fixes to tackle first.", zh: "報告會列出各項檢查的結果，並指出應優先處理的三項修正。" },
        { en: "The report shows how much of the site the scan could verify.", zh: "報告會顯示掃描可核實的範圍。" },
        { en: "No sign-up is needed for the scan. With a GEO account you can save the result and share it with a link; your browser can print it to PDF.", zh: "體檢無需註冊。開設 GEO 帳戶即可保存結果並以連結分享；亦可透過瀏覽器列印為 PDF。" },
      ],
    },
    {
      title: { en: "Scan, fix, re-scan", zh: "體檢、修正、重新體檢" },
      items: [
        { en: "Your web team reviews each suggested fix and decides whether to apply it. Nothing changes on your site until your team applies it.", zh: "由您的網站團隊審閱每項建議修正，並決定是否套用。網站團隊套用前，網站不會有任何改動。" },
        { en: "Re-scan to check each fix.", zh: "重新體檢，確認每項修正。" },
      ],
    },
    {
      title: { en: "What it does not measure", zh: "體檢不量度的項目" },
      items: [
        { en: "It measures readiness; it does not track how often AI tools mention your business, and it does not guarantee citations, rankings or business results.", zh: "體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用、排名或業務成果。" },
        { en: "Search engines and AI systems decide their own answers. A better score improves the conditions for being found; it is not a promise of inclusion.", zh: "搜尋引擎及 AI 系統自行決定其答案。分數提升代表被找到的條件改善，並不代表一定會被納入。" },
      ],
    },
  ],
  toConfirmTitle: { en: "To confirm before publishing", zh: "發佈前須確認" },
  toConfirm: [
    { en: "The full list of checks in each group (Core, Extended, GEO), in plain words.", zh: "每組（Core、Extended、GEO）的完整檢查清單，以淺白文字列出。" },
    { en: "How the readiness result is calculated: the scale, and how much each group counts.", zh: "就緒程度結果的計算方法：分數範圍及各組所佔比重。" },
    { en: "What evidence coverage counts, and what happens when a check cannot be verified.", zh: "證據覆蓋範圍的計算方式，以及無法核實某項檢查時的處理方法。" },
    { en: "Which AI crawlers the robots.txt check names.", zh: "robots.txt 檢查所涵蓋的 AI 爬蟲名單。" },
    { en: "How industry and region change the checks.", zh: "行業及地區如何影響檢查項目。" },
    { en: "The version and date of the current check set, and how changes are announced.", zh: "現行檢查項目的版本及日期，以及如何公佈更新。" },
  ],
  cta: { en: "Start a GEO readiness scan", zh: "開始 GEO 就緒度體檢" },
} as const satisfies Record<string, unknown>;
