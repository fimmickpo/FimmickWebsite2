import { t, type L, type Locale } from "@/lib/i18n";

/** Shared interface strings. Keep keys stable; both locales are required. */
export const ui = {
  skip: { en: "Skip to main content", zh: "跳至主要內容" },
  menu: { en: "Menu", zh: "選單" },
  closeMenu: { en: "Close menu", zh: "關閉選單" },
  requestDemo: { en: "Book a 20-minute consultation", zh: "預約 20 分鐘諮詢" },
  exploreSolutions: { en: "Explore solutions", zh: "查看業務解決方案" },
  discussConfiguration: { en: "Scope this product", zh: "界定這個產品的範圍" },
  discussScope: { en: "Discuss a starting scope", zh: "討論起步範圍" },
  login: { en: "FIMMICK AI Platform login", zh: "FIMMICK AI Platform 登入" },
  language: { en: "Language", zh: "語言" },
  overview: { en: "Overview", zh: "概覽" },
  /** Object-specific link labels for the hub rows (award pass 2, 5.4); zh drafted, for native review. */
  howItWorks: { en: "How it works", zh: "了解運作方式" },
  readArchitecture: { en: "Follow a workflow", zh: "看一項工作如何完成" },
  meetAgents: { en: "Meet the agents", zh: "認識智能體" },
  seeTemplates: { en: "See the templates", zh: "查看流程範本" },
  seeDeliverables: { en: "See the deliverables", zh: "查看交付內容" },
  seeSector: { en: "Explore the sector", zh: "探索行業" },
  seeWorkstream: { en: "See the work involved", zh: "查看相關工作" },
  seeConnections: { en: "See how everything connects", zh: "查看連接方式" },
  seeControls: { en: "See the controls", zh: "查看把關措施" },
  seeWorkflows: { en: "See the workflows", zh: "查看流程" },
  /** Followed by the capability name: "Explore Market intelligence". */
  explore: { en: "Explore", zh: "探索" },
  viewAll: { en: "View all", zh: "查看全部" },
  home: { en: "Home", zh: "首頁" },
  breadcrumb: { en: "Breadcrumb", zh: "導覽路徑" },
  primaryNav: { en: "Primary", zh: "主要導覽" },
  footerNav: { en: "Footer", zh: "頁尾導覽" },
  relatedProducts: { en: "Related products", zh: "相關產品" },
  relatedServices: { en: "Related services", zh: "相關服務" },
  relatedIndustries: { en: "Relevant industries", zh: "相關行業" },
  relatedCases: { en: "Related case studies", zh: "相關案例" },
  relatedResources: { en: "Related resources", zh: "相關資源" },
  relatedEcosystem: { en: "Ecosystem connection", zh: "生態系統連繫" },
  startingScope: { en: "Starting scope", zh: "起步範圍" },
  inputs: { en: "What you provide", zh: "您需要提供" },
  outputs: { en: "What you receive", zh: "您會得到" },
  humanDecision: { en: "Where people decide", zh: "由人決定的環節" },
  faqs: { en: "Questions", zh: "常見問題" },
  availability: { en: "Availability", zh: "供應狀況" },
  exampleMode: { en: "Example mode", zh: "示例模式" },
  availabilityDiscuss: { en: "Set up for your workflow. We confirm fit and timing when we scope it together.", zh: "按您的流程設定。我們會在一同界定範圍時，確認是否合適及時間安排。" },
  availabilityAvailable: { en: "Available", zh: "現已提供" },
  availabilityConfigured: { en: "Available as a workflow set up for your team", zh: "可按您團隊的需要設定流程" },
  modeSample: { en: "Example using sample data", zh: "互動示例使用虛構資料" },
  modeRecorded: { en: "Recorded demonstration", zh: "錄製示範" },
  modeLive: { en: "Live product", zh: "實際產品" },
  reset: { en: "Reset example", zh: "重設示例" },
  footerTagline: { en: "AI Solutions for the AI Age", zh: "為 AI 時代而設的 AI 方案" },
  rights: { en: "All rights reserved.", zh: "版權所有。" },
  privacy: { en: "Privacy", zh: "私隱政策" },
  terms: { en: "Terms", zh: "條款" },
  cookies: { en: "Cookies", zh: "Cookie 政策" },
  notFoundTitle: { en: "We couldn’t find that page", zh: "找不到此頁面" },
  notFoundBody: { en: "The page may have moved. Try one of these starting points.", zh: "頁面可能已移動，請從以下位置繼續瀏覽。" },
  archiveNotice: { en: "Archive article", zh: "文章存檔" },
  published: { en: "Published", zh: "發布日期" },
  updated: { en: "Updated", zh: "更新日期" },
  readTime: { en: "Reading time", zh: "閱讀時間" },
  originalLanguage: { en: "Original language", zh: "原文語言" },
  search: { en: "Search", zh: "搜尋" },
  clearFilters: { en: "Clear filters", zh: "清除篩選" },
  all: { en: "All", zh: "全部" },
  results: { en: "results", zh: "項結果" },
  noResults: { en: "No resources match your search or filters.", zh: "找不到符合搜尋字詞或篩選條件的資源。" },
  previous: { en: "Previous", zh: "上一頁" },
  next: { en: "Next", zh: "下一頁" },
  page: { en: "Page", zh: "頁" },
  download: { en: "Download", zh: "下載" },
  watch: { en: "Watch", zh: "觀看" },
  transcript: { en: "Transcript", zh: "文字稿" },
  backTo: { en: "Back to", zh: "返回" },
  sampleLabel: { en: "Sample", zh: "示例" },
  step: { en: "Step", zh: "步驟" },
} satisfies Record<string, L>;

export type UiKey = keyof typeof ui;

/** Simplified footer tagline. Hard-coded; not produced by OpenCC. */
export const footerTaglineHans = "为 AI 时代而设的 AI 方案";

export function footerTaglineText(locale: Locale): string {
  if (locale === "zh-hans") return footerTaglineHans;
  return t(ui.footerTagline, locale);
}
