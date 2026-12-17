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
  /** True when the still shows a score or other number (even an illustrative one). Case pages publish no figures, so they never pick these. */
  showsFigure?: boolean;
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
          showsFigure: true, // the illustrative readiness score "72"
          formLine: "L236",
          src: "/media/product-screens/geo-scan.png",
          sha256: "cd920547466220632a5c19dbbf96b630cd05083f24e94f2b6e13203eee1747a3",
          width: 1920,
          height: 1072,
          title: T("GEO readiness scan", "GEO 就緒度體檢"),
          caption: T(
            `Enter a website address to start; no sign-up and no credit card. The sample score of 72 illustrates the scale and does not represent a scan result. ${GEO_LIMIT.en}`,
            `輸入網址即可開始，毋須註冊，亦毋須信用卡。示範分數 72 只用作說明評分方式，並非掃描結果。${GEO_LIMIT["zh-hant"]}`,
          ),
          alt: T(
            "The scan page: a website address field with an unpressed scan button, and an illustration of a readiness score beside it.",
            "掃描頁面：網站網址欄位及未按下的掃描按鈕，旁邊為就緒分數示意插圖。",
          ),
        },
        {
          id: "WA-GEO-02",
          showsFigure: true, // the sample report's fictional 62/100 score and trend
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
  "content-studio": [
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
          caption: T("This example uses fictional figures and company names.", "此示範採用虛構的數字及公司名稱。"),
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
          caption: T("See how to review accounts, spend and items needing attention. All figures in this example are sample data.", "示範空間的帳戶、花費及需要留意的項目。所有數字均為示範資料。"),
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

/** Look up one approved screen by its allow-list id, across every product group. */
export const screenById = (id: string): ProductScreen | undefined =>
  Object.values(PRODUCT_SCREENS).flatMap((groups) => groups.flatMap((g) => g.screens)).find((s) => s.id === id);

/** The first approved screen of a product, or undefined when the product has none. */
export const firstScreen = (productKey: string): ProductScreen | undefined => PRODUCT_SCREENS[productKey]?.[0]?.screens[0];

/** Product-page hero overrides. Ad Copilot uses its second still so the hero does not repeat the first one below. */
const HERO_SCREEN_ID: Record<string, string> = { "ad-copilot": "WA-ADS-02" };

/** The approved screen for a product-page hero, falling back to the first approved screen. */
export const heroScreen = (productKey: string): ProductScreen | undefined => {
  const id = HERO_SCREEN_ID[productKey];
  return id ? screenById(id) : firstScreen(productKey);
};
