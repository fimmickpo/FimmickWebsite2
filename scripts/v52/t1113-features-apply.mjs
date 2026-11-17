#!/usr/bin/env node
/**
 * 13 Nov 2026 product features (Sophie feature list, Willy: seven products are launched; write features).
 *
 *   node scripts/v52/t1113-features-apply.mjs
 *   node scripts/v52/t1113-features-apply.mjs --check
 *
 * R1 controlled-copy strings are applied verbatim where the current text is still an exact
 * unique match (or a whole chrome text node). Feature bullets are new only where R1 has no
 * equivalent line. Sophie 2026-11-13 is the feature source, including the same-day additions.
 * No prices, no score examples, no ranking guarantees, no Meta ads claims, no WhatsApp or
 * private-group monitoring, and no claim that a Studio file was generated or exported.
 *
 * Not changed: locked Home hero, legal bodies, the nine held notes, the two GEO scoring holds
 * (45/30/25 allocation text stays), AI Website page (no feature list in the 13 Nov sheet),
 * WhatsApp / private-group monitoring, prices, client names.
 * AI Ad Copilot stays Google Ads only: no Meta, no automatic create/change/publish, no spend.
 * /products/geo names the product FIMMICK GEOAIMax OS; GEO / AI SEO stays a descriptor on that
 * page only. Nav, the products overview and the other six products keep their display names.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const replacements = JSON.parse(readFileSync(join(import.meta.dirname, "t1113-r1-replacements.json"), "utf8"));

const root = join(import.meta.dirname, "../..");
const catalogPath = join(root, "content/v52/catalog.json");
const check = process.argv.includes("--check");
const sha = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

function must(condition, message) {
  if (!condition) throw new Error(`t1113-features: ${message}`);
}

/** Locked bodies. Prefix only; full hash is asserted before and after the edit. */
const LOCKED = {
  "pages.home.en": "70329486bf4b5e16",
  "pages.home.zh-hant": "30cc4d2153b60e79",
  "hans.home": "133515d5ba3e0aa0",
  "pages.privacy.en": "681ee34a95fb8f21",
  "pages.privacy.zh-hant": "8db5909f6ea72fa4",
  "pages.terms.en": "c3b34b00845e651a",
  "pages.terms.zh-hant": "277cd0b1a44e2371",
  "pages.cookies.en": "af6edbbd35645207",
  "pages.cookies.zh-hant": "73eb2bfe5e986dff",
  "pages.data-deletion.en": "811d16f740dece7d",
  "pages.data-deletion.zh-hant": "94955e9267749919",
  "hans.data-deletion": "a711a965e87e380e",
};

