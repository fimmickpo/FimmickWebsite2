import { toHansDeep } from "@/lib/hans";
import type { Locale } from "@/lib/i18n";
import type { CheckKey, IndustryCode, RegionCode } from "./types";
import type { Bucket, Effort } from "./view-model";

export interface GeoScanCopy {
  form: {
    heading: string;
    urlLabel: string;
    urlPlaceholder: string;
    urlHint: string;
    optionsSummary: string;
    industryLabel: string;
    regionLabel: string;
    submit: string;
    submitting: string;
    scanningStatus: string;
    privacyNote: string;
  };
  result: {
    heading: string;
    scoreLabel: string;
    gradeLabel: string;
    assessed: string;
    excellent: string;
    needsImprovement: string;
    critical: string;
    ungradedTitle: string;
    ungradedBody: string;
    incompleteTitle: string;
    incompleteBody: string;
    topFixesTitle: string;
    topFixesSubtitle: string;
    noFixes: string;
    priority: string;
    points: string;
    effort: string;
    allChecksTitle: string;
    allChecksSubtitle: string;
    passed: string;
    warnings: string;
    failed: string;
    notAssessed: string;
    print: string;
    scanAnother: string;
    consultation: string;
  };
  checks: {
    names: Record<CheckKey, string>;
    messages: Record<string, string>;
    statuses: Record<"pass" | "warn" | "fail" | "unassessed", string>;
    detail: {
      question: string;
      why: string;
      found: string;
      fix: string;
      evidence: string;
      diagnostic: string;
      collectorAccess: string;
      unassessedNote: string;
    };
  };
  buckets: Record<Bucket, string>;
  effort: Record<Effort, string>;
  industries: Record<IndustryCode, string>;
  regions: Record<RegionCode, string>;
  errors: {
    invalidUrl: string;
    invalidInput: string;
    rateLimited: string;
    unreachable: string;
    pageUnavailable: string;
    unavailable: string;
    network: string;
    badResponse: string;
  };
}

type BaseLocale = "en" | "zh-hant";

