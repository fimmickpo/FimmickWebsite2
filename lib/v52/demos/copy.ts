/**
 * Product page copy that is not a captured screen. Since 30 Nov 2026 the site draws no product UI: products
 * with captured screens show them (lib/v52/demos/screens.ts, approved by Willy on 30 Nov 2026); the others
 * show their process steps as text (below). The drawn walkthroughs and /products previews were removed.
 * zh-Hans is the zh-Hant text through lib/hans.ts.
 */
export type DemoText = { en: string; "zh-hant": string };

const T = (en: string, zh: string): DemoText => ({ en, "zh-hant": zh });

/**
 * AI Website (NEW-002), AI Social Listening (NEW-006) and AI Ops (NEW-008, page /products/property-tools)
 * have no captured official product screens (the AI product pack holds NEW-002 and NEW-006: "do not invent
 * UI"; NEW-008's stills are a client's back office, not official UI; NEW-002's online store and NEW-006's
 * product functions are 待確認 in the form). Their drawn walkthroughs (and /products thumbnails) were replaced on 30 Nov 2026 by these process steps, shown as text
 * only (components/v52/demos/ProductDemo.tsx ProductProcess). The steps are the walkthroughs' published
 * captions; no screen, figure, status or button is drawn.
 */
export const NEW_PROCESS_COPY_FOR_APPROVAL = {
  "ai-website": {
    title: T("Website project", "網站項目"),
    note: T("The scope is agreed for each project.", "範圍按每個項目協定。"),
    captions: [
      T("Agree what the site must do for your business.", "確定網站需要為您的業務完成的工作。"),
      T("FIMMICK builds to the agreed scope.", "FIMMICK 按協定範圍建置。"),
      T("We check the site before it goes live.", "上線前，我們會檢查網站。"),
      T("We review it together; it goes live after your sign-off.", "與您的團隊一同審閱，經您確認後才上線。"),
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
  },
} satisfies Record<string, { title: DemoText; note: DemoText; captions: DemoText[] }>;