const FEATURES = {
  en: {
    title: "Features",
    geo: [
      "Enter a website address to run a free GEO scan.",
      "Read an interactive result: each check, and which fixes to take first.",
      "Save the result, share a link, or print to PDF from your browser.",
      "Sign in with Google or a magic link.",
      "Open a Fix Pack for your web team to review. Nothing on the site changes until your team applies it.",
      "Scans can be personalised by industry and region.",
      "Checks are grouped as Core, Extended and GEO.",
      "The report notes evidence coverage.",
      "Pro plans are available on some products.",
      "The paid plan includes client reports.",
      "It measures readiness; it does not track AI mentions or guarantee citations.",
    ],
    crm: [
      "Revenue Desk, with a lead pipeline and the customer lifecycle.",
      "A priority action list on Revenue Desk.",
      "Relationship management and renewal tracking.",
      "Tasks in Board and List views.",
      "Quotes, job sheets and campaigns.",
      "Lead CSV import.",
      "Search, filter and sort leads.",
      "AI agent suggestions.",
      "AI Review shows suggested actions and review notes. A person can request a change, reject or approve. A person confirms sensitive actions.",
      "An entry point for AI Ops automation.",
      "AI Ops filters for flow, status, source, date and needs-attention.",
      "Report date range.",
      "Global search.",
      "Notification settings.",
      "Seven report views.",
      "Report CSV export.",
      "User management and permission settings.",
      "Role and invitation management.",
    ],
    calendar: [
      "Day, week and month calendar views, a board, and an Instagram grid preview.",
      "Filter by platform.",
      "Plan a period, and open a brief for one post.",
      "Drafts in Inspiration, Draft and Published.",
      "A check before publishing.",
      "A media library and reports.",
      "Settings for the brand, the account, AI preferences and posting times.",
    ],
    ads: [
      "A conversational workspace, organised by space and template.",
      "Campaign planning template.",
      "Search / Performance Max template.",
      "Remarketing template.",
      "Promotion template.",
      "Scale-up template.",
      "Lead generation template.",
      "Waste check template.",
      "Performance report template.",
      "Pacing template.",
      "Account health template.",
      "Space and member management.",
      "Authorise a Google Ads account.",
      "Advertising analysis, with an overview of items to review.",
      "Each overview item opens straight into its analysis.",
      "Weekly Google Ads reports, showing review and publish status.",
      "Optimisation proposals and an audit record. A person confirms a proposal before it is applied.",
      "An allow list, account assignment and a tool log.",
      "A daily limit setting.",
      "The product does not automatically create, change or publish ads, and it does not spend budget.",
    ],
    studio: [
      "Create a campaign and visual posts.",
      "AI image generation.",
      "Retouching: background removal, resize or expand, sharpen, object removal and local edits.",
      "Product scene image sets.",
      "Image animation.",
      "AI-assisted layout.",
      "Editor templates, AI design, upload, multi-page documents and timeline playback.",
      "A free-layout canvas, with layers and a timeline.",
      "Animation and music.",
      "Image and MP4 output controls.",
      "Brand settings, including brand quick-fill.",
      "Inspiration, asset and product libraries.",
    ],
    listening: [
      "A dashboard of items to review and content opportunities.",
      "Brand performance and trend comparison.",
      "Consumer theme analysis.",
      "A list of source conversations for your team to review.",
      "Monitoring rules and monitoring status.",
      "Filters for time period, brand and discussion scope.",
      "An archive of past reports.",
      "Your team decides the next step. What can be included depends on permissions, platform rules and confirmed connections.",
    ],
    ops: [
      "A staff workspace for to-do items and batch jobs.",
      "Messages and customer support.",
      "An approval step. A person approves before the work runs.",
      "Operational reports.",
      "Automation workflows.",
      "A view of background-job health.",
      "A member portal and member tools.",
    ],
  },
  "zh-hant": {
    title: "功能",
    geo: [
      "輸入網址，即可進行免費 GEO 掃描。",
      "在互動結果中查看逐項檢查，以及應優先處理的修正。",
      "保存結果、分享連結，或透過瀏覽器列印為 PDF。",
      "以 Google 或 magic link 登入。",
      "開啟 Fix Pack，供您的網站團隊審閱。在團隊套用之前，網站不會被改動。",
      "掃描可按行業及地區個人化。",
      "檢查分為 Core、Extended 及 GEO 三組。",
      "報告註明證據覆蓋範圍。",
      "部分產品設有 Pro 方案。",
      "付費方案包括客戶報告。",
      "體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。",
    ],
    crm: [
      "Revenue Desk：線索銷售管道與客戶生命週期。",
      "Revenue Desk 的優先行動清單。",
      "關係管理與續約追蹤。",
      "任務管理（Board 及 List 視圖）。",
      "報價、工作單與推廣活動。",
      "線索 CSV 匯入。",
      "搜尋、篩選及排序線索。",
      "AI agent 建議。",
      "AI Review 顯示建議行動及審批備註。可要求修改、拒絕或批准。敏感動作須由人確認。",
      "AI Ops 自動化入口。",
      "AI Ops 篩選：流程、狀態、來源、日期及需要關注。",
      "報表日期範圍。",
      "全域搜尋。",
      "通知設定。",
      "七類報表。",
      "報表 CSV 匯出。",
      "用戶管理與權限設定。",
      "角色與邀請管理。",
    ],
    calendar: [
      "日、週、月 Calendar 視圖、Board 視圖，以及 IG Grid 預覽。",
      "按平台篩選。",
      "期間內容規劃，以及單篇 brief。",
      "草稿狀態：Inspiration、Draft、Published。",
      "發佈前檢查。",
      "媒體庫與報表。",
      "品牌、帳戶、AI 偏好及發文時間設定。",
    ],
    ads: [
      "對話式工作空間，按工作區與模板組織。",
      "活動規劃模板。",
      "Search／Performance Max 模板。",
      "再行銷模板。",
      "推廣優惠模板。",
      "擴量模板。",
      "名單收集模板。",
      "浪費檢查模板。",
      "成效報告模板。",
      "預算節奏模板。",
      "帳戶健康模板。",
      "工作區與成員管理。",
      "授權 Google Ads 帳戶。",
      "廣告表現分析，並以總覽列出待審項目。",
      "總覽項目可直接打開相關分析。",
      "每週 Google Ads 報告，顯示審閱及發布狀態。",
      "優化提案與稽核紀錄。提案須經人確認後才執行。",
      "白名單、帳戶指派與工具紀錄。",
      "每日上限設定。",
      "此產品不會自動建立、更改或發布廣告，亦不會動用預算。",
    ],
    studio: [
      "建立推廣活動與圖文內容。",
      "AI 圖像生成。",
      "修圖：去除背景、調整或擴展尺寸、銳化、移除物件及局部修改。",
      "產品場景圖片組合。",
      "圖片動畫。",
      "AI 輔助排版。",
      "編輯器模板、AI 設計、上傳、多頁文件及時間軸播放。",
      "自由排版畫布、圖層與時間軸。",
      "動畫與音樂。",
      "圖片與 MP4 輸出控制。",
      "品牌設定，包括品牌快填。",
      "靈感庫、素材庫與產品庫。",
    ],
    listening: [
      "儀表板：待審項目與內容機會。",
      "品牌表現與趨勢比較。",
      "消費者主題分析。",
      "來源對話清單，供您的團隊審閱。",
      "監測規則與監測狀態。",
      "按期間、品牌及討論範圍篩選。",
      "歷史報告歸檔。",
      "下一步由您的團隊決定。可納入的範圍視乎權限、平台規則及已確認的連接。",
    ],
    ops: [
      "員工後台：待辦與批次作業。",
      "訊息與客戶支援。",
      "審批流程。由人批准後才執行。",
      "營運報告。",
      "自動化工作流程。",
      "背景工作的健康狀態。",
      "會員 portal 與會員工具。",
    ],
  },
  "zh-hans": {
    title: "功能",
    geo: [
      "输入网址，即可进行免费 GEO 扫描。",
      "在交互式结果中查看逐项检查，以及应优先处理的修正。",
      "保存结果、分享链接，或通过浏览器打印为 PDF。",
      "以 Google 或 magic link 登录。",
      "打开 Fix Pack，供您的网站团队审阅。在团队应用之前，网站不会被改动。",
      "扫描可按行业及地区个性化。",
      "检查分为 Core、Extended 及 GEO 三组。",
      "报告注明证据覆盖范围。",
      "部分产品设有 Pro 方案。",
      "付费方案包括客户报告。",
      "体检衡量的是就绪程度，并非 AI 实际提及次数，也不保证被引用。",
    ],
    crm: [
      "Revenue Desk：线索销售管道与客户生命周期。",
      "Revenue Desk 的优先行动清单。",
      "关系管理与续约追踪。",
      "任务管理（Board 及 List 视图）。",
      "报价、工作单与推广活动。",
      "线索 CSV 导入。",
      "搜索、筛选及排序线索。",
      "AI agent 建议。",
      "AI Review 显示建议操作及审批备注。可要求修改、拒绝或批准。敏感操作须由人确认。",
      "AI Ops 自动化入口。",
      "AI Ops 筛选：流程、状态、来源、日期及需要关注。",
      "报表日期范围。",
      "全局搜索。",
      "通知设置。",
      "七类报表。",
      "报表 CSV 导出。",
      "用户管理与权限设置。",
      "角色与邀请管理。",
    ],
    calendar: [
      "日、周、月 Calendar 视图、Board 视图，以及 IG Grid 预览。",
      "按平台筛选。",
      "期间内容规划，以及单篇 brief。",
      "草稿状态：Inspiration、Draft、Published。",
      "发布前检查。",
      "媒体库与报表。",
      "品牌、账户、AI 偏好及发文时间设置。",
    ],
    ads: [
      "对话式工作区，按工作区与模板组织。",
      "活动规划模板。",
      "Search／Performance Max 模板。",
      "再营销模板。",
      "促销模板。",
      "扩量模板。",
      "线索获取模板。",
      "浪费检查模板。",
      "效果报告模板。",
      "预算节奏模板。",
      "账户健康模板。",
      "工作区与成员管理。",
      "授权 Google Ads 账户。",
      "广告表现分析，并以总览列出待审项目。",
      "总览项目可直接打开相关分析。",
      "每周 Google Ads 报告，显示审阅及发布状态。",
      "优化提案与审计记录。提案须经人确认后才执行。",
      "白名单、账户指派与工具记录。",
      "每日上限设置。",
      "此产品不会自动创建、更改或发布广告，也不会动用预算。",
    ],
    studio: [
      "创建推广活动与图文内容。",
      "AI 图像生成。",
      "修图：去除背景、调整或扩展尺寸、锐化、移除对象及局部修改。",
      "产品场景图片组合。",
      "图片动画。",
      "AI 辅助排版。",
      "编辑器模板、AI 设计、上传、多页文件及时间轴播放。",
      "自由排版画布、图层与时间轴。",
      "动画与音乐。",
      "图片与 MP4 输出控制。",
      "品牌设置，包括品牌快填。",
      "灵感库、素材库与产品库。",
    ],
    listening: [
      "仪表板：待审项目与内容机会。",
      "品牌表现与趋势比较。",
      "消费者主题分析。",
      "来源对话清单，供您的团队审阅。",
      "监测规则与监测状态。",
      "按期间、品牌及讨论范围筛选。",
      "历史报告归档。",
      "下一步由您的团队决定。可纳入的范围取决于权限、平台规则及已确认的连接。",
    ],
    ops: [
      "员工后台：待办与批次作业。",
      "消息与客户支持。",
      "审批流程。由人批准后才执行。",
      "运营报告。",
      "自动化工作流程。",
      "背景工作的健康状态。",
      "会员 portal 与会员工具。",
    ],
  },
};

