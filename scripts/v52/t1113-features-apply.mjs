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
 * AI Ad Copilot: Meta Ads authorisation is listed because the feature sheet names it; the page
 * still says the product does not automatically edit ads or spend budget. Weekly reports stay
 * Google Ads.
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
      "Share a link to the result, save a PDF from the browser, or save the result.",
      "Sign in with Google or a magic link.",
      "Open a Fix Pack for your web team to review. Nothing on the site changes until your team applies it.",
      "Scans can be personalised by industry and region.",
      "Reports keep a history over time.",
      "On a paid plan: AI Pulse history, Share-of-Voice alerts, custom prompts, a competitor benchmark and CSV export.",
      "The scan does not guarantee citations, rankings or business results.",
    ],
    crm: [
      "Revenue Desk, with a lead pipeline and the customer lifecycle.",
      "A priority action list on Revenue Desk.",
      "Relationship management and renewal tracking.",
      "Tasks in Board and List views.",
      "Quotes, job sheets and campaigns.",
      "Lead CSV import.",
      "AI Review and an Approvals queue. A person confirms sensitive actions.",
      "AI Review approval controls.",
      "An entry point for AI Ops automation.",
      "Seven report views.",
      "Report CSV export.",
      "User management and permission settings.",
      "Role and invitation management.",
    ],
    calendar: [
      "Day, week and month calendar views, a board, and an Instagram grid preview.",
      "Filter by platform.",
      "Plan a period, and open a brief for one post.",
      "Drafts in Inspiration, Draft and Published. A person checks a draft before it is scheduled.",
      "A check before publishing.",
      "A media library and reports.",
      "Settings for the brand, the account, AI preferences and posting times.",
    ],
    ads: [
      "A conversational workspace, organised by space and template.",
      "The full set of conversation templates.",
      "Authorise a Google Ads account.",
      "Advertising analysis and overview alerts.",
      "Alerts that open directly into an analysis.",
      "Weekly reports, led by Google Ads, with review and publish status.",
      "A keyword-plan template.",
      "Optimisation proposals and an audit record. A person confirms a proposal before it is applied.",
      "An allow list, account assignment and a tool log.",
      "A daily limit setting.",
      "The product does not automatically create, change or publish ads, and it does not spend budget.",
    ],
    studio: [
      "Create a campaign and visual posts.",
      "Quick photo retouch.",
      "Product scene image sets.",
      "Image animation.",
      "A free-layout canvas, with layers and a timeline.",
      "Animation and music.",
      "Image and MP4 output controls.",
      "Brand settings, including brand quick-fill.",
      "Inspiration, asset and product libraries.",
      "A completed generation or export is not claimed.",
    ],
    listening: [
      "A dashboard of alerts and content opportunities.",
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
      "Reports.",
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
      "分享結果連結、透過瀏覽器另存 PDF，或保存結果。",
      "以 Google 或 magic link 登入。",
      "開啟 Fix Pack，供您的網站團隊審閱。在團隊套用之前，網站不會被改動。",
      "掃描可按行業及地區個人化。",
      "報告保留一段時間內的歷史。",
      "付費方案功能包括：AI Pulse 歷史、Share-of-Voice 提示、自訂提示、競品基準及 CSV 匯出。",
      "掃描不保證引用、排名或業務成果。",
    ],
    crm: [
      "Revenue Desk：線索 pipeline 與客戶生命週期。",
      "Revenue Desk 的優先行動清單。",
      "關係管理與續約追蹤。",
      "任務管理（Board 及 List 視圖）。",
      "報價、job sheet 與 campaign。",
      "線索 CSV 匯入。",
      "AI Review 與審批（Approvals）。敏感動作須由人確認。",
      "AI Review 的審批控制。",
      "AI Ops 自動化入口。",
      "七類報表。",
      "報表 CSV 匯出。",
      "用戶管理與權限設定。",
      "角色與邀請管理。",
    ],
    calendar: [
      "日、週、月 Calendar 視圖、Board 視圖，以及 IG Grid 預覽。",
      "按平台篩選。",
      "期間內容規劃，以及單篇 brief。",
      "草稿狀態：Inspiration、Draft、Published。排程前由人檢查草稿。",
      "發佈前檢查。",
      "媒體庫與報表。",
      "品牌、帳戶、AI 偏好及發文時間設定。",
    ],
    ads: [
      "對話式工作空間，按 space 與模板開展。",
      "完整的對話模板清單。",
      "授權 Google Ads 帳戶。",
      "廣告表現分析與總覽提示。",
      "提示可直接打開分析。",
      "每週報告以 Google Ads 為主，並顯示審閱與發布狀態。",
      "Keyword plan 模板。",
      "優化提案與稽核紀錄。提案須經人確認後才執行。",
      "白名單、帳戶指派與工具紀錄。",
      "每日上限設定。",
      "此產品不會自動建立、更改或發布廣告，亦不會動用預算。",
    ],
    studio: [
      "建立活動與圖文內容。",
      "快速相片修圖。",
      "產品場景圖片組合。",
      "圖片動畫。",
      "自由排版畫布、圖層與時間軸。",
      "動畫與音樂。",
      "圖片與 MP4 輸出控制。",
      "品牌設定，包括品牌快填。",
      "靈感庫、素材庫與產品庫。",
      "不聲稱已完成生成或匯出。",
    ],
    listening: [
      "儀表板：提醒與內容機會。",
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
      "報告。",
      "自動化工作流程。",
      "背景工作的健康狀態。",
      "會員 portal 與會員工具。",
    ],
  },
  "zh-hans": {
    title: "功能",
    geo: [
      "输入网址，即可进行免费 GEO 扫描。",
      "在互动结果中查看逐项检查，以及应优先处理的修正。",
      "分享结果链接、通过浏览器另存 PDF，或保存结果。",
      "以 Google 或 magic link 登录。",
      "开启 Fix Pack，供您的网站团队审阅。在团队应用之前，网站不会被改动。",
      "扫描可按行业及地区个性化。",
      "报告保留一段时间内的历史。",
      "付费方案功能包括：AI Pulse 历史、Share-of-Voice 提示、自定义提示、竞品基准及 CSV 导出。",
      "扫描不保证引用、排名或业务成果。",
    ],
    crm: [
      "Revenue Desk：线索 pipeline 与客户生命周期。",
      "Revenue Desk 的优先行动清单。",
      "关系管理与续约追踪。",
      "任务管理（Board 及 List 视图）。",
      "报价、job sheet 与 campaign。",
      "线索 CSV 导入。",
      "AI Review 与审批（Approvals）。敏感动作须由人确认。",
      "AI Review 的审批控制。",
      "AI Ops 自动化入口。",
      "七类报表。",
      "报表 CSV 导出。",
      "用户管理与权限设置。",
      "角色与邀请管理。",
    ],
    calendar: [
      "日、周、月 Calendar 视图、Board 视图，以及 IG Grid 预览。",
      "按平台筛选。",
      "期间内容规划，以及单篇 brief。",
      "草稿状态：Inspiration、Draft、Published。排程前由人检查草稿。",
      "发布前检查。",
      "媒体库与报表。",
      "品牌、账户、AI 偏好及发文时间设定。",
    ],
    ads: [
      "对话式工作区，按 space 与模板开展。",
      "完整的对话模板清单。",
      "授权 Google Ads 账户。",
      "广告表现分析与总览提示。",
      "提示可直接打开分析。",
      "每周报告以 Google Ads 为主，并显示审阅与发布状态。",
      "Keyword plan 模板。",
      "优化提案与稽核记录。提案须经人确认后才执行。",
      "白名单、账户指派与工具记录。",
      "每日上限设定。",
      "此产品不会自动建立、更改或发布广告，亦不会动用预算。",
    ],
    studio: [
      "建立活动与图文内容。",
      "快速相片修图。",
      "产品场景图片组合。",
      "图片动画。",
      "自由排版画布、图层与时间轴。",
      "动画与音乐。",
      "图片与 MP4 输出控制。",
      "品牌设定，包括品牌快填。",
      "灵感库、素材库与产品库。",
      "不声称已完成生成或导出。",
    ],
    listening: [
      "仪表板：提醒与内容机会。",
      "品牌表现与趋势比较。",
      "消费者主题分析。",
      "来源对话清单，供您的团队审阅。",
      "监测规则与监测状态。",
      "按期间、品牌及讨论范围筛选。",
      "历史报告归档。",
      "下一步由您的团队决定。可纳入的范围视乎权限、平台规则及已确认的连接。",
    ],
    ops: [
      "员工后台：待办与批次作业。",
      "消息与客户支持。",
      "审批流程。由人批准后才执行。",
      "报告。",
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

function insertBefore(html, marker, block, label) {
  if (html.includes(`id="${block.match(/id="([^"]+)"/)[1]}"`)) return html;
  const at = html.indexOf(marker);
  must(at >= 0, `marker missing for ${label}: ${marker.slice(0, 60)}`);
  must(html.indexOf(marker, at + 1) === -1, `marker not unique for ${label}`);
  return html.slice(0, at) + block + html.slice(at);
}

function insertInArticle(html, articleId, block, label) {
  if (html.includes(`id="product-features-${articleId === "ai-ad-copilot" ? "ads" : "calendar"}"`)) return html;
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

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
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
  process.stdout.write("t1113-features: catalog already carries the feature lists\n");
} else {
  writeFileSync(catalogPath, JSON.stringify(catalog));
  process.stdout.write("t1113-features: wrote content/v52/catalog.json\n");
}
