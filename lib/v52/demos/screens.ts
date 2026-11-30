/**
 * Captured product screens, approved by Willy on 30 Nov 2026 ("approve the screenshots"). Shown on the
 * GEO, FIMMICK AI Platform (with AI Content Studio), AI CRM, AI Content Calendar and AI Ad Copilot pages in
 * every build; they replaced the drawn walkthroughs.
 *
 * Source: FIMMICK AI product pack, 30 Nov 2026 (FIMMICK-ai-images-and-videos.zip), checked against the
 * website-animation allow-list (website-anims-20261129/ALLOW-LIST.md, MOTION-SPEC.md). Every file in
 * public/media/product-screens is a byte copy of an of-record still; its sha256 is recorded here and
 * checked by tests/unit/product-screens.test.ts. Rules carried over from the allow-list:
 * - The still's pixels never move: no crop, mask, pan, zoom, spotlight or max-height. Only the card
 *   enters (400 ms opacity + 12 px rise); nothing on the screen is shown as clicked, sent or approved.
 * - CRM 03 shows an approval, so its caption quotes the on-screen PROPOSED ACTION and form L859.
 * - Left out on purpose: the five stills on HOLD for re-capture (GEO 02, Calendar 01 and 03, CRM 02,
 *   Ad Copilot 03), Platform 04/05 (trial and "8 Asian markets" claims), every AI Ops still, the delivery GEO
 *   stills (#1F2937 chrome), and NEW-002, 006, 010, 011 and 012 (no screens).
 * - AI Content Calendar and AI Ad Copilot: draft pages /products/content-calendar and /products/ad-copilot.
 */
import type { DemoText } from "./copy";

const T = (en: string, zhHant: string): DemoText => ({ en, "zh-hant": zhHant });

export type ProductScreen = {
  /** Allow-list id (ALLOW-LIST.md) and the form line it shows. */
  id: string;
  formLine: string;
  src: string;
  sha256: string;
  width: number;
  height: number;
  title: DemoText;
  caption: DemoText;
  alt: DemoText;
};

export type ScreenGroup = { product: string; screens: ProductScreen[] };

/** GEO scan copy must carry form L148–L149 in the same paragraph as any scan sentence. */
const GEO_LIMIT = T(
  "The scan measures readiness; it does not count how often AI tools mention you, and it does not guarantee citations.",
  "掃描量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。",
);

/** Form L859 (AI CRM, locked): must accompany any screen that shows an approval. */
const CRM_APPROVAL = T(
  "Approving a suggestion does not mean it has been carried out on an external channel.",
  "批准一項建議，並不代表該建議已在外部渠道執行。",
);

export const PRODUCT_SCREEN_COPY = {
  heading: T("Product screens", "產品畫面"),
  lead: T(
    "Screens captured from the product, with sample data. Nothing on them has been submitted, sent or approved.",
    "以下為產品實際畫面，所用資料均為示範。畫面上的操作均未提交、未發出，亦未批准。",
  ),
} as const;