function list(locale, id, items) {
  const lis = items.map((item) => `<li>${item}</li>`).join("");
  return `<section class="prod-sec" id="product-features-${id}"><h2>${FEATURES[locale].title}</h2><ul class="bul">${lis}</ul></section>`;
}

function cardList(id, items) {
  const lis = items.map((item) => `<li>${item}</li>`).join("");
  return `<ul class="bul" id="product-features-${id}">${lis}</ul>`;
}

function replaceExisting(html, block) {
  const id = block.match(/id="([^"]+)"/)[1];
  const idAt = html.indexOf(`id="${id}"`);
  if (idAt < 0) return null;
  const open = html.lastIndexOf("<", idAt);
  const tag = html.slice(open + 1).match(/^[a-z0-9]+/i)[0];
  const end = html.indexOf(`</${tag}>`, idAt);
  must(end > idAt, `unclosed ${id}`);
  return html.slice(0, open) + block + html.slice(end + `</${tag}>`.length);
}

function insertBefore(html, marker, block, label) {
  const replaced = replaceExisting(html, block);
  if (replaced !== null) return replaced;
  const at = html.indexOf(marker);
  must(at >= 0, `marker missing for ${label}: ${marker.slice(0, 60)}`);
  must(html.indexOf(marker, at + 1) === -1, `marker not unique for ${label}`);
  return html.slice(0, at) + block + html.slice(at);
}