const BASE: Record<BaseLocale, GeoScanCopy> = {
  en: {
    form: {
      heading: "Scan a public website",
      urlLabel: "Website address",
      urlPlaceholder: "https://example.com",
      urlHint:
        "Enter the homepage of a public website. The scan reads the homepage HTML and public files such as robots.txt, llms.txt and sitemap.xml. It does not execute page JavaScript, log in or scan private pages.",
      optionsSummary: "Industry and region (optional)",
      industryLabel: "Industry",
      regionLabel: "Region",
      submit: "Run the free scan",
      submitting: "Scanning…",
      scanningStatus: "Scanning public signals — this can take up to 30 seconds.",
      privacyNote:
        "Free, no signup. The result appears on this page only and is not saved to an account.",
    },
    result: {
      heading: "Your GEO readiness result",
      scoreLabel: "Score",
      gradeLabel: "Grade",
      assessed: "{assessed} of {total} checks assessed",
      excellent: "Excellent",
      needsImprovement: "Needs improvement",
      critical: "Critical issues",
      ungradedTitle: "We could not grade this page",
      ungradedBody:
        "The site refused access to the scanned page (HTTP 401, 403 or 429). No score or grade is shown; access rules can also block AI crawlers.",
      incompleteTitle: "This scan could not be graded",
      incompleteBody:
        "A required check could not be assessed, so no score or grade is shown. Retry the scan or review the unassessed checks below.",
      topFixesTitle: "Top 3 fixes",
      topFixesSubtitle: "Ranked by points available, then effort.",
      noFixes: "No prioritised fixes — the checked signals passed.",
      priority: "Priority {n}",
      points: "+{points} pts",
      effort: "Effort: {effort}",
      allChecksTitle: "All 20 checks",
      allChecksSubtitle:
        "Select a check to see what it measures, what was found and how to improve it.",
      passed: "{count} passed",
      warnings: "{count} warnings",
      failed: "{count} failed",
      notAssessed: "{count} not assessed",
      print: "Print / Save as PDF",
      scanAnother: "Scan another URL",
      consultation: "Book a 20-minute consultation",
    },
    checks: {
      names: {
        c1_robots: "robots.txt AI Policy",
        c2_llms_txt: "llms.txt Present",
        c3_bot_access: "Bot Accessibility",
        c4_structured_data: "Structured Data",
        c5_extractability: "Content Extractability",
        c6_llms_full_txt: "llms.txt content completeness (optional)",
        c7_mcp_card: "AI Metadata Card",
        c8_sitemap: "Sitemap Quality",
        c9_meta_desc: "Meta Description",
        c10_headings: "Heading Structure",
        c11_faq: "FAQ Schema",
        c12_canonical: "Canonical URL",
        c13_render: "Server-Side Text",
        c14_internal_links: "Internal Linking",
        c15_entity: "Entity Signals",
        c16_freshness: "Content Freshness",
        c17_citation_density: "Citation Density",
        c18_factual_density: "Factual Density",
        c19_topical_authority: "Topical Authority",
        c20_chunkability: "Chunkability",
      },
      messages: {
        robots_not_found: "robots.txt not found",
        robots_ai_blocked: "AI bots are blocked",
        robots_no_ai_rules: "No AI-specific rules found",
        robots_ai_allowed: "AI bots explicitly allowed",
        robots_fetch_error: "Could not fetch robots.txt",
        llms_txt_found: "llms.txt found",
        llms_txt_empty: "llms.txt exists but is empty",
        llms_txt_missing: "llms.txt not found",
        llms_txt_fetch_error: "Could not check llms.txt",
        bots_all_accessible: "All bots can access site",
        bots_all_blocked: "All bots are blocked",
        bots_partially_blocked: "Some bots are blocked",
        structured_data_found: "JSON-LD schema found",
        structured_data_microdata_only: "Only microdata found (no JSON-LD)",
        structured_data_missing: "No structured data found",
        structured_data_fetch_error: "Could not check structured data",
        extractability_good: "Content is extractable",
        extractability_low: "Limited extractable content",
        extractability_poor: "Very little extractable content",
        extractability_fetch_error: "Could not check content",
        check_error: "Check failed",
        llms_full_txt_rich: "llms.txt is detailed",
        llms_full_txt_sparse: "llms.txt is minimal",
        llms_full_txt_missing: "llms.txt not found",
        llms_full_txt_fetch_error: "Could not fetch llms.txt",
        mcp_card_found: "AI metadata endpoint found",
        mcp_card_meta_only: "AI meta tags only (no endpoint)",
        mcp_card_missing: "No AI metadata found",
        mcp_card_fetch_error: "Could not check AI metadata",
        sitemap_good: "Sitemap found with good coverage",
        sitemap_sparse: "Sitemap found but sparse",
        sitemap_missing: "No sitemap found",
        sitemap_fetch_error: "Could not fetch sitemap",
        meta_desc_good: "Meta description is well-formed",
        meta_desc_length: "Meta description length off",
        meta_desc_missing: "No meta description",
        headings_good: "Heading hierarchy is clear",
        headings_shallow: "Shallow heading structure",
        headings_missing: "No H1 found",
        faq_schema_found: "FAQPage schema found",
        faq_content_only: "FAQ content but no schema",
        faq_missing: "No FAQ content found",
        canonical_good: "Canonical URL is set",
        canonical_external: "Canonical points elsewhere",
        canonical_missing: "No canonical tag",
        server_text_good: "Rich server-rendered text",
        server_text_low: "Limited server-rendered text",
        server_text_poor: "Very little server-rendered text",
        internal_links_good: "Strong internal linking",
        internal_links_few: "Few internal links",
        internal_links_poor: "Very few internal links",
        entity_schema_found: "Entity schema found",
        entity_signals_only: "Entity signals (no schema)",
        entity_missing: "No entity signals",
        freshness_recent: "Content freshness confirmed",
        freshness_stale: "Content may be outdated",
        freshness_missing: "No date signals found",
        citation_density_pass: "Strong citation density",
        citation_density_warn: "Moderate citation density",
        citation_density_fail: "Very few citations",
        factual_density_pass: "Good factual density",
        factual_density_warn: "Moderate factual density",
        factual_density_fail: "Low factual density",
        factual_density_unavailable: "Unavailable — provider assessment could not run",
        factual_density_legacy: "Legacy / unverifiable — run a new scan",
        topical_authority_pass: "Strong topical clusters",
        topical_authority_warn: "Partial topic coverage",
        topical_authority_fail: "No topical clusters detected",
        topical_authority_no_sitemap: "No sitemap to analyse",
        topical_authority_unavailable: "Topical authority could not be assessed (AI analysis unavailable)",
        topical_authority_unstructured: "URL structure does not reveal topic clusters, so topical authority was not assessed",
        chunkability_pass: "Well-chunked content",
        chunkability_warn: "Partially chunkable",
        chunkability_fail: "Poorly chunked",
        chunkability_no_headings: "No section headings found",
      },
      statuses: {
        pass: "Pass",
        warn: "Warning",
        fail: "Fail",
        unassessed: "Not assessed",
      },
      detail: {
        question: "What this checks",
        why: "Why it matters",
        found: "What we found",
        fix: "How to improve it",
        evidence: "Technical evidence",
        diagnostic: "Collection status",
        collectorAccess: "Crawler probes",
        unassessedNote:
          "This check could not be assessed and is not counted as a failure.",
      },
    },
    buckets: { core: "Core", extended: "Extended", geo: "GEO" },
    effort: { minutes: "minutes", hours: "hours", days: "days" },
    industries: {
      finance: "Finance & Banking",
      medical: "Healthcare",
      legal: "Legal",
      technology: "Technology",
      retail_ecommerce: "Retail & E-Commerce",
      travel_hospitality: "Travel & Hospitality",
      education: "Education",
      real_estate: "Real Estate",
      manufacturing: "Manufacturing",
      media_entertainment: "Media & Entertainment",
      energy_utilities: "Energy & Utilities",
      general_b2b: "General B2B",
      general_b2c: "General B2C",
    },
    regions: {
      HK: "Hong Kong",
      TW: "Taiwan",
      SG: "Singapore",
      JP: "Japan",
      KR: "South Korea",
      US: "United States",
      UK: "United Kingdom",
      EU: "European Union",
      AU: "Australia",
      CA: "Canada",
      global: "Global",
    },
    errors: {
      invalidUrl:
        "Enter a valid public website address (http or https, without a username or password).",
      invalidInput:
        "Check the website address and optional industry or region, then try again.",
      rateLimited:
        "Too many scans from this connection. Please wait 10 minutes and try again.",
      unreachable:
        "We could not reach that website. Check the address and try again.",
      pageUnavailable:
        "That address did not return a usable public webpage. Try another public page.",
      unavailable:
        "The scan service is temporarily unavailable. Please try again shortly.",
      network: "We could not complete the scan. Check your connection and try again.",
      badResponse:
        "The scan returned an unexpected response. Please try again.",
    },
  },
  "zh-hant": {
    form: {
      heading: "掃描公開網站",
      urlLabel: "網站網址",
      urlPlaceholder: "https://example.com",
      urlHint:
        "請輸入公開網站的首頁網址。本掃描會讀取首頁 HTML，以及 robots.txt、llms.txt 和 sitemap.xml 等公開檔案。它不會執行頁面 JavaScript、登入或掃描私密頁面。",
      optionsSummary: "行業及地區（選填）",
      industryLabel: "行業",
      regionLabel: "地區",
      submit: "免費掃描",
      submitting: "掃描中…",
      scanningStatus: "正在讀取公開訊號——最多可能需要 30 秒。",
      privacyNote:
        "免費、無需註冊。結果只會顯示於本頁，不會儲存至帳戶。",
    },
    result: {
      heading: "您的 GEO 就緒度結果",
      scoreLabel: "分數",
      gradeLabel: "評級",
      assessed: "已評估 {assessed}/{total} 項檢查",
      excellent: "優秀",
      needsImprovement: "需要改善",
      critical: "嚴重問題",
      ungradedTitle: "未能為此頁評分",
      ungradedBody:
        "網站拒絕了掃描頁面的存取（HTTP 401、403 或 429）。因此不顯示分數或評級；存取規則亦可能封鎖 AI 爬蟲。",
      incompleteTitle: "未能為此掃描評分",
      incompleteBody:
        "有必要的檢查未能評估，因此不顯示分數或評級。請重試掃描，或查看下方未評估的檢查。",
      topFixesTitle: "三大優先修正",
      topFixesSubtitle: "按可得分數及所需工夫排序。",
      noFixes: "沒有優先修正 — 已檢查的訊號均通過。",
      priority: "優先次序 {n}",
      points: "+{points} 分",
      effort: "所需工夫：{effort}",
      allChecksTitle: "全部 20 項檢查",
      allChecksSubtitle:
        "選擇一項檢查，查看它量度甚麼、發現了甚麼及如何改善。",
      passed: "{count} 項通過",
      warnings: "{count} 項警告",
      failed: "{count} 項未通過",
      notAssessed: "{count} 項未評估",
      print: "列印／儲存為 PDF",
      scanAnother: "掃描另一個網址",
      consultation: "預約 20 分鐘諮詢",
    },
    checks: {
      names: {
        c1_robots: "robots.txt AI 政策",
        c2_llms_txt: "llms.txt 存在",
        c3_bot_access: "Bot 可訪問性",
        c4_structured_data: "結構化數據",
        c5_extractability: "內容可提取性",
        c6_llms_full_txt: "llms.txt 內容完整度（選配）",
        c7_mcp_card: "AI 元數據卡",
        c8_sitemap: "網站地圖質量",
        c9_meta_desc: "Meta 描述",
        c10_headings: "標題結構",
        c11_faq: "FAQ 結構化數據",
        c12_canonical: "標準網址",
        c13_render: "伺服器端文字",
        c14_internal_links: "內部連結",
        c15_entity: "實體信號",
        c16_freshness: "內容新鮮度",
        c17_citation_density: "引用密度",
        c18_factual_density: "事實密度",
        c19_topical_authority: "主題權威性",
        c20_chunkability: "內容可分塊性",
      },
      messages: {
        robots_not_found: "找不到 robots.txt",
        robots_ai_blocked: "AI Bot 被封鎖",
        robots_no_ai_rules: "未找到 AI 相關規則",
        robots_ai_allowed: "已明確允許 AI Bot",
        robots_fetch_error: "無法獲取 robots.txt",
        llms_txt_found: "已找到 llms.txt",
        llms_txt_empty: "llms.txt 存在但內容為空",
        llms_txt_missing: "找不到 llms.txt",
        llms_txt_fetch_error: "無法檢查 llms.txt",
        bots_all_accessible: "所有 Bot 可正常訪問",
        bots_all_blocked: "所有 Bot 均被封鎖",
        bots_partially_blocked: "部分 Bot 被封鎖",
        structured_data_found: "已找到 JSON-LD Schema",
        structured_data_microdata_only: "只有 Microdata（無 JSON-LD）",
        structured_data_missing: "未找到結構化數據",
        structured_data_fetch_error: "無法檢查結構化數據",
        extractability_good: "內容可提取",
        extractability_low: "可提取內容有限",
        extractability_poor: "幾乎無可提取內容",
        extractability_fetch_error: "無法檢查內容",
        check_error: "檢測失敗",
        llms_full_txt_rich: "llms.txt 內容豐富",
        llms_full_txt_sparse: "llms.txt 內容簡單",
        llms_full_txt_missing: "找不到 llms.txt",
        llms_full_txt_fetch_error: "無法獲取 llms.txt",
        mcp_card_found: "已找到 AI 元數據端點",
        mcp_card_meta_only: "僅有 AI Meta 標籤（無端點）",
        mcp_card_missing: "未找到 AI 元數據",
        mcp_card_fetch_error: "無法檢查 AI 元數據",
        sitemap_good: "網站地圖覆蓋率良好",
        sitemap_sparse: "網站地圖覆蓋率不足",
        sitemap_missing: "未找到網站地圖",
        sitemap_fetch_error: "無法獲取網站地圖",
        meta_desc_good: "Meta 描述格式正確",
        meta_desc_length: "Meta 描述長度不當",
        meta_desc_missing: "缺少 Meta 描述",
        headings_good: "標題層次結構清晰",
        headings_shallow: "標題層次結構簡單",
        headings_missing: "未找到 H1",
        faq_schema_found: "已找到 FAQPage Schema",
        faq_content_only: "有 FAQ 內容但無 Schema",
        faq_missing: "未找到 FAQ 內容",
        canonical_good: "已設置 Canonical URL",
        canonical_external: "Canonical 指向外部",
        canonical_missing: "缺少 Canonical 標籤",
        server_text_good: "伺服器端文字豐富",
        server_text_low: "伺服器端文字有限",
        server_text_poor: "伺服器端文字極少",
        internal_links_good: "內部連結充足",
        internal_links_few: "內部連結較少",
        internal_links_poor: "內部連結極少",
        entity_schema_found: "已找到實體 Schema",
        entity_signals_only: "有實體信號（無 Schema）",
        entity_missing: "未找到實體信號",
        freshness_recent: "內容新鮮度已確認",
        freshness_stale: "內容可能已過時",
        freshness_missing: "未找到日期信號",
        citation_density_pass: "引用密度良好",
        citation_density_warn: "引用密度一般",
        citation_density_fail: "引用極少",
        factual_density_pass: "事實密度良好",
        factual_density_warn: "事實密度一般",
        factual_density_fail: "事實密度偏低",
        factual_density_unavailable: "未能取得資料 — 供應商評估未能執行",
        factual_density_legacy: "歷史／未能核實 — 請重新掃描",
        topical_authority_pass: "主題群組結構良好",
        topical_authority_warn: "主題覆蓋率不足",
        topical_authority_fail: "未檢測到主題群組",
        topical_authority_no_sitemap: "無法分析網站地圖",
        topical_authority_unavailable: "未能評估主題權威（AI 分析暫時無法使用）",
        topical_authority_unstructured: "網址結構未能顯示主題群組，因此未有評估主題權威",
        chunkability_pass: "內容分塊結構良好",
        chunkability_warn: "內容分塊結構一般",
        chunkability_fail: "內容分塊結構欠佳",
        chunkability_no_headings: "未找到段落標題",
      },
      statuses: {
        pass: "通過",
        warn: "警告",
        fail: "未通過",
        unassessed: "未評估",
      },
      detail: {
        question: "這項檢查甚麼",
        why: "為何重要",
        found: "掃描發現",
        fix: "如何改善",
        evidence: "技術憑證",
        diagnostic: "資料收集狀態",
        collectorAccess: "爬蟲探測",
        unassessedNote: "此項檢查未能評估，不會計作未通過。",
      },
    },
    buckets: { core: "核心", extended: "延伸", geo: "GEO" },
    effort: { minutes: "分鐘", hours: "小時", days: "日" },
    industries: {
      finance: "金融及銀行",
      medical: "醫療保健",
      legal: "法律",
      technology: "科技",
      retail_ecommerce: "零售及電商",
      travel_hospitality: "旅遊及酒店",
      education: "教育",
      real_estate: "地產",
      manufacturing: "製造業",
      media_entertainment: "媒體及娛樂",
      energy_utilities: "能源及公用事業",
      general_b2b: "一般 B2B",
      general_b2c: "一般 B2C",
    },
    regions: {
      HK: "香港",
      TW: "台灣",
      SG: "新加坡",
      JP: "日本",
      KR: "南韓",
      US: "美國",
      UK: "英國",
      EU: "歐盟",
      AU: "澳洲",
      CA: "加拿大",
      global: "全球",
    },
    errors: {
      invalidUrl:
        "請輸入有效的公開網址（http 或 https，且不含使用者名稱或密碼）。",
      invalidInput: "請檢查網站網址及選填的行業或地區，然後再試。",
      rateLimited: "此連線的掃描次數過多，請等待 10 分鐘後再試。",
      unreachable: "未能連接該網站。請檢查網址後再試。",
      pageUnavailable: "該網址未能回傳可用的公開網頁。請嘗試其他公開頁面。",
      unavailable: "掃描服務暫時無法使用，請稍後再試。",
      network: "未能完成掃描。請檢查網絡連線後再試。",
      badResponse: "掃描回傳了未預期的回應，請再試一次。",
    },
  },
};

export const GEO_SCAN_COPY: Record<Locale, GeoScanCopy> = {
  en: BASE.en,
  "zh-hant": BASE["zh-hant"],
  "zh-hans": toHansDeep(BASE["zh-hant"]),
};

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );
}
