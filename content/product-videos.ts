/**
 * The four delivered 60-second product videos (v3), added to the product pages on 30 Nov 2026 at Willy's
 * request ("add the 60s videos to the product pages"). Source: the AI product pack (NEW-001, 003, 004 and
 * 007 zips, `videos/*-60s-v3.mp4`), copied byte for byte (sha256 below = the pack's of-record values;
 * tests/unit/product-videos.test.ts checks them). Never re-encode, trim or overwrite them.
 *
 * The films are silent, 1920×1080, 30 fps, with Traditional Chinese subtitles burned into the picture,
 * so there is no caption track: the transcript (each scene's start and its on-screen subtitle, from the
 * delivered 60s script, without the script's stage directions) is given beside the player, marked as
 * Traditional Chinese. The end cards carry each product's official one-line intro, as delivered.
 *
 * GEO: written scan copy keeps form L148–L149 in the same paragraph, so the GEO note carries it (the film
 * itself omits it by Willy's t814u decision, which covers the films only).
 */
export const PRODUCT_VIDEOS_DATE = "2026-11-30";

type Text = { en: string; zh: string };
export type ProductVideo = {
  id: string;
  /** The product's locked display name. */
  product: string;
  src: string;
  sha256: string;
  poster: string;
  posterSmall: string;
  width: number;
  height: number;
  durationSeconds: number;
  title: Text;
  note: Text;
  /** Scene start (seconds) and the subtitle shown, in Traditional Chinese as burned into the picture. */
  scenes: { start: number; text: string }[];
};

const L149 = {
  en: "The scan measures readiness; it does not count how often AI tools mention you, and it does not guarantee citations.",
  zh: "掃描量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。",
};

const base = (id: string) => ({
  src: `/media/product-videos/${id}-60s.mp4`,
  poster: `/media/product-videos/${id}-poster.webp`,
  posterSmall: `/media/product-videos/${id}-poster-640.webp`,
  width: 1920,
  height: 1080,
  durationSeconds: 60,
});