function insertInArticle(html, articleId, block, label) {
  const replaced = replaceExisting(html, block);
  if (replaced !== null) return replaced;
  const start = html.indexOf(`id="${articleId}"`);
  must(start >= 0, `article missing ${label}`);
  const end = html.indexOf("</article>", start);
  must(end > start, `article end missing ${label}`);
  const chip = html.indexOf('<p class="concept-chip">', start);
  must(chip > start && chip < end, `concept chip missing ${label}`);
  return html.slice(0, chip) + block + html.slice(chip);
}

function lockedMain(catalog, key) {
  const [kind, id, loc] = key.split(".");
  if (kind === "hans") return catalog.hans[id].main;
  return catalog.pages[id][loc].main;
}

function assertLocked(catalog) {
  for (const [key, hash] of Object.entries(LOCKED)) {
    must(sha(lockedMain(catalog, key)) === hash, `locked body changed: ${key}`);
  }
  const geo = catalog.pages["products/geo"].en.main;
  must(geo.includes("Core 45 points (5 checks)"), "GEO scoring hold text missing");
  must(catalog.pages["products/property-tools"].en.main.includes("待確認：new-client availability"), "AI Ops availability hold missing");
  must(catalog.pages["products/crm-ops"].en.main.includes("待確認：PDPO wording, legal check"), "PDPO hold missing");
  must(catalog.pages.about.en.main.includes("待確認：地點公開描述；法律地位待確認"), "location hold missing");
}

