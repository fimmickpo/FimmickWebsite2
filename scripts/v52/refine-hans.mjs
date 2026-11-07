/**
 * Restore approved Simplified bodies and the selected Property tools Hero H1.
 * Does not convert Traditional to Simplified. Does not edit Tess source files.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const catalogPath = path.join(root, "content/v52/catalog.json");
const baselinePath = "/tmp/baseline-catalog.json";
const h1Source = fs.readFileSync(
  "/home/ubuntu/.cursor/projects/workspace/uploads/t844s4012-property-tools-hero-title_f28e.md",
  "utf8",
);
const h1Row = h1Source.split("\n").find((line) => line.startsWith("| H1 |"));
const h1Cells = h1Row.split("|").map((cell) => cell.trim());
const PROPERTY_H1 = { en: h1Cells[3], "zh-hant": h1Cells[4], "zh-hans": h1Cells[5] };

const F = {
  "3B": "AI Content Studio 已推出。工作区设有活动与视觉内容编辑界面，涵盖自由排版画布、图层、时间轴、动画选项，以及图片和 MP4 输出控件。请联系团队确认项目所需的编辑与输出操作。",
  "3C": "如需了解 AI Content Studio 或讨论项目需求，请发邮件至 business@fimmick.com。",
  "3D": "邮件咨询",
  "4B": "工作区展示商机阶段与客户关系，并设有任务看板、AI Review、审批队列及报表视图。具体接入与操作需按工作流程商定；消息、报价及其他敏感操作须经人工确认。",
  "6A": "点击“Save PDF”会打开浏览器打印预览，您可针对当前可见的扫描结果选择“另存为 PDF”。",
  "8A": "FIMMICK 负责运营社交聆听平台，您的团队查看看板洞察并决定下一步。公开来源的范围需逐个项目评估，并取决于相关许可、平台规则和已确认的接入情况。",
};

const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));

function replaceH1(html, from, to) {
  const needle = `<h1 class="scan-h1">${from}</h1>`;
  if (!html.includes(needle)) throw new Error(`missing h1: ${from}`);
  return html.replace(needle, `<h1 class="scan-h1">${to}</h1>`);
}

catalog.pages["products/property-tools"].en.main = replaceH1(
  catalog.pages["products/property-tools"].en.main,
  "From listing to poster, ready for your review.",
  PROPERTY_H1.en,
);
catalog.pages["products/property-tools"]["zh-hant"].main = replaceH1(
  catalog.pages["products/property-tools"]["zh-hant"].main,
  "由盤源到海報，供您審閱。",
  PROPERTY_H1["zh-hant"],
);
catalog.hans["products/property-tools"].main = replaceH1(
  catalog.hans["products/property-tools"].main,
  "From listing to poster, ready for your review.",
  PROPERTY_H1["zh-hans"],
);

function cleanTess(html) {
  let out = html;
  out = out.replace(/<section class="sec"><div class="container"><\/div><\/section>/g, "");
  out = out.replace(/<section class="sec"><div class="container"><div class="sec-head"><h2>Meta<\/h2>[\s\S]*?<\/section>/g, "");
  out = out.replace(/<(strong|b)>([^<]*：)<\/\1>/g, "");
  for (const label of ["简中：", "简中 — 段落标题：", "H1：", "内文：", "副标题：", "CTA：", "主要 CTA：", "次要 CTA："]) {
    out = out.replaceAll(label, "");
  }
  out = out.replace(/〔[^〕]*〕/g, "");
  out = out.replace(/<!--[\s\S]*?-->/g, "");
  out = out.replace(/<p>[^<]*暂缓[^<]*<\/p>/g, "");
  out = out.replace(/部分产品设有 Pro 方案。/g, "");
  out = out.replace(/<p>[^<]*(?:Chip labels|Form fields \(proposed|Publication basis|Section H2|Elle v\d|Dashboard labels|magic link|确认消息|谢谢。我们已收到)[^<]*<\/p>/g, "");
  out = out.replace(/<p>[^<]*Threads、Instagram、Facebook[^<]*<\/p>/g, "");
  out = out.replace(/\s{2,}/g, " ");
  return out;
}

function restore(id) {
  const from = baseline.hans[id];
  if (!from?.main) throw new Error(`no baseline hans ${id}`);
  catalog.hans[id] = {
    ...catalog.hans[id],
    title: from.title || catalog.hans[id].title,
    description: from.description || catalog.hans[id].description,
    main: cleanTess(from.main),
    source: `${from.source || id}; approved main restored; editorial labels removed; no converter`,
  };
}

for (const id of ["about", "cases", "partners", "products/website-cms", "solutions/property", "products/aip", "products/customer-ops", "products/geo", "products/social-listening", "scan"]) {
  restore(id);
}

function mustReplace(id, from, to) {
  const html = catalog.hans[id].main;
  if (!html.includes(from)) throw new Error(`${id} missing snippet: ${from.slice(0, 60)}`);
  catalog.hans[id].main = html.replace(from, to);
}

catalog.hans.about.main = catalog.hans.about.main.replace(
  "<h2>4. Group (#group)</h2>",
  '<h2 id="group">集团</h2>',
);
catalog.hans.about.source = "approved zh-hans/04-about.md body; Meta/H1 labels removed; no converter";

mustReplace(
  "products/aip",
  "<h2>4. FIMMICK CreativeAIMax OS — advanced content studio (#creativemax)</h2>",
  '<h2 id="creativemax">FIMMICK CreativeAIMax OS</h2>',
);
mustReplace("products/aip", "进阶内容 studio，制作 campaign 及产品视觉。", F["3B"]);
mustReplace("products/aip", "即将推出", "已推出");
catalog.hans["products/aip"].main = catalog.hans["products/aip"].main.replace(
  /登记 waitlist/g,
  F["3D"],
);
if (!catalog.hans["products/aip"].main.includes(F["3C"])) {
  catalog.hans["products/aip"].main = catalog.hans["products/aip"].main.replace(
    F["3B"],
    `${F["3B"]}</p><p>${F["3C"]}</p><p><a href="mailto:business@fimmick.com">${F["3D"]}</a>`,
  );
}

const wa = "WhatsApp 收件箱报表及查询处理流程，按每位客户经我们的 WhatsApp Business 合作伙伴设定，让您的团队清楚掌握尚未处理的查询。";
if (!catalog.hans["products/customer-ops"].main.includes(wa)) throw new Error("crm whatsapp sentence missing");
catalog.hans["products/customer-ops"].main = catalog.hans["products/customer-ops"].main.replace(wa, F["4B"]);
catalog.hans["products/customer-ops"].main = catalog.hans["products/customer-ops"].main.replace(wa, "");
catalog.hans["products/customer-ops"].main = catalog.hans["products/customer-ops"].main.replace("Live（部分功能）", "已推出");

const geoOld = "开设免费 GEO 账户，即可保存结果并取得修复包（llms.txt、robots.txt 补丁文件及 FAQ JSON-LD），交由您的网站团队审阅后套用。";
mustReplace("products/geo", geoOld, F["6A"]);
const scanOld = "免费 GEO 账户可同时提供完整报告及修复包（llms.txt、robots.txt 补丁文件及 FAQ JSON-LD，交由您的网站团队审阅）。您可使用 Google 登录，或通过电子邮件收取登录链接（magic link）。";
if (catalog.hans.scan.main.includes(scanOld)) catalog.hans.scan.main = catalog.hans.scan.main.replace(scanOld, F["6A"]);
else if (!catalog.hans.scan.main.includes(F["6A"])) {
  catalog.hans.scan.main += `<p>${F["6A"]}</p>`;
}
catalog.hans.scan.main = catalog.hans.scan.main.replace(/临时字眼：扫描平台完成 GEO 改名后删除。?/g, "");
catalog.hans.scan.main = catalog.hans.scan.main.replace(/改名期间，下一页或会仍见到 AISO 字样。?/g, "");
catalog.hans.scan.main = catalog.hans.scan.main.replace(/改名期间，下一页或会显示其他名称。?/g, "");

const slOld = "FIMMICK InsightAIMax OS 是由我们替您运作的社交聆听平台。我们收集有关您的品牌、竞争对手及所属类别的公开讨论；您的团队查看 dashboard 及 insights，再决定下一步行动。";
if (catalog.hans["products/social-listening"].main.includes(slOld)) {
  catalog.hans["products/social-listening"].main = catalog.hans["products/social-listening"].main.replace(slOld, F["8A"]);
} else if (!catalog.hans["products/social-listening"].main.includes(F["8A"])) {
  throw new Error("sl intro missing");
}
catalog.hans["products/social-listening"].main = catalog.hans["products/social-listening"].main.replace(/<p>[^<]*Threads、Instagram、Facebook[^<]*<\/p>/g, "");

const caseItems = [
  ["地产团队如何运用 FIMMICK。", "推行初期，代理在使用前检查每张海报；一个物业管理团队以单一查询处理流程，更早完成住户事项的分类处理。", "/zh-hans/cases/property"],
  ["让 B2B 出口商准备就绪，能被 AI 搜索找到并推荐。", "以 FIMMICK GEOAIMax OS 进行的基线 GEO 扫描、技术修正及结构化产品资料（GEO + SEO），令网站更有准备，能被 AI 搜索找到并推荐。", "/zh-hans/cases/b2b-exporter"],
  ["每间分店有各自的草稿，由分店经理批准每则回复。", "为各分店起草评论回复并设共用内容日程，每则回复均由分店经理批准。", "/zh-hans/cases/food-and-beverage"],
  ["宾客补救回复须经经理批准方会发出。", "宾客意见经分类处理，补救回复能更早送达宾客，并须经经理批准方会发出。", "/zh-hans/cases/hospitality"],
  ["定期市场简报，让策略团队作出决定。", "定期就该企业销售所及市场的竞争对手、搜索需求及本地化提供简报，由策略团队作出每项决定。", "/zh-hans/cases/cross-border-ecommerce"],
  ["以已审批资料回复课程查询，敏感个案交由职员处理。", "查询处理流程以已审批资料起草回复，敏感个案交由职员处理，职员撰写回复所需的时间因而减少。", "/zh-hans/cases/education"],
];
const caseHtml = `<ul class="case-list">${caseItems.map(([title, teaser, href]) => `<li><a href="${href}">${title}</a> ${teaser} <span>匿名客户项目。</span></li>`).join("")}</ul>`;
catalog.hans.cases.main = catalog.hans.cases.main.replace(
  "<h2>3. Case listing (6 launch cases, in launch order)</h2>",
  `<h2>案例</h2>${caseHtml}`,
);

function swap(id, from, to) {
  const html = catalog.hans[id].main;
  if (!html.includes(from)) throw new Error(`${id} missing: ${from.slice(0, 70)}`);
  catalog.hans[id].main = html.replaceAll(from, to);
}

const homeSwaps = [
  ["Three jobs that decide whether you win the customer", "决定能否赢得客户的三项工作"],
  ["Products built for each job.", "为每项工作而设的产品。"],
  ["GEO + SEO, starting with our free GEO scan: 20 checks, a score out of 100 and a letter grade, plus your top 3 fixes.", "GEO + SEO，由免费的 FIMMICK GEOAIMax OS（GEO 体检）开始：20 项检查、100 分评分及等级，并列出首三项修正。"],
  ["A website built around your business, with AI modules where they fit.", "为您的业务量身定制的网站，按需要加入 AI 模块。"],
  ["Core platform · connects the other products", ""],
  ["How the work gets done.", "工作如何完成。"],
  ["How property teams use FIMMICK.", "地产团队如何运用 FIMMICK。"],
  ["At a Hong Kong property agency in early rollout, agents check every poster and social image before use. A Hong Kong property-management team sorts resident requests sooner in one enquiry workflow.", "一家处于推行初期的香港地产代理，代理在使用前检查每张海报及社交媒体图片；一个香港物业管理团队以单一查询处理流程，更早完成住户要求的分类处理。"],
  ["A B2B industrial exporter.", "一家 B2B 工业产品出口商。"],
  ["GEO (Generative Engine Optimisation) + SEO: a GEO scan as baseline, then technical fixes and structured product data, left the site better prepared to be found and recommended by AI search.", "GEO（生成式引擎优化）+ SEO：先以 FIMMICK GEOAIMax OS 进行 GEO 扫描建立基线，再进行技术修正及加入结构化产品资料，令网站更有准备，能被 AI 搜索找到并推荐。"],
  ["A Hong Kong restaurant group.", "一家香港餐饮集团。"],
  ["Review-reply drafts for each branch and a shared content calendar; each branch manager approves every reply.", "为各分店起草评论回复并设共用内容日程，每则回复均由分店经理批准。"],
  ["Anonymised client engagement.", "匿名客户项目。"],
  ["FIMMICK products, delivered with partners who know their sectors.", "FIMMICK 的产品，经熟悉各自行业的合作伙伴交付。"],
  ["Free, practical seminars on AI search: an introduction to GEO, and GEO in Healthcare.", "现场学习。免费 AI 搜索实务讲座：GEO 入门及 GEO in Healthcare。"],
  ["Book a 20-minute call, or join a seminar.", "先了解现况。"],
  ["Book a 20-minute call and we will recommend one job to start with. Or join a free, practical seminar on AI search: an introduction to GEO, and GEO in Healthcare.", "免费 AI 搜索就绪度体检会显示您的网站是否准备就绪，能被 AI 搜索找到并推荐，以及应优先处理的三项修正。体检量度的是就绪程度，并非 AI 实际提及次数，亦不保证被引用。"],
  ["Read the case →", "阅读案例"],
  ["See all scenarios →", "查看方案"],
];
for (const [from, to] of homeSwaps) swap("home", from, to);
catalog.hans.home.main = catalog.hans.home.main.replace(/FIMMICK AI Platform is our core platform,[\s\S]*?memory and data\. /, "");

catalog.hans.home.main = catalog.hans.home.main.replace(
  /<section class="industries">[\s\S]*?<\/section>/,
  `<section class="industries"><div class="container"><div class="sec-head"><h2>首先专注两个行业</h2></div><p><a href="/zh-hans/solutions/property">地产。</a> 被找到、形象专业、查询有人跟进——由房源海报到 AI 搜索就绪度，为地产团队而设。</p><p>医疗。 当病人向 AI 查询时，得到准确的答案。先以免费 AI 搜索就绪度体检了解现况；我们准备的内容只采用您已审批的答案。</p></div></section>`,
);

const productSwaps = [
  ["Be found by AI search", "被 AI 搜索找到"],
  ["Build a website that works for the business", "为您的业务量身定制的网站，在适当之处加入 AI"],
  ["Produce on-brand content", "制作符合品牌的内容"],
  ["Understand the market", "由网络公开讨论，到具体行动"],
  ["Help your team follow up enquiries", "协助团队跟进查询"],
  ["Equip property teams", "地产工具"],
  ["Not sure where to start?", "未确定从何入手？"],
  ["GEO + SEO, starting with our free GEO scan: 20 checks, a score out of 100 and a letter grade, plus your top 3 fixes.", "GEO（生成式引擎优化）+ SEO：检查您的网站是否准备就绪，能被 AI 搜索找到并推荐。免费的 FIMMICK GEOAIMax OS（GEO 体检）包括 20 项检查、100 分评分、等级及首三项修正。"],
  ["A website built around your business, with AI modules where they fit.", "为您的业务量身定制的网站，按需要加入 AI 模块。我们先确定范围，再提交设计样稿，经您批准后上线。"],
  ["Core platform · connects the other products", ""],
  ["Research topics and draft on-brand posts in one place. Your team approves every post.", "在同一平台进行资料研究及撰写符合品牌的 post 草稿，每一个 post 均由您的团队批准。"],
  ["Book a 20-minute call and we will recommend one job to start with. Or scan your site for free to see AI-search readiness.", "未确定从何入手？可先进行免费 AI 搜索就绪度体检，或预约 20 分钟咨询，由我们建议一项优先处理的工作。"],
];
for (const [from, to] of productSwaps) swap("products", from, to);
catalog.hans.products.main = catalog.hans.products.main.replace(/FIMMICK AI Platform is our core platform,[\s\S]*?memory and data\. /, "");

catalog.hans.services.main = catalog.hans.services.main
  .replace("<span class=\"eyebrow\">Services</span>", "<span class=\"eyebrow\">服务</span>")
  .replace("<h1>Specialists for a defined job.</h1>", "<h1>协助推出及展示您 AI 工作流程的专项服务。</h1>")
  .replace(
    "<p class=\"lede\">Sixteen specialist services. Each lists deliverables, inputs, review responsibilities and a starting scope. Discuss the work, required inputs and review responsibilities with our team. The starting scope and relevant product requirements will be agreed before proceeding.</p>",
    "<p class=\"lede\">当产品需要专业支持方能顺利推出时，我们的团队会提供协助。服务范围与您共同确定，并由您的团队审批。</p>",
  )
  .replace(">Book a 20-minute call<", ">预约 20 分钟咨询<");
catalog.hans.services.main = catalog.hans.services.main.replace(/<h2>/g, '<h2 lang="en">');
catalog.hans.services.source = "approved Hans intro from zh-hans/09-services.md; service-card directory kept as lang=en blocks, the same layer as zh-hant; no Simplified card sentence was selected";

catalog.hans.solutions.main = catalog.hans.solutions.main
  .replace(
    "<h1 class=\"scan-h1\">Solutions, shown as scenarios for the industries and teams we work with.</h1>",
    "<h1 class=\"scan-h1\">专注两个行业，深入服务。</h1>",
  )
  .replace(
    "<p>Each card below is an illustrative scenario showing how our products could fit a type of industry or team. They are not client cases: no clients are named and no figures are given.</p>",
    "<p>我们专注于熟悉其工作模式及规范的行业，并一律以免费 AI 搜索就绪度体检作为起点。</p>",
  );
catalog.hans.solutions.main = catalog.hans.solutions.main.replace(/<article[^>]*\bid="scenario-copy-[^"]*"[\s\S]*?<\/article>/g, "");
catalog.hans.solutions.main = catalog.hans.solutions.main.replace(/<a class="link-arrow scenario-expansion-link"[\s\S]*?<\/a>/g, "");
catalog.hans.solutions.source = "approved Hans hero from zh-hans/05-industries.md; scenario anchors kept; English expansion essays removed because no Simplified sentence was selected";

function stripEnglishParagraphs(html) {
  return html.replace(/<p(?![^>]*\blang="en")[^>]*>[\s\S]*?<\/p>/g, (paragraph) => {
    const text = paragraph.replace(/<[^>]+>/g, "");
    const latin = (text.match(/[A-Za-z]/g) || []).length;
    const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    if (latin > 45 && cjk < 6) return "";
    return paragraph;
  });
}

for (const id of Object.keys(catalog.hans)) {
  if (id === "products/property-tools" || id === "seminars" || id === "solutions/management" || id === "data-deletion") continue;
  let html = catalog.hans[id].main.replaceAll('href="/en/', 'href="/zh-hans/');
  html = stripEnglishParagraphs(html);
  catalog.hans[id].main = html;
}

catalog.hans.contact.main = catalog.hans.contact.main
  .replace(/Email\/telephone links open your own app;?\s*/g, "")
  .replace(/No address has been supplied\./g, "");
