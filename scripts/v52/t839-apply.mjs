/**
 * t839s3994 public-field application.
 * Customer-facing values are the 18 selected Public fields only.
 * Provenance: Daphne reports Fiona selection QC PASS at 19:33 HKT. Not an independent owner-card check.
 * Does not convert Traditional to Simplified. Does not edit Tess source files.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

const FIELDS = {
  badge: { en: "Available", "zh-hant": "已推出", "zh-hans": "已推出" },
  "2A": {
    en: "Review advertising analysis, account snapshots and Google Ads weekly reports in one workspace. Your team reviews recommendations and drafts; the tool does not automatically create, change or publish ads.",
    "zh-hant": "在同一工作空間檢視廣告分析、帳戶快照及 Google Ads 週報。您的團隊審閱建議與草稿；工具不會自動建立、更改或發布廣告。",
    "zh-hans": "在同一工作区查看广告分析、账户快照和 Google Ads 周报。建议与草稿由您的团队审核；工具不会自动创建、修改或发布广告。",
  },
  "2B": {
    en: "Explore analysis conversations, planning templates and account overview alerts. Weekly reports cover Google Ads; data access and the scope of each analysis must be agreed.",
    "zh-hant": "檢視分析對話、規劃範本及帳戶總覽提示。週報範圍為 Google Ads；資料存取與每項分析範圍須先議定。",
    "zh-hans": "通过分析对话、规划模板和账户概览提示梳理工作。周报面向 Google Ads；数据访问安排及每次分析的范围需事先商定。",
  },
  "2C": {
    en: "A content workspace with day, week and month views, draft boards and media filters for planning and reviewing your content.",
    "zh-hant": "內容工作空間提供日、週、月視圖、草稿看板及素材篩選，方便規劃與檢視內容。",
    "zh-hans": "用日、周、月视图、草稿看板及素材筛选，梳理内容计划与待审稿件。",
  },
  "2D": {
    en: "Move between calendar, board and Instagram grid views, review existing drafts and open planning briefs. Publishing arrangements and supported actions are agreed separately; drafts need human checks.",
    "zh-hant": "切換日曆、看板及 Instagram 網格視圖，檢視既有草稿及開啟規劃簡報。發布安排與可支援操作另行議定；草稿須經人工檢查。",
    "zh-hans": "在日历、看板与 Instagram 网格视图之间切换，查看已有草稿及规划需求表。发布安排和可执行操作需另行确认，草稿仍须人工检查。",
  },
  "2E": {
    "zh-hans": "面向付费广告工作流程的助手。建议与草稿由您的团队审核；工具不会自动创建、修改或发布广告。",
  },
  "3A": {
    en: "A visual-content workspace with a free-layout canvas, layers and timeline controls for campaign and product-content preparation.",
    "zh-hant": "視覺內容工作空間提供自由排版畫布、圖層及時間軸控制，配合活動與產品內容的準備工作。",
    "zh-hans": "面向活动与产品内容的视觉工作区，设有自由排版画布、图层和时间轴控件。",
  },
  "3B": {
    en: "AI Content Studio is available. Explore campaign and visual-content editing interfaces, including a free-layout canvas, layer and timeline controls, animation options and image or MP4 output controls. Discuss the editing and output actions your project needs with our team.",
    "zh-hant": "AI Content Studio 已推出。可檢視活動及視覺內容編輯介面，包括自由排版畫布、圖層與時間軸控制、動畫選項，以及圖片或 MP4 輸出控制。請與我們商討項目所需的編輯及輸出操作。",
    "zh-hans": "AI Content Studio 已推出。工作区设有活动与视觉内容编辑界面，涵盖自由排版画布、图层、时间轴、动画选项，以及图片和 MP4 输出控件。请联系团队确认项目所需的编辑与输出操作。",
  },
  "3C": {
    en: "Email business@fimmick.com to discuss AI Content Studio and your project requirements.",
    "zh-hant": "請電郵 business@fimmick.com，商討 AI Content Studio 及您的項目需要。",
    "zh-hans": "如需了解 AI Content Studio 或讨论项目需求，请发邮件至 business@fimmick.com。",
  },
  "3D": { en: "Enquire by email", "zh-hant": "電郵查詢", "zh-hans": "邮件咨询" },
  "4A": {
    en: "A workspace interface for lead pipelines, customer lifecycle, tasks, review queues and reports.",
    "zh-hant": "工作空間介面涵蓋商機流程、客戶生命週期、任務、待審工作及報表。",
    "zh-hans": "通过工作区界面查看商机阶段、客户生命周期、任务、待审事项和报表。",
  },
  "4B": {
    en: "View lead stages and customer relationships alongside task boards, AI Review, approval queues and reporting views. Discuss the connections and actions required for your workflow; messages, quotes and other sensitive actions need human confirmation.",
    "zh-hant": "在商機階段及客戶關係視圖以外，亦可檢視任務看板、AI Review、審批佇列及報表介面。請先商討工作流程所需的接駁與操作；訊息、報價及其他敏感行動須由人員確認。",
    "zh-hans": "工作区展示商机阶段与客户关系，并设有任务看板、AI Review、审批队列及报表视图。具体接入与操作需按工作流程商定；消息、报价及其他敏感操作须经人工确认。",
  },
  "5A": {
    en: "An operations workspace interface for viewing work status, queues and human-review checkpoints.",
    "zh-hant": "營運工作空間介面，供檢視工作狀態、佇列及人工審閱關卡。",
    "zh-hans": "用于查看工作状态、队列及人工审核环节的运营工作区界面。",
  },
  "5B": {
    en: "Within our AI Ops offering, discuss the work your property team needs to monitor and the decisions people must review. The operations workspace includes work-status and queue views with human-review checkpoints; the scope and delivery of property-related tools are agreed separately.",
    "zh-hant": "在 AI Ops 的營運工作範圍內，商討地產團隊需要監察的工作及須由人員審閱的決定。營運工作空間設有工作狀態、佇列視圖及人工審閱關卡；地產相關工具的範圍與交付另行議定。",
    "zh-hans": "在 AI Ops 的运营服务范围内，梳理地产团队需要跟进的工作，以及必须由人员审核的决策。运营工作区设有工作状态、队列视图和人工审核环节；地产相关工具的范围与交付需另行商定。",
  },
  "6A": {
    en: "“Save PDF” opens your browser’s print preview for the visible scan results, where you can choose “Save as PDF”.",
    "zh-hant": "「Save PDF」會開啟瀏覽器的列印預覽，供您就目前可見的掃描結果選擇「另存為 PDF」。",
    "zh-hans": "点击“Save PDF”会打开浏览器打印预览，您可针对当前可见的扫描结果选择“另存为 PDF”。",
  },
  "7A": {
    en: "Email business@fimmick.com with your enquiry; we will discuss a suitable time separately. An email enquiry does not confirm a meeting.",
    "zh-hant": "請電郵 business@fimmick.com 提出查詢，合適時間將另行商議。電郵查詢不代表會面已獲確認。",
    "zh-hans": "请将咨询内容发送至 business@fimmick.com，具体沟通时间另行商定。发送邮件不代表已确认会面。",
  },
  "8A": {
    en: "FIMMICK operates the social listening platform; your team views dashboard insights and decides what to do next. Public-source scope is assessed per project, subject to permissions, platform rules and confirmed connections.",
    "zh-hant": "FIMMICK 代為營運社交聆聽平台；您的團隊查看 dashboard 洞察，再決定下一步。公開來源範圍按項目評估，並以許可、平台規則及已確認接駁為前提。",
    "zh-hans": "FIMMICK 负责运营社交聆听平台，您的团队查看看板洞察并决定下一步。公开来源的范围需逐个项目评估，并取决于相关许可、平台规则和已确认的接入情况。",
  },
  "8B": {
    "zh-hans": "由 FIMMICK 运营的社交聆听平台。公开来源的范围需逐个项目评估，并取决于相关许可、平台规则和已确认的接入情况。",
  },
};

const LOCKED_HOME = {
  en: [
    "A social listening platform we run for you. Public-source scope is assessed per project, subject to permissions, platform rules and confirmed connections.",
    "A copilot for paid-advertising workflows. Your team reviews recommendations and drafts; the tool does not automatically create, change or publish ads.",
  ],
  "zh-hant": [
    "由我們替您運作的社交聆聽平台。公開來源範圍按項目評估，並以許可、平台規則及已確認接駁為前提。",
    "協助付費廣告工作流程的 copilot。您的團隊審閱建議與草稿；工具不會自動建立、更改或發布廣告。",
  ],
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function flexIf(html, text, replacement, label) {
  const re = new RegExp(text.split(/\s+/).map(escapeRegExp).join("\\s+"));
  if (!re.test(html)) return html;
  return flexGlobal(html, text, replacement, label);
}

function flexGlobal(html, text, replacement, label, min = 1) {
  const re = new RegExp(text.split(/\s+/).map(escapeRegExp).join("\\s+"), "g");
  const found = html.match(re)?.length ?? 0;
  if (found < min) throw new Error(`${label}: expected at least ${min}, found ${found}`);
  return html.replace(re, replacement);
}

function removeSection(html, heading) {
  const re = new RegExp(`<section class="prod-sec"><h2>${escapeRegExp(heading)}</h2>[\\s\\S]*?</section>`);
  if (!re.test(html)) throw new Error(`missing section ${heading}`);
  return html.replace(re, "");
}

function inArticle(html, id, from, to) {
  const re = new RegExp(`(<article\\b[^>]*\\bid="${id}"[\\s\\S]*?</article>)`);
  if (!re.test(html)) throw new Error(`missing article ${id}`);
  return html.replace(re, (block) => {
    if (!block.includes(from)) throw new Error(`missing ${from.slice(0, 40)} in ${id}`);
    return block.split(from).join(to);
  });
}

function applyEnglishBadges(html) {
  let out = html;
  const pairs = [
    ["FIMMICK CreativeAIMax OS</span><span class=\"tag tag-soon\">Coming soon</span>", "FIMMICK CreativeAIMax OS</span><span class=\"tag tag-live\">Available</span>"],
    ["FIMMICK CreativeAIMax OS <span class=\"tag tag-soon\">Coming soon</span>", "FIMMICK CreativeAIMax OS <span class=\"tag tag-live\">Available</span>"],
    [">CS</span><span class=\"tagwrap\"><span class=\"tag tag-soon\">Coming soon</span>", ">CS</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Available</span>"],
    ["AI Ad Copilot</span><span class=\"tag tag-concept\">Concept</span>", "AI Ad Copilot</span><span class=\"tag tag-live\">Available</span>"],
    ["AI Ad Copilot <span class=\"tag tag-concept\">Concept</span>", "AI Ad Copilot <span class=\"tag tag-live\">Available</span>"],
    ["AI Content Calendar</span><span class=\"tag tag-concept\">Concept</span>", "AI Content Calendar</span><span class=\"tag tag-live\">Available</span>"],
    ["AI Content Calendar <span class=\"tag tag-concept\">Concept</span>", "AI Content Calendar <span class=\"tag tag-live\">Available</span>"],
    ["AI CRM</span><span class=\"tag tag-partial\">Live (partial)</span>", "AI CRM</span><span class=\"tag tag-live\">Available</span>"],
    ["AI CRM <span class=\"tag tag-partial\">Live (partial)</span>", "AI CRM <span class=\"tag tag-live\">Available</span>"],
    [">CRM</span><span class=\"tagwrap\"><span class=\"tag tag-partial\">Live (partial)</span>", ">CRM</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Available</span>"],
    [">SL</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Live (SaaS)</span>", ">SL</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Available</span>"],
    ["FIMMICK InsightAIMax OS</span><span class=\"tag tag-live\">Live (SaaS)</span>", "FIMMICK InsightAIMax OS</span><span class=\"tag tag-live\">Available</span>"],
    ["FIMMICK InsightAIMax OS <span class=\"tag tag-live\">Live (SaaS)</span>", "FIMMICK InsightAIMax OS <span class=\"tag tag-live\">Available</span>"],
    [">OPS</span><span class=\"tagwrap\"><span class=\"tag tag-live tag-long\">Live (existing clients)</span>", ">OPS</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Available</span>"],
    [">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Live</span>", ">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Available</span>"],
    ["class=\"dd-icon\">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Live</span>", "class=\"dd-icon\">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Available</span>"],
  ];
  for (const [from, to] of pairs) {
    if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

function applyHantBadges(html) {
  let out = html;
  const pairs = [
    ["FIMMICK CreativeAIMax OS</span><span class=\"tag tag-soon\">即將推出</span>", "FIMMICK CreativeAIMax OS</span><span class=\"tag tag-live\">已推出</span>"],
    ["FIMMICK CreativeAIMax OS <span class=\"tag tag-soon\">即將推出</span>", "FIMMICK CreativeAIMax OS <span class=\"tag tag-live\">已推出</span>"],
    [">CS</span><span class=\"tagwrap\"><span class=\"tag tag-soon\">即將推出</span>", ">CS</span><span class=\"tagwrap\"><span class=\"tag tag-live\">已推出</span>"],
    ["AI Ad Copilot</span><span class=\"tag tag-concept\">Concept</span>", "AI Ad Copilot</span><span class=\"tag tag-live\">已推出</span>"],
    ["AI Ad Copilot <span class=\"tag tag-concept\">Concept</span>", "AI Ad Copilot <span class=\"tag tag-live\">已推出</span>"],
    ["AI Content Calendar</span><span class=\"tag tag-concept\">Concept</span>", "AI Content Calendar</span><span class=\"tag tag-live\">已推出</span>"],
    ["AI Content Calendar <span class=\"tag tag-concept\">Concept</span>", "AI Content Calendar <span class=\"tag tag-live\">已推出</span>"],
    ["AI CRM</span><span class=\"tag tag-partial\">Live（部分功能）</span>", "AI CRM</span><span class=\"tag tag-live\">已推出</span>"],
    ["AI CRM <span class=\"tag tag-partial\">Live（部分功能）</span>", "AI CRM <span class=\"tag tag-live\">已推出</span>"],
    [">CRM</span><span class=\"tagwrap\"><span class=\"tag tag-partial\">Live（部分功能）</span>", ">CRM</span><span class=\"tagwrap\"><span class=\"tag tag-live\">已推出</span>"],
    [">SL</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Live（SaaS）</span>", ">SL</span><span class=\"tagwrap\"><span class=\"tag tag-live\">已推出</span>"],
    ["FIMMICK InsightAIMax OS</span><span class=\"tag tag-live\">Live（SaaS）</span>", "FIMMICK InsightAIMax OS</span><span class=\"tag tag-live\">已推出</span>"],
    ["FIMMICK InsightAIMax OS <span class=\"tag tag-live\">Live（SaaS）</span>", "FIMMICK InsightAIMax OS <span class=\"tag tag-live\">已推出</span>"],
    [">OPS</span><span class=\"tagwrap\"><span class=\"tag tag-live tag-long\">Live（現有客戶使用中）</span>", ">OPS</span><span class=\"tagwrap\"><span class=\"tag tag-live\">已推出</span>"],
    [">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Live</span>", ">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">已推出</span>"],
    ["class=\"dd-icon\">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">Live</span>", "class=\"dd-icon\">GEO</span><span class=\"tagwrap\"><span class=\"tag tag-live\">已推出</span>"],
  ];
  for (const [from, to] of pairs) {
    if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

function scenarioStatus(html, locale) {
  if (locale === "zh-hant") {
    return html
      .replaceAll("FIMMICK CreativeAIMax OS 仍為 Coming soon", "FIMMICK CreativeAIMax OS 已推出")
      .replaceAll("AI Content Calendar 仍屬 Concept", "AI Content Calendar 已推出");
  }
  return html
    .replaceAll("FIMMICK CreativeAIMax OS remains Coming soon", "FIMMICK CreativeAIMax OS is Available")
    .replaceAll("AI Content Calendar remains Concept", "AI Content Calendar is Available");
}

function editorial(html) {
  let out = html;
  out = out.replace(/<p class="note">Mockup \/ Home display name:[\s\S]*?<\/p>/g, "");
  out = out.replace(/<p class="note">Mockup／Home 顯示名：[\s\S]*?<\/p>/g, "");
  out = out.replace(/<span class="note" lang="en">Live public name: FIMMICK GEOAIMax OS<\/span>/g, "");
  out = out.replace(/<span class="note" lang="en">Live public name: CRM ops<\/span>/g, "<span class=\"note\">CRM ops</span>");
  out = out.replace(/<span class="note" lang="en">Live public name: Property tools<\/span>/g, "<span class=\"note\">Property tools</span>");
  out = out.replace(/<p class="note">Product chips use t721u display names \(DRAFT\)\. Live public names remain t713s3446\.<\/p>/g, "");
  out = out.replace(/〔臨時：掃描平台完成 GEO 改名後刪除〕/g, "");
  return out;
}

function studioInquiry(html, locale) {
  const label = FIELDS["3D"][locale];
  const note = FIELDS["3C"][locale];
  let out = html;
  out = out.replace(/<a class="btn btn-secondary btn-sm"[^>]*>Join waitlist<\/a>/g, `<a class="btn btn-secondary btn-sm" href="mailto:business@fimmick.com">${label}</a>`);
  out = out.replace(/<a class="btn btn-secondary btn-sm"[^>]*>登記 waitlist<\/a>/g, `<a class="btn btn-secondary btn-sm" href="mailto:business@fimmick.com">${label}</a>`);
  out = flexGlobal(out, "Waitlist only.", note, `${locale} waitlist note`, 0);
  if (locale === "en") {
    out = out.replace(/<p class="note">\s*Waitlist only\.[\s\S]*?<\/p>/g, `<p class="note">${note}</p>`);
    out = out.replace(/<p class="note" id="waitlist">[\s\S]*?<\/p>/g, `<p class="note" id="waitlist">${note}</p>`);
  }
  if (locale === "zh-hant") {
    out = out.replace(/<p class="note">\s*只限登記 waitlist。[\s\S]*?<\/p>/g, `<p class="note">${note}</p>`);
    out = out.replace(/<p class="note" id="waitlist">[\s\S]*?<\/p>/g, `<p class="note" id="waitlist">${note}</p>`);
  }
  out = out.replace(/<p class="waitlist-mailto note">[\s\S]*?<\/p>/g, "");
  out = out.replace(/\s*<span class="tbc">待確認：waitlist form destination<\/span>/g, "");
  return out;
}

function applyLocalePages(catalog, locale) {
  const pages = catalog.pages;
  const badge = locale === "en" ? applyEnglishBadges : applyHantBadges;
  const touch = ["home", "products", "products/aip", "products/customer-ops", "products/property-tools", "products/geo", "products/social-listening", "scan", "contact", "cases"];
  for (const id of touch) pages[id][locale].main = badge(editorial(pages[id][locale].main));
  for (const id of Object.keys(pages)) {
    if (!pages[id][locale]) continue;
    pages[id][locale].main = scenarioStatus(pages[id][locale].main, locale);
  }
  catalog.chrome[locale] = badge(catalog.chrome[locale]);

  const geo = pages["products/geo"][locale];
  geo.main = geo.main.replace(/<span class="tag tag-live">Live<\/span>/, `<span class="tag tag-live">${FIELDS.badge[locale]}</span>`);
  const sl = pages["products/social-listening"][locale];
  sl.main = locale === "en"
    ? sl.main.replaceAll("Live (SaaS)", FIELDS.badge.en)
    : sl.main.replaceAll("Live（SaaS）", FIELDS.badge["zh-hant"]);
  const crm = pages["products/customer-ops"][locale];
  crm.main = locale === "en"
    ? crm.main.replaceAll("Live (partial)", FIELDS.badge.en)
    : crm.main.replaceAll("Live（部分功能）", FIELDS.badge["zh-hant"]);
  const ops = pages["products/property-tools"][locale];
  ops.main = locale === "en"
    ? ops.main.replaceAll("Live (existing clients)", FIELDS.badge.en)
    : ops.main.replaceAll("Live（現有客戶使用中）", FIELDS.badge["zh-hant"]);
  const aip = pages["products/aip"][locale];
  if (locale === "en") aip.main = aip.main.replaceAll('<span class="tag tag-soon">Coming soon</span>', `<span class="tag tag-live">${FIELDS.badge.en}</span>`);
  else aip.main = aip.main.replaceAll('<span class="tag tag-soon">即將推出</span>', `<span class="tag tag-live">${FIELDS.badge["zh-hant"]}</span>`);

  const home = pages.home[locale];
  const products = pages.products[locale];
  if (locale === "en") {
    home.main = flexGlobal(home.main, "An advanced content studio for campaign and product visuals.", FIELDS["3A"].en, "en 3A home");
    products.main = flexGlobal(products.main, "A proposed content-studio direction for turning a brief or product-image input into ideas for visual editing and layout. Scope, supported actions and availability require confirmation.", FIELDS["3A"].en, "en 3A products");
    home.main = flexGlobal(home.main, "WhatsApp inbox reporting and enquiry workflows, set up per client with our WhatsApp Business partner, so your team can see which enquiries remain open.", FIELDS["4A"].en, "en 4A home");
    products.main = flexGlobal(products.main, "A workspace interface for reviewing leads, customer lifecycle, tasks and AI-assisted work proposals. People retain sensitive decisions; actual connections and supported actions require confirmation.", FIELDS["4A"].en, "en 4A products");
    home.main = flexGlobal(home.main, "A shared calendar for planning and reviewing content before it is published.", FIELDS["2C"].en, "en 2C home");
    products.main = inArticle(products.main, "ai-ad-copilot", '<span class="tag tag-concept">Concept</span>', `<span class="tag tag-live">${FIELDS.badge.en}</span>`);
    products.main = inArticle(products.main, "ai-content-calendar", '<span class="tag tag-concept">Concept</span>', `<span class="tag tag-live">${FIELDS.badge.en}</span>`);
    products.main = inArticle(products.main, "ai-ad-copilot", "Concept · ", "");
    products.main = inArticle(products.main, "ai-content-calendar", "Concept · ", "");
    products.main = flexGlobal(products.main, "A copilot for reviewing connected advertising data and preparing plans, budget recommendations and ad-copy drafts. Your team reviews the recommendations and decides what to use; it does not automatically create, change or publish ads.", FIELDS["2A"].en, "en 2A");
    products.main = flexGlobal(products.main, "Connection support and current availability require confirmation. Meta data access and keyword estimates are not included as verified capabilities. No automatic ad creation, campaign changes, ad publication, autonomous spending or performance outcome is promised.", FIELDS["2B"].en, "en 2B");
    products.main = flexGlobal(products.main, "A content-workspace concept bringing planning views, post drafts, media-asset organisation and performance-review interfaces together. Platform filters and draft-status views help frame the work for discussion; supported actions and availability require confirmation.", FIELDS["2C"].en, "en 2C products");
    products.main = flexGlobal(products.main, "The observed interface is not proof of successful generation, scheduling, publishing, asset upload or report export. Drafts need human checks; no formal approval workflow or automatic publishing is promised.", FIELDS["2D"].en, "en 2D");
    geoSave(pages, "en");
    crmBody(pages, "en");
    opsBody(pages, "en");
    slBody(pages, "en");
    studioBody(pages, "en");
    contactBody(pages, "en");
  } else {
    home.main = flexGlobal(home.main, "進階內容 studio，製作 campaign 及產品視覺。", FIELDS["3A"]["zh-hant"], "hant 3A home");
    products.main = flexGlobal(products.main, "以簡報或產品圖片輸入為起點，探索視覺編輯與版面構思的擬議內容 studio 方向。範圍、可支援操作及供應安排須確認。", FIELDS["3A"]["zh-hant"], "hant 3A products");
    home.main = flexGlobal(home.main, "WhatsApp 收件匣報表及查詢處理流程，按每位客戶經我們的 WhatsApp Business 合作夥伴設定，讓您的團隊清楚掌握尚未處理的查詢。", FIELDS["4A"]["zh-hant"], "hant 4A home");
    products.main = flexGlobal(products.main, "用於檢視商機、客戶關係週期、任務及 AI 輔助工作建議的工作空間介面。敏感決定仍由人員負責；實際接駁與可支援操作須確認。", FIELDS["4A"]["zh-hant"], "hant 4A products");
    home.main = flexGlobal(home.main, "用於在發佈前規劃及審閱內容的共用日程。", FIELDS["2C"]["zh-hant"], "hant 2C home");
    products.main = inArticle(products.main, "ai-ad-copilot", '<span class="tag tag-concept">Concept</span>', `<span class="tag tag-live">${FIELDS.badge["zh-hant"]}</span>`);
    products.main = inArticle(products.main, "ai-content-calendar", '<span class="tag tag-concept">Concept</span>', `<span class="tag tag-live">${FIELDS.badge["zh-hant"]}</span>`);
    products.main = inArticle(products.main, "ai-ad-copilot", "Concept · ", "");
    products.main = inArticle(products.main, "ai-content-calendar", "Concept · ", "");
    products.main = flexGlobal(products.main, "協助檢視已連接的廣告資料，準備計劃、預算建議及廣告文案草稿。您的團隊審閱建議並決定採用內容；工具不會自動建立、更改或發布廣告。", FIELDS["2A"]["zh-hant"], "hant 2A");
    products.main = flexGlobal(products.main, "連接支援及目前供應安排須確認。Meta 資料存取與關鍵字估算不列為已核實功能。不承諾自動建立廣告、更改活動、發布廣告、自主開支或廣告成效。", FIELDS["2B"]["zh-hant"], "hant 2B");
    products.main = flexGlobal(products.main, "結合規劃視圖、帖文草稿、媒體素材整理及表現檢視介面的內容工作空間構想。平台篩選與草稿狀態視圖可協助釐清待商討工作；可支援操作與供應安排須確認。", FIELDS["2C"]["zh-hant"], "hant 2C products");
    products.main = flexGlobal(products.main, "已觀察介面不代表已成功生成、排程、發布、上載素材或匯出報告。草稿須經人工檢查，不承諾正式審批流程或自動發布。", FIELDS["2D"]["zh-hant"], "hant 2D");
    geoSave(pages, "zh-hant");
    crmBody(pages, "zh-hant");
    opsBody(pages, "zh-hant");
    slBody(pages, "zh-hant");
    studioBody(pages, "zh-hant");
    contactBody(pages, "zh-hant");
  }
  for (const id of ["home", "products", "products/aip"]) pages[id][locale].main = studioInquiry(pages[id][locale].main, locale);
  const homeWord = FIELDS.badge[locale];
  pages.home[locale].main = pages.home[locale].main
    .replaceAll(`>ADS</span><span class="tagwrap"><span class="tag tag-concept">Concept</span>`, `>ADS</span><span class="tagwrap"><span class="tag tag-live">${homeWord}</span>`)
    .replaceAll(`>CAL</span><span class="tagwrap"><span class="tag tag-concept">Concept</span>`, `>CAL</span><span class="tagwrap"><span class="tag tag-live">${homeWord}</span>`);
  pages.home[locale].main = flexGlobal(pages.home[locale].main, locale === "en"
    ? "Paste a listing link, pick a layout, and get poster and social images to check and download."
    : "貼上盤源連結、選擇版面，即可生成海報及社交媒體圖片，檢查後下載。", FIELDS["5A"][locale], `${locale} 5A home`);
  pages.products[locale].main = flexGlobal(pages.products[locale].main, locale === "en"
    ? "Paste a listing link, pick a layout, and get poster and social images to check and download."
    : "貼上盤源連結、選擇版面，即可生成海報及社交媒體圖片，檢查後下載。", FIELDS["5A"][locale], `${locale} 5A products`);
  for (const id of Object.keys(pages)) {
    if (pages[id][locale]) pages[id][locale].main = retireBookingForm(pages[id][locale].main, locale);
  }
}

function geoSave(pages, locale) {
  const sentence = locale === "en"
    ? "Create a free GEO account to save your result and get a Fix Pack: llms.txt, a robots.txt patch and FAQ JSON-LD for your web team to review."
    : "開設免費 GEO 帳戶，即可儲存結果並取得修復包（llms.txt、robots.txt 修補檔及 FAQ JSON-LD），交由您的網站團隊審閱後套用。";
  pages["products/geo"][locale].main = flexGlobal(pages["products/geo"][locale].main, sentence, FIELDS["6A"][locale], `${locale} 6A geo`);
  const scanShort = locale === "en"
    ? "Create a free account to save your results and get the Fix Pack."
    : "註冊免費帳戶即可儲存結果並獲取修復包。";
  pages.scan[locale].main = flexGlobal(pages.scan[locale].main, scanShort, FIELDS["6A"][locale], `${locale} 6A scan`);
  const full = locale === "en"
    ? "A free GEO account gives you both the full report and the Fix Pack (llms.txt, a robots.txt patch and FAQ JSON-LD for your web team to review). Sign in with Google or with a magic link sent to your email. "
    : "免費 GEO 帳戶可同時提供完整報告及修復包（llms.txt、robots.txt 修補檔及 FAQ JSON-LD，交由您的網站團隊審閱）。您可使用 Google 登入，或透過電郵收取登入連結（magic link）。";
  pages.scan[locale].main = flexGlobal(pages.scan[locale].main, full, "", `${locale} scan full-report claim`, 1);
  const faq = locale === "en"
    ? " A free GEO account is needed only to see the full report and get the Fix Pack."
    : "只有在查看完整報告及取得修復包時，才需要開設免費 GEO 帳戶。";
  pages.scan[locale].main = flexGlobal(pages.scan[locale].main, faq, "", `${locale} scan faq claim`, 1);
  const heading = locale === "en" ? "Full report and Fix Pack — free GEO account" : "完整報告及修復包——免費 GEO 帳戶";
  pages.scan[locale].main = pages.scan[locale].main.replace(`<h2>${heading}</h2>`, "");
}

function crmBody(pages, locale) {
  const intro = locale === "en"
    ? "The observed workspace interface brings lead stages, customer lifecycle views, tasks and review queues into a common working context. Draft-preparation and review categories can help frame the work to discuss, but the underlying workers, data and execution are not verified."
    : "已觀察工作空間介面將商機階段、客戶關係週期視圖、任務與待審工作放在共同工作脈絡中。草稿準備與審閱分類可協助釐清待商討工作，但背後的執行元件、資料及操作尚未核實。";
  pages["products/customer-ops"][locale].main = flexGlobal(pages["products/customer-ops"][locale].main, intro, FIELDS["4B"][locale], `${locale} 4B`);
  pages["products/customer-ops"][locale].main = removeSection(pages["products/customer-ops"][locale].main, locale === "en" ? "What is live today" : "現時已推出的功能");
}

function opsBody(pages, locale) {
  const hero = locale === "en"
    ? "Turning listings into marketing material takes time. Paste a listing link, pick a layout, and get poster and social images to check and download. Your team reviews every output before it is used."
    : "將盤源整理成宣傳物料需要時間。只需貼上盤源連結、選擇版面，即可生成海報及社交媒體圖片，檢查後下載。所有成品均須經您的團隊審閱，方會使用。";
  pages["products/property-tools"][locale].main = flexGlobal(pages["products/property-tools"][locale].main, hero, FIELDS["5B"][locale], `${locale} 5B`);
  const headings = locale === "en"
    ? ["Poster generator", "Headshot and sales-script tools", "People review every output"]
    : ["海報生成", "專業頭像及銷售話術工具", "所有成品均由人審閱"];
  for (const heading of headings) pages["products/property-tools"][locale].main = removeSection(pages["products/property-tools"][locale].main, heading);
}

function slBody(pages, locale) {
  const card = locale === "en"
    ? "FIMMICK operates the platform; your team views dashboard insights and decides what to do next. Public-source scope is assessed per project, subject to permissions, platform rules and confirmed connections."
    : "FIMMICK 代為營運平台；您的團隊查看 dashboard 洞察，再決定下一步。公開來源範圍按項目評估，並以許可、平台規則及已確認接駁為前提。";
  pages.products[locale].main = flexGlobal(pages.products[locale].main, card, FIELDS["8A"][locale], `${locale} 8A card`);
  const intro = locale === "en"
    ? "FIMMICK operates the social listening platform; your team views the dashboard and insights and decides what to do next. Public sources such as Threads, Instagram and Facebook can be assessed for each project; other channels are agreed separately according to authorisation, platform rules and actual connection availability."
    : "FIMMICK 代為營運社交聆聽平台；您的團隊查看 dashboard 及洞察，再決定下一步。可按項目評估 Threads、Instagram、Facebook 等公開來源；其他渠道按授權、平台規則及實際接駁情況另行議定。";
  pages["products/social-listening"][locale].main = flexGlobal(pages["products/social-listening"][locale].main, intro, FIELDS["8A"][locale], `${locale} 8A page`);
}

function studioBody(pages, locale) {
  const html = pages["products/aip"][locale].main;
  if (!html.includes('id="studio-direction-body"')) throw new Error(`missing studio body ${locale}`);
  pages["products/aip"][locale].main = html.replace(
    /<p id="studio-direction-body">[\s\S]*?<\/p>/,
    `<p id="studio-direction-body">${FIELDS["3B"][locale]}</p>`,
  );
}

function contactBody(pages, locale) {
  const lead = locale === "en"
    ? "For product enquiries, book a 20-minute call, or start with the free AI-readiness scan. For anything else, email us at business@fimmick.com."
    : "如有產品查詢，可預約 20 分鐘諮詢，或以免費 AI 搜尋就緒度體檢開始。其他事宜，請電郵至 business@fimmick.com。";
  pages.contact[locale].main = flexGlobal(pages.contact[locale].main, lead, FIELDS["7A"][locale], `${locale} 7A`);
  pages.contact[locale].main = pages.contact[locale].main.replace(/<p class="tbc">待確認：consultation booking destination and data handling<\/p>/g, "");
  pages.contact[locale].main = pages.contact[locale].main.replace(/<p class="tbc">待確認：諮詢預約位置及資料處理安排<\/p>/g, "");
}

function retireBookingForm(html, locale) {
  const sentence = FIELDS["7A"][locale] ?? FIELDS["7A"].en;
  const label = locale === "zh-hans" ? "预约 20 分钟咨询" : locale === "zh-hant" ? "預約 20 分鐘諮詢" : "Book a 20-minute call";
  return html.replace(
    /<div class="ctas"><a class="btn btn-primary" href="\/en\/contact#call">Book a 20-minute call → call booking form \(link 待確認\)<\/a><\/div>/g,
    `<div class="ctas"><a class="btn btn-primary" data-static="true" href="mailto:business@fimmick.com">${label}</a></div><p class="note">${sentence}</p>`,
  );
}

function markHansEditorial(html) {
  return html
    .replace(/<span class="tbc"(?![^>]*\slang=)/g, '<span class="tbc" lang="zh-Hant"')
    .replace(/〔臨時：掃描平台完成 GEO 改名後刪除〕/g, "");
}

function overlayHans(catalog, hansHero) {
  const ids = ["home", "products", "products/aip", "products/customer-ops", "products/property-tools", "products/geo", "products/social-listening", "products/website-cms", "scan", "contact", "about", "services", "solutions", "solutions/property", "cases", "partners"];
  // Never copy an English page over an approved Simplified body.
  for (const id of ids) {
    if (!catalog.hans[id]?.main) throw new Error(`missing simplified body ${id}`);
    if (catalog.hans[id].main.includes("When business moved online") || catalog.hans[id].main.includes("Specialists for a defined job")) {
      throw new Error(`refusing to keep English fallback on simplified ${id}`);
    }
  }
  const swap = [
    [FIELDS["2A"].en, FIELDS["2A"]["zh-hans"]],
    [FIELDS["2B"].en, FIELDS["2B"]["zh-hans"]],
    [FIELDS["2C"].en, FIELDS["2C"]["zh-hans"]],
    [FIELDS["2D"].en, FIELDS["2D"]["zh-hans"]],
    [FIELDS["3A"].en, FIELDS["3A"]["zh-hans"]],
    [FIELDS["3B"].en, FIELDS["3B"]["zh-hans"]],
    [FIELDS["3C"].en, FIELDS["3C"]["zh-hans"]],
    [FIELDS["3D"].en, FIELDS["3D"]["zh-hans"]],
    [FIELDS["4A"].en, FIELDS["4A"]["zh-hans"]],
    [FIELDS["4B"].en, FIELDS["4B"]["zh-hans"]],
    [FIELDS["5A"].en, FIELDS["5A"]["zh-hans"]],
    [FIELDS["5B"].en, FIELDS["5B"]["zh-hans"]],
    [FIELDS["6A"].en, FIELDS["6A"]["zh-hans"]],
    [FIELDS["7A"].en, FIELDS["7A"]["zh-hans"]],
    [FIELDS["8A"].en, FIELDS["8A"]["zh-hans"]],
    [">Available<", ">已推出<"],
  ];
  for (const id of ids) {
    let html = catalog.hans[id].main;
    for (const [from, to] of swap) html = html.split(from).join(to);
    catalog.hans[id].main = html;
  }
  let home = catalog.hans.home.main;
  home = home.replace(/<section class="hero c2-hero"[\s\S]*?<\/section>/, hansHero);
  home = home.replace(/<p>A social listening platform we run for you\.[\s\S]*?<\/p>/, `<p>${FIELDS["8B"]["zh-hans"]}</p>`);
  home = home.replace(/<p>A copilot for paid-advertising workflows\. Your team reviews recommendations and drafts; the tool does not automatically create, change or publish ads\.<\/p>/, `<p>${FIELDS["2E"]["zh-hans"]}</p>`);
  home = flexIf(home, "When a customer asks AI for a recommendation, your site needs to be ready. Our GEO (Generative Engine Optimisation) scan shows how prepared your site is to be found and recommended by AI search, and what to fix first. We pair GEO with SEO so your site is ready for AI search and for search engines.", "当客人向 AI 查询推荐，您的网站需要准备就绪，才能被找到。我们的 GEO（生成式引擎优化）体检检查您的网站是否准备就绪，能被 AI 搜索找到并推荐，并指出应优先修正的项目。我们将 GEO 与 SEO 结合，让网站同时为 AI 搜索及搜索引擎做好准备。", "hans job 1");
  home = flexIf(home, "Research topics and draft on-brand posts in one place. Your team approves every post.", "FIMMICK AI Platform 负责资料研究，并撰写符合品牌、由您的团队审批的 post 草稿。每一个 post 均须经您的团队批准，方会对外发出。", "hans job 2");
  home = flexIf(home, "An unanswered enquiry is often a lost customer. Per client, we set up enquiry workflows and inbox reporting so your team can see which enquiries remain open.", "未获回复的查询，往往等同流失的客户。我们按每位客户设定查询处理流程及收件箱报表，让您的团队清楚掌握尚未处理的查询。", "hans job 3");
  home = home.replace(">Be found by AI search.<", ">被 AI 搜索找到。<");
  home = home.replace(">Produce on-brand content.<", ">制作符合品牌的内容。<");
  home = home.replace(">Help your team follow up enquiries.<", ">协助团队跟进查询。<");
  catalog.hans.home.main = home;
  catalog.hans.home.hero = true;
  catalog.hans.home.source = "locked hero retained; Tess 01-home.md:26-28 jobs; fields 2C 2E 3A 4A 5A 8B; no converter";

  const hansHeads = [
    ["products", ">Pick the job. Choose the product.<", ">先选定工作，我们提供合适的 AI 产品。<", "Each product does one job well. Your team approves the output. Start with the job that matters most today.", "每项产品专注做好一项工作，成果由您的团队审批。请从对您业务当前最重要的工作开始。"],
    ["products/geo", ">See how ready you are for AI search — then fix it.<", ">先了解您对 AI 搜索的就绪程度，再逐项完善。<"],
    ["scan", ">Free AI-readiness scan: 20 checks, 100 points, top-3 fixes.<", ">免费 AI 搜索就绪度体检：20 项检查、100 分、首三项修正。<"],
    ["about", ">AI Solutions for the AI Age<", ">为 AI 时代而设的 AI 方案<"],
    ["services", null, null],
    ["contact", ">Talk to us<", ">联系我们<"],
  ];
  for (const [id, from, to, leadFrom, leadTo] of hansHeads) {
    if (from) catalog.hans[id].main = catalog.hans[id].main.replace(from, to);
    if (leadFrom) catalog.hans[id].main = flexIf(catalog.hans[id].main, leadFrom, leadTo, `hans lead ${id}`);
  }
  catalog.hans.contact.main = catalog.hans.contact.main.replaceAll("Book a 20-minute call", "预约 20 分钟咨询");
  catalog.hans.contact.main = catalog.hans.contact.main.replaceAll("Get your free AI-readiness scan", "免费体检您的网站");
  catalog.hans.contact.source = "mailto page; field 7A; Tess has no contact file for the surrounding explanation";
  for (const id of Object.keys(catalog.hans)) {
    catalog.hans[id].main = markHansEditorial(retireBookingForm(catalog.hans[id].main, "zh-hans"));
  }

  catalog.chrome["zh-hans"] = applyEnglishBadges(catalog.chrome["zh-hans"]).replaceAll(">Available<", ">已推出<");
  for (const [from, to] of swap) {
    if (from === ">Available<") continue;
    catalog.chrome["zh-hans"] = catalog.chrome["zh-hans"].split(from).join(to);
  }
}

function assertProtected(catalog, before) {
  for (const [locale, sentences] of Object.entries(LOCKED_HOME)) {
    const home = catalog.pages.home[locale].main;
    for (const sentence of sentences) {
      if (!home.includes(sentence)) throw new Error(`locked home sentence missing (${locale}): ${sentence.slice(0, 40)}`);
    }
  }
  if (catalog.hans.home.main.includes(LOCKED_HOME.en[0]) || catalog.hans.home.main.includes(LOCKED_HOME.en[1])) {
    throw new Error("simplified home still contains the locked English Home SL/Ads sentences");
  }
  const heroRe = /<section class="hero c2-hero"[\s\S]*?<\/section>/;
  for (const locale of ["en", "zh-hant"]) {
    const now = catalog.pages.home[locale].main.match(heroRe)?.[0];
    if (now !== before.heroes[locale]) throw new Error(`home hero changed (${locale})`);
  }
  if (!catalog.hans.home.main.includes(before.hansHero)) throw new Error("simplified hero was not retained");
  for (const [id, locales] of Object.entries(before.legal)) {
    for (const [locale, hash] of Object.entries(locales)) {
      const now = createHash("sha256").update(catalog.pages[id][locale].main).digest("hex");
      if (now !== hash) throw new Error(`legal body changed ${id} ${locale}`);
    }
  }
  const banned = ["Mockup / Home display name", "Live public name", "Join waitlist", "登記 waitlist", "部分产品设有 Pro", "暂缓 brief", "暫緩"];
  const blob = JSON.stringify({ pages: catalog.pages, hans: catalog.hans, chrome: catalog.chrome });
  for (const word of banned) {
    if (blob.includes(word)) throw new Error(`banned public string remains: ${word}`);
  }
  if (catalog.pages.seminars.en.main.includes("Available") && catalog.pages.seminars.en.main.includes(">Available<")) {
    throw new Error("seminars badge changed");
  }
  if (!catalog.pages.seminars.en.main.includes("Coming soon")) throw new Error("seminars Coming soon missing");
  if (!catalog.pages.products.en.main.includes("AI Buyer OS") || !catalog.pages.products.en.main.includes(">Concept<")) {
    throw new Error("Buyer OS Concept was not preserved");
  }
}

export function applyT839(catalog) {
  const heroRe = /<section class="hero c2-hero"[\s\S]*?<\/section>/;
  const before = {
    heroes: {
      en: catalog.pages.home.en.main.match(heroRe)[0],
      "zh-hant": catalog.pages.home["zh-hant"].main.match(heroRe)[0],
    },
    hansHero: catalog.hans.home.main.match(heroRe)[0],
    legal: {},
  };
  for (const id of ["terms", "privacy", "cookies", "data-deletion"]) {
    before.legal[id] = {};
    for (const locale of ["en", "zh-hant"]) {
      if (!catalog.pages[id]?.[locale]) continue;
      before.legal[id][locale] = createHash("sha256").update(catalog.pages[id][locale].main).digest("hex");
    }
  }
  applyLocalePages(catalog, "en");
  applyLocalePages(catalog, "zh-hant");
  // Studio body may have been only partially replaced. Finish with a paragraph-level replace if 3B is absent.
  for (const locale of ["en", "zh-hant"]) {
    if (!catalog.pages["products/aip"][locale].main.includes(FIELDS["3B"][locale])) {
      catalog.pages["products/aip"][locale].main = catalog.pages["products/aip"][locale].main.replace(
        /<p id="studio-direction-body">[\s\S]*?<\/p>/,
        `<p id="studio-direction-body">${FIELDS["3B"][locale]}</p>`,
      );
    }
  }
  overlayHans(catalog, before.hansHero);
  for (const locale of ["en", "zh-hant"]) {
    if (!catalog.pages["products/aip"][locale].main.includes(FIELDS["3B"][locale])) throw new Error(`3B missing ${locale}`);
  }
  assertProtected(catalog, before);
  return catalog;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = path.join(process.cwd(), "content/v52/catalog.json");
  const catalog = JSON.parse(fs.readFileSync(file, "utf8"));
  applyT839(catalog);
  fs.writeFileSync(file, JSON.stringify(catalog));
  console.log("applied t839s3994 public fields");
}