function applyReplacement(catalog, row) {
  if (row.field === "chrome") {
    const token = `>${row.current}<`;
    const next = `>${row.candidate}<`;
    const text = catalog.chrome[row.locale];
    if (!text.includes(token)) {
      const superseded = ["Core platform for the FIMMICK products", "核心平台，供各項 FIMMICK 產品使用", "核心平台，供各项 FIMMICK 产品使用"];
      if (text.includes(next) || superseded.some((line) => text.includes(line) && row.current.includes("MCP"))) return;
      must(text.includes(next), `chrome replacement missing: ${row.current.slice(0, 48)}`);
      return;
    }
    catalog.chrome[row.locale] = text.split(token).join(next);
    return;
  }
  const doc = row.locale === "zh-hans" ? catalog.hans[row.page] : catalog.pages[row.page][row.locale];
  const text = doc[row.field];
  if (!text.includes(row.current)) {
    must(text.includes(row.candidate), `R1 replacement missing: ${row.id}`);
    return;
  }
  must(text.split(row.current).length - 1 === 1, `R1 current is not unique: ${row.id}`);
  doc[row.field] = text.replace(row.current, row.candidate);
}

const source = readFileSync(catalogPath, "utf8");
const catalog = JSON.parse(source);
assertLocked(catalog);
for (const row of replacements) applyReplacement(catalog, row);

const pages = [
  ["products/geo", "geo", "<section class=\"final\""],
  ["products/crm-ops", "crm", "<section class=\"final\""],
  ["products/property-tools", "ops", "<section class=\"final\""],
];

for (const locale of ["en", "zh-hant"]) {
  for (const [id, key] of pages) {
    const before = catalog.pages[id][locale].main.includes("product-features");
    catalog.pages[id][locale].main = insertBefore(
      catalog.pages[id][locale].main,
      "<section class=\"final\"",
      list(locale, key, FEATURES[locale][key]),
      `${id} ${locale}`,
    );
    if (!catalog.pages[id][locale].main.includes(`id="product-features-${key}"`)) {
      throw new Error(`insert failed ${id} ${locale} before=${before} marker=${catalog.pages[id][locale].main.includes('<section class="final"')}`);
    }
  }
  catalog.pages["products/aip"][locale].main = insertBefore(
    catalog.pages["products/aip"][locale].main,
    '<a class="btn btn-secondary btn-sm" href="mailto:business@fimmick.com">',
    list(locale, "studio", FEATURES[locale].studio),
    `studio ${locale}`,
  );
}

catalog.pages["products/social-listening"].en.main = insertBefore(
  catalog.pages["products/social-listening"].en.main,
  "<h2>Discuss the question and the evidence your team needs.</h2>",
  list("en", "listening", FEATURES.en.listening),
  "listening en",
);
catalog.pages["products/social-listening"]["zh-hant"].main = insertBefore(
  catalog.pages["products/social-listening"]["zh-hant"].main,
  "<h2>商討您的團隊需要解答的問題與實據。</h2>",
  list("zh-hant", "listening", FEATURES["zh-hant"].listening),
  "listening zh-hant",
);

const hansMarkers = {
  "products/geo": "<section class=\"final\"",
  "products/crm-ops": "<section class=\"final\"",
  "products/property-tools": "<section class=\"final\"",
  "products/aip": "<p>如需了解 AI Content Studio",
  "products/social-listening": "<h2>6. 与我们讨论所需信息</h2>",
};
const hansKeys = {
  "products/geo": "geo",
  "products/crm-ops": "crm",
  "products/property-tools": "ops",
  "products/aip": "studio",
  "products/social-listening": "listening",
};
for (const [id, marker] of Object.entries(hansMarkers)) {
  catalog.hans[id].main = insertBefore(catalog.hans[id].main, marker, list("zh-hans", hansKeys[id], FEATURES["zh-hans"][hansKeys[id]]), `hans ${id}`);
}

for (const locale of ["en", "zh-hant", "zh-hans"]) {
  const pack = FEATURES[locale];
  const target = locale === "zh-hans" ? catalog.hans.products : catalog.pages.products[locale];
  target.main = insertInArticle(target.main, "ai-content-calendar", cardList("calendar", pack.calendar), `calendar ${locale}`);
  target.main = insertInArticle(target.main, "ai-ad-copilot", cardList("ads", pack.ads), `ads ${locale}`);
}

function nameGeo(doc, anchor) {
  for (const field of ["title", "description"]) {
    if (typeof doc[field] === "string" && doc[field].includes("GEO / AI SEO") && !doc[field].includes("FIMMICK GEOAIMax OS")) {
      doc[field] = doc[field].replaceAll("GEO / AI SEO", "FIMMICK GEOAIMax OS");
    }
  }
  if (!doc.main.includes("FIMMICK GEOAIMax OS")) {
    must(doc.main.includes("GEO / AI SEO"), "geo page has neither product name");
    doc.main = doc.main.replaceAll("GEO / AI SEO", "FIMMICK GEOAIMax OS");
  }
  if (!doc.main.includes(">GEO / AI SEO<")) {
    must(doc.main.includes(anchor), `geo descriptor anchor missing: ${anchor}`);
    doc.main = doc.main.replace(anchor, `${anchor}<p class="note">GEO / AI SEO</p>`);
  }
}