export const PRODUCT_VIDEOS = {
  geo: {
    id: "geo",
    product: "GEO / AI SEO",
    ...base("geo"),
    sha256: "56db4d5fa18b5a51bfd858d9577c8f69331b82ca529df1b0706ca1d79aa22d0d",
    title: { en: "GEO / AI SEO in 60 seconds", zh: "60 秒看 GEO / AI SEO" },
    note: {
      en: `Recorded on the public scan pages with sample data; no scan was submitted. ${L149.en}`,
      zh: `以示範資料拍攝公開掃描頁面，未有送出任何掃描。${L149.zh}`,
    },
    scenes: [
      { start: 0, text: "GEO / AI SEO" },
      { start: 2.5, text: "公開首頁。網址欄是空的，沒有送出掃描。右側插圖不是掃描結果。" },
      { start: 16.5, text: "掃描表單。網址是空的，行業和地區都是「未指定」。" },
      { start: 28.5, text: "這是合成示範報告，用來展示報告格式。62/100、評級 C 和走勢都是虛構。" },
      { start: 48, text: "GEO / AI SEO　免費 GEO 體檢顯示您的網站是否準備就緒、能被 AI 搜尋找到並推薦，並列出應優先處理的修正。　AI 負責準備，決定權在您的團隊。" },
    ],
  },
  "content-studio": {
    id: "content-studio",
    product: "AI Content Studio",
    ...base("content-studio"),
    sha256: "41008d17b69d71bf19c38581f9e7a8e4717fdb4d84b1688ab9082f81f440e68a",
    title: { en: "AI Content Studio in 60 seconds", zh: "60 秒看 AI Content Studio" },
    note: { en: "Recorded in the product with sample data; nothing was generated, downloaded or deleted.", zh: "以示範資料在產品內拍攝，未有生成、下載或刪除任何內容。" },
    scenes: [
      { start: 0, text: "AI Content Studio" },
      { start: 2.5, text: "首頁。描述欄是空的。畫面上有「1:1 · 3 版」、「完整設定」和未按下的「AI 快速生成」。快速修圖和更多創作方式只看到入口名稱，本次沒有打開。" },
      { start: 18.5, text: "圖文管理。篩選有全部、草稿、設計稿、已完成、生成中、生成失敗。畫面只有一張已完成的示範卡。本次沒有新增、下載或刪除。" },
      { start: 30, text: "靈感中心。內容機會和建議卡的標題都是示範文字。「用這個做貼文」本次沒有按。黃色橫額不是說已經連結了產品。" },
      { start: 48, text: "AI Content Studio　在自由排版畫布上製作活動圖文、修飾產品圖片及加入動畫，再輸出圖片或 MP4，交由您的團隊審閱。　本片未示範該等步驟。　AI 負責準備，決定權在您的團隊。" },
    ],
  },
  "content-calendar": {
    id: "content-calendar",
    product: "AI Content Calendar",
    ...base("content-calendar"),
    sha256: "1de86213b43e2c3444f9005ae25b21d314ded008323dab9bedff137f3ee4e01d",
    title: { en: "AI Content Calendar in 60 seconds", zh: "60 秒看 AI Content Calendar" },
    note: { en: "Recorded in the product with sample data; nothing was scheduled or published.", zh: "以示範資料在產品內拍攝，未有排程或發佈任何內容。" },
    scenes: [
      { start: 0, text: "AI Content Calendar" },
      { start: 2.5, text: "2026年11月的月曆，格子裡是示範標題和佔位圖。看得到「草稿」「已發佈」「靈感」等狀態。「已發佈」是畫面上已有的狀態，不是這次示範發布。" },
      { start: 20, text: "週檢視，Nov 23 至 Nov 29，同樣是示範內容。11月29日看得到 19:00 和 20:00 兩個時段。本次沒有排程，也沒有發佈。" },
      { start: 34, text: "IG 格狀預覽。帳號是示範品牌 · @demo_brand。格內是幾何佔位圖，不是真實 Instagram 內容。本次沒有點選格內項目。" },
      { start: 48, text: "AI Content Calendar　按日、週或月規劃內容、管理草稿，並在您的團隊批准每篇帖文前完成發佈前檢查。　本片未示範該等步驟。　AI 負責準備，決定權在您的團隊。" },
    ],
  },
  "crm-ops": {
    id: "crm",
    product: "AI CRM",
    ...base("crm"),
    sha256: "e2fa457558b8e298d0ca144b9ba5a0ff095ef41df618ac11314d50d6fe1b5331",
    title: { en: "AI CRM in 60 seconds", zh: "60 秒看 AI CRM" },
    note: { en: "Recorded in the product with sample data; no button was pressed and nothing was sent.", zh: "以示範資料在產品內拍攝，未有按下任何按鈕，亦未有發出任何內容。" },
    scenes: [
      { start: 0, text: "AI CRM" },
      { start: 2.5, text: "Work overview，示範資料。HKD 是介面數字，不是客戶業績。未按 New quotation 和 Open draft。" },
      { start: 12, text: "Lead Inbox，本頁 15 列都是虛構示範。Agent suggestion 只是畫面標籤，本次沒有執行。" },
      { start: 23, text: "AI Review。Request changes、Reject、Approve 本次都沒有按。批准一項建議，並不代表該建議已在外部渠道執行。" },
      { start: 37, text: "Renewal Board。HKD 和 ARR 是介面數字，不是客戶業績。「Review」本次沒有按。" },
      { start: 47.5, text: "Task Queue。未按 New task，也沒有拖卡。" },
      { start: 51.5, text: "AI CRM　將每個銷售線索、續約及任務集中一處，由 AI Review 提出下一步建議，交您的團隊批准。　批准一項建議，並不代表該建議已在外部渠道執行。　Keep every lead, renewal and task in one place, with AI Review suggesting next steps for your team to approve.　AI 負責準備，決定權在您的團隊。" },
    ],
  },
} satisfies Record<string, ProductVideo>;

export type ProductVideoKey = keyof typeof PRODUCT_VIDEOS;
export const hasProductVideo = (key: string): key is ProductVideoKey => key in PRODUCT_VIDEOS;