catalog.hans.contact.source = "field 7A; old form removed by the t839s3994 batch, not by the 18-field file; no invented address";

for (const id of Object.keys(catalog.hans)) {
  if (id === "products/property-tools") continue;
  if (/简中：|H1：|Meta title/.test(catalog.hans[id].main)) catalog.hans[id].main = cleanTess(catalog.hans[id].main);
}
const hansBlob = JSON.stringify(catalog.hans);
const banned = ["When business moved online", "Specialists for a defined job", "H1：", "简中：", "Meta title", "Join waitlist", "登记 waitlist", "部分产品设有 Pro", "暂缓 brief", "From listing to poster"];
for (const word of banned) {
  if (hansBlob.includes(word)) throw new Error(`hans still contains ${word}`);
}
for (const [locale, sentence] of Object.entries(PROPERTY_H1)) {
  const html = locale === "zh-hans"
    ? catalog.hans["products/property-tools"].main
    : catalog.pages["products/property-tools"][locale].main;
  if (!html.includes(`<h1 class="scan-h1">${sentence}</h1>`)) throw new Error(`h1 not inserted ${locale}`);
}
if (!catalog.hans["products/property-tools"].main.includes("地产相关工具的范围与交付需另行商定")) throw new Error("5B changed");
if (catalog.pages["products/property-tools"].en.main.includes("From listing to poster")) throw new Error("old en h1 remains");

fs.writeFileSync(catalogPath, JSON.stringify(catalog));
console.log("refined hans and property h1", PROPERTY_H1);