export const PRODUCT_SCREENS: Record<string, ScreenGroup[]> = {
  geo: [
    {
      product: "GEO / AI SEO",
      screens: [
        {
          id: "WA-GEO-01",
          formLine: "L236",
          src: "/media/product-screens/geo-scan.png",
          sha256: "cd920547466220632a5c19dbbf96b630cd05083f24e94f2b6e13203eee1747a3",
          width: 1920,
          height: 1072,
          title: T("Free public readiness scan", "免費公開就緒掃描"),
          caption: T(
            `Enter a website address to start; no sign-up and no credit card. The 72 on this page is an illustration, not a result. ${GEO_LIMIT.en}`,
            `輸入網址即可開始，毋須註冊，亦毋須信用卡。頁面上的 72 為示意插圖，並非掃描結果。${GEO_LIMIT["zh-hant"]}`,
          ),
          alt: T(
            "The scan page: a website address field with an unpressed scan button, and an illustration of a readiness score beside it.",
            "掃描頁面：網站網址欄位及未按下的掃描按鈕，旁邊為就緒分數示意插圖。",
          ),
        },
        {
          id: "WA-GEO-02",
          formLine: "L241",
          src: "/media/product-screens/geo-sample-report.png",
          sha256: "f6af01e3f7f324ec569655d5fd7001d6cef36274b2dd3e417983bff919cadcd7",
          width: 1905,
          height: 2407,
          title: T("Synthetic sample report", "合成範例報告"),
          caption: T(
            `The report format, filled with fictional data and labelled as a synthetic sample with no client data. It is not a scan of any website. ${GEO_LIMIT.en}`,
            `報告格式示範，內容為虛構資料，頁面標明為合成示範、不含客戶資料，並非任何網站的掃描結果。${GEO_LIMIT["zh-hant"]}`,
          ),
          alt: T(
            "A full-length sample report labelled synthetic, with a fictional score, a fictional history and a section on the limits of the evidence.",
            "完整長度的範例報告，標明為合成示範，包括虛構分數、虛構的歷史及證據限制段落。",
          ),
        },
      ],
    },
  ],
  aip: [
    {
      product: "FIMMICK AI Platform",
      screens: [
        {
          id: "WA-PLT-01",
          formLine: "L1177",
          src: "/media/product-screens/platform-overview.png",
          sha256: "361844031091047593f5fb48d3764578650f66dad8f9dcda4228e5522b43c2ac",
          width: 1920,
          height: 1072,
          title: T("AI agents prepare research, drafts and reports", "AI 代理準備研究、草稿及報告"),
          caption: T("The platform's public page, before sign-in.", "平台公開頁面（未登入）。"),
          alt: T("The FIMMICK AI Platform public landing page, signed out.", "FIMMICK AI Platform 公開首頁（未登入）。"),
        },
        {
          id: "WA-PLT-02",
          formLine: "L1178",
          src: "/media/product-screens/platform-people-lead.png",
          sha256: "39db8756c78cf284fcb358f766e3e2b4bcae54148177d1689582834f101dfc76",
          width: 1920,
          height: 1072,
          title: T("Published, sent or applied only after a person approves", "經人員審批後才發佈、寄出或套用"),
          caption: T("The platform's public page on human review, before sign-in.", "平台公開頁面上的人員把關說明（未登入）。"),
          alt: T(
            "The public page headed \"Your people lead. AI supports\", describing human-in-the-loop review.",
            "標題為「Your people lead. AI supports」的公開頁面，說明由人員把關的運作方式。",
          ),
        },
      ],
    },
    {
      product: "AI Content Studio",
      screens: [
        {
          id: "WA-STU-01",
          formLine: "L468",
          src: "/media/product-screens/studio-home.png",
          sha256: "a19a0c62e3c50caafd0f1e73ea0cd6135ad733a2d6f24c877f06b5a61e23d12b",
          width: 1905,
          height: 1307,
          title: T("Describe a post and start generating", "輸入貼文描述，開始生成"),
          caption: T("The home screen, with an empty description field and a sample brand.", "首頁畫面，描述欄位留空，品牌為示範品牌。"),
          alt: T("The AI Content Studio home screen with an empty post description field.", "AI Content Studio 首頁，貼文描述欄位留空。"),
        },
        {
          id: "WA-STU-02",
          formLine: "L471",
          src: "/media/product-screens/studio-posts.png",
          sha256: "90158b270273c36f2600f85116e3901cbe4ae4e3c7b83bfffb3f999f4ef343bb",
          width: 1920,
          height: 1072,
          title: T("Post management", "圖文管理"),
          caption: T("Posts in list or grid view, with one sample post.", "以列表或格狀檢視貼文，內有一篇示範貼文。"),
          alt: T("The post management screen showing one sample post.", "圖文管理畫面，顯示一篇示範貼文。"),
        },
        {
          id: "WA-STU-03",
          formLine: "L472",
          src: "/media/product-screens/studio-inspiration.png",
          sha256: "0ad8f79690c980ad636eeb943bf70820b85a5112b398280b9fba21b6aa8e07e8",
          width: 1905,
          height: 1661,
          title: T("Inspiration centre", "靈感中心"),
          caption: T("Sample content ideas by topic. The ideas are examples, not client data.", "按主題列出的示範內容構思，並非客戶數據。"),
          alt: T("The inspiration centre with three sample content ideas.", "靈感中心畫面，列出三個示範內容構思。"),
        },
        {
          id: "WA-STU-04",
          formLine: "L473",
          src: "/media/product-screens/studio-library.png",
          sha256: "a9730283939e3c8b7fe28537acec7da8d30575a1c220725a6b2baeff29f3917b",
          width: 1920,
          height: 1072,
          title: T("Asset library", "素材庫"),
          caption: T("The asset library before anything is uploaded.", "尚未上載任何素材時的素材庫。"),
          alt: T("An empty asset library.", "空白的素材庫。"),
        },
      ],
    },
  ],
  "crm-ops": [
    {
      product: "AI CRM",
      screens: [
        {
          id: "WA-CRM-01",
          formLine: "L940",
          src: "/media/product-screens/crm-overview.png",
          sha256: "786011e8aca7b4f6555ff1865e7ea83339aab60703396cefc89ea183e3566eed",
          width: 1920,
          height: 1072,
          title: T("Work overview", "工作總覽"),
          caption: T("Figures and company names are fictional sample data.", "畫面上的數字及公司名稱均為虛構示範資料。"),
          alt: T("The AI CRM work overview with summary figures and a record list.", "AI CRM 工作總覽，包括數字卡及記錄列表。"),
        },
        {
          id: "WA-CRM-03",
          formLine: "L942",
          src: "/media/product-screens/crm-ai-review.png",
          sha256: "fd5efb63d9108f76ecf92688909fe237c29a7abfd5cc636762c1278a1715ed09",
          width: 1905,
          height: 1410,
          title: T("AI Review", "AI Review 建議審閱"),
          caption: T(
            `A proposed action waiting for a person; Request changes, Reject and Approve are not pressed. On screen: "Approving clears the draft and creates a manual handoff in Approvals. A person must send it and record a reference; ClientOps does not send or confirm delivery." ${CRM_APPROVAL.en}`,
            `一項等待人員審閱的建議行動；「Request changes」「Reject」「Approve」均未按下。畫面原文：「Approving clears the draft and creates a manual handoff in Approvals. A person must send it and record a reference; ClientOps does not send or confirm delivery.」${CRM_APPROVAL["zh-hant"]}`,
          ),
          alt: T(
            "The AI Review queue with one proposed action open, its explanation, and unpressed Request changes, Reject and Approve buttons.",
            "AI Review 佇列，已開啟一項建議行動及其說明，「Request changes」「Reject」「Approve」按鈕均未按下。",
          ),
        },
        {
          id: "WA-CRM-04",
          formLine: "L943",
          src: "/media/product-screens/crm-renewals.png",
          sha256: "997cb4b3451d4e7ccb09b5764d7f10dbeeaf5871802445585a8348a8417dbcb9",
          width: 1905,
          height: 1748,
          title: T("Renewal board", "續約看板"),
          caption: T("Renewals by stage. Amounts and health figures are sample interface values.", "按階段列出的續約項目。金額及健康度均為介面示範數值。"),
          alt: T("A renewal board with columns by stage and a renewal list below.", "按階段分欄的續約看板，下方為續約列表。"),
        },
        {
          id: "WA-CRM-05",
          formLine: "L944",
          src: "/media/product-screens/crm-tasks.png",
          sha256: "311c2394d933c242ddfa23fd735c79c12e886cbc9d1cd0d7ff8e4c71c5fe6367",
          width: 1920,
          height: 1072,
          title: T("Task queue", "任務看板"),
          caption: T("Tasks in Open, In progress and Done columns. Owners are fictional.", "任務分為待處理、進行中及已完成三欄，負責人為虛構示範名稱。"),
          alt: T("A task board with three columns.", "分為三欄的任務看板。"),
        },
      ],
    },
  ],
  "content-calendar": [
    {
      product: "AI Content Calendar",
      screens: [
        {
          id: "WA-CAL-05",
          formLine: "L594",
          src: "/media/product-screens/calendar-grid-preview.png",
          sha256: "f5f6ffa9501447661304c385dc5660d92aceb32d1734bea0950d3af0f1a8f166",
          width: 1621,
          height: 1023,
          title: T("Instagram grid preview", "IG 格狀預覽"),
          caption: T("A sample brand's grid. The tiles are placeholder shapes, not real posts.", "示範品牌的格狀預覽。格內為幾何佔位圖，並非實際帖文。"),
          alt: T("An Instagram grid preview of twelve placeholder tiles for a sample brand.", "示範品牌的 IG 格狀預覽，共十二格幾何佔位圖。"),
        },
        {
          id: "WA-CAL-06",
          formLine: "L595",
          src: "/media/product-screens/calendar-full-post.png",
          sha256: "cb28ef9471fc0c4cd9f779e537d8abe089fefe73c0f1f032cd4f74766d392ea1",
          width: 1621,
          height: 1023,
          title: T("Make a complete post", "做一篇完整貼文"),
          caption: T(
            "The first step: choose a platform and a template, and enter your idea. Nothing has been entered or analysed yet.",
            "第一步：選擇平台及範本，再輸入您的靈感。畫面上尚未輸入內容，亦未進行分析。",
          ),
          alt: T(
            "The first step of making a post: platform options, four templates, an empty idea field and an unpressed Analyse button.",
            "製作貼文的第一步：平台選項、四個範本、空白的靈感欄位及未按下的「分析」按鈕。",
          ),
        },
      ],
    },
  ],
  "ad-copilot": [
    {
      product: "AI Ad Copilot",
      screens: [
        {
          id: "WA-ADS-01",
          formLine: "L712",
          src: "/media/product-screens/ads-overview.png",
          sha256: "b5c4ee9f1130555174e071439355bd5243dbcc3c032a28d056c7efe1c221f8ac",
          width: 1920,
          height: 1072,
          title: T("Account overview", "帳戶總覽"),
          caption: T("Accounts, spend and items that need attention in a sample workspace. All figures are sample data.", "示範空間的帳戶、花費及需要留意的項目。所有數字均為示範資料。"),
          alt: T("The overview of a sample workspace: summary cards, one item that needs attention and two sample accounts.", "示範空間總覽：摘要卡、一項需要留意的項目及兩個示範帳戶。"),
        },
        {
          id: "WA-ADS-02",
          formLine: "L710",
          src: "/media/product-screens/ads-analysis.png",
          sha256: "f4f367463bae2c7c3ce727647c17a2d947c09c2c9e50a91743e94a3ed4430c62",
          width: 1920,
          height: 1072,
          title: T("Conversational analysis", "對話式分析"),
          caption: T(
            "A sample weekly comparison in a conversation. The input bar shows the permission mode: confirm each time. Nothing new has been sent.",
            "對話中的示範週報比較。輸入列顯示「權限模式：每次確認」。畫面上未有送出新訊息。",
          ),
          alt: T("A conversation showing a sample weekly report table, with an empty message field.", "對話畫面，顯示示範週報表格，訊息欄位留空。"),
        },
      ],
    },
  ],
};

export const hasProductScreens = (slug: string) => slug in PRODUCT_SCREENS;