nameGeo(catalog.pages["products/geo"].en, '<span class="eyebrow">Products · FIMMICK GEOAIMax OS</span>');
nameGeo(catalog.pages["products/geo"]["zh-hant"], '<span class="eyebrow">產品 · FIMMICK GEOAIMax OS</span>');
nameGeo(catalog.hans["products/geo"], "</h1>");

function dropPhrase(doc, phrase) {
  if (doc.main.includes(phrase)) doc.main = doc.main.replace(phrase, "");
}
dropPhrase(catalog.pages["products/social-listening"].en, "private-message or group access, ");
dropPhrase(catalog.pages["products/social-listening"]["zh-hant"], "私人訊息或群組存取、");
dropPhrase(catalog.hans["products/social-listening"], "<br>- 平台只处理公开内容，私人群组及私人消息不在范围之内。");

const neutralPlatform = [
  ["Core platform: connects the products through MCP and skills", "Core platform for the FIMMICK products"],
  ["核心平台：透過 MCP 及 skills 連接各產品", "核心平台，供各項 FIMMICK 產品使用"],
  ["核心平台：通过 MCP 和 skills 连接各产品", "核心平台，供各项 FIMMICK 产品使用"],
];
for (const locale of ["en", "zh-hant", "zh-hans"]) {
  for (const [from, to] of neutralPlatform) {
    if (catalog.chrome[locale].includes(from)) catalog.chrome[locale] = catalog.chrome[locale].replaceAll(from, to);
  }
  catalog.chrome[locale] = catalog.chrome[locale].replaceAll(" 待確認：除「管理層團隊」外，團隊繁中標籤為工作譯名，尚未核實。", "");
}

const partnersHans = catalog.hans.partners;
const partnersTitle = "合作伙伴——将 AI 产品带给您的客户｜FIMMICK";
if (partnersHans.title.includes("合作夥伴")) partnersHans.title = partnersTitle;
if (partnersHans.description.includes("合作夥伴")) partnersHans.description = partnersTitle;

assertLocked(catalog);

const required = [
  "product-features-geo",
  "product-features-crm",
  "product-features-ops",
  "product-features-studio",
  "product-features-listening",
  "product-features-calendar",
  "product-features-ads",
];
for (const locale of ["en", "zh-hant", "zh-hans"]) {
  const products = locale === "zh-hans" ? catalog.hans.products.main : catalog.pages.products[locale].main;
  must(products.includes('id="product-features-calendar"'), `calendar features missing ${locale}`);
  must(products.includes('id="product-features-ads"'), `ads features missing ${locale}`);
  const ads = products.slice(products.indexOf('id="product-features-ads"'), products.indexOf("</ul>", products.indexOf('id="product-features-ads"')));
  must(!/Meta|Facebook/.test(ads), `ads features mention Meta ${locale}`);
  must(/does not spend budget|不會動用預算|不会动用预算/.test(ads), `ads spend limit missing ${locale}`);
  const listening = locale === "zh-hans"
    ? catalog.hans["products/social-listening"].main
    : catalog.pages["products/social-listening"][locale].main;
  const block = listening.slice(listening.indexOf('id="product-features-listening"'), listening.indexOf("</section>", listening.indexOf('id="product-features-listening"')));
  must(!/WhatsApp|whatsapp|私人群|private group|私人訊息|私人消息/i.test(block), `listening features mention a held source ${locale}`);
}
const allMain = [
  ...Object.values(catalog.pages).flatMap((page) => ["en", "zh-hant"].map((locale) => page[locale]?.main || "")),
  ...Object.values(catalog.hans).map((page) => page.main || ""),
].join("\n");
for (const id of required) must(allMain.includes(`id="${id}"`), `${id} missing`);

if (check) {
  must(JSON.stringify(catalog) === source.trim(), "catalog is not current; run without --check");
  process.stdout.write("t1113-features: catalog already carries the feature lists\n");
} else {
  writeFileSync(catalogPath, JSON.stringify(catalog));
  process.stdout.write("t1113-features: wrote content/v52/catalog.json\n");
}
