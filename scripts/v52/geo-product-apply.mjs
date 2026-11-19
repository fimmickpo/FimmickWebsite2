// Apply the verified GEO product snapshot. Evidence: docs/redesign/content-sync/geo.json.
// Run with --check to detect drift without writing any files.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const check = process.argv.includes('--check');
const outputs = new Map();
function input(path) { return readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'); }
function update(path, changes) {
  let text = input(path);
  for (const [before, after] of changes) {
    if (text.includes(after) && !text.includes(before)) continue;
    if (text.split(before).length !== 2 || text.includes(after)) throw Error(`Unexpected source in ${path}: ${before}`);
    text = text.replace(before, () => after);
  }
  outputs.set(path, text);
}

update('content/products.ts', [
  ['Availability is "discuss": public release status was not verified for this', 'Except for the verified GEO scan, availability is "discuss" for this'],
  ['en: "and improvements", zh: "檢視與改善"', 'en: "AI search readiness", zh: "AI 搜尋就緒程度"'],
  ['en: "Defined AI-search review and improvements", zh: "具明確範圍的 AI 搜尋檢視與改善"', 'en: "Check your website’s AI search readiness", zh: "檢查網站的 AI 搜尋就緒程度"'],
  ['solution: "market-intelligence",\n    availability: "discuss",\n    exampleMode: "illustrative-sample",\n    summary: {\n      en: "Records how named AI assistants answer questions about your category, and prioritises page improvements.",\n      zh: "記錄指定 AI 助手如何回答關於你品類的問題，並排列頁面改善的優先次序。"', 'solution: "market-intelligence",\n    availability: "available",\n    exampleMode: "illustrative-sample",\n    summary: {\n      en: "Scan a website to see what AI search tools can read, inspect the evidence and choose the first fixes.",\n      zh: "掃描網站，了解 AI 搜尋工具可讀取哪些內容，查看證據並選定首批修正項目。"'],
  ['Marketing, SEO and web teams who want to know how their brand appears when people ask AI for recommendations.', 'Marketing, SEO and web teams deciding which pages and site files to improve first.'],
  ['想知道顧客向 AI 查詢推薦時品牌如何出現的市場推廣、SEO 及網站團隊。','需要決定優先改善哪些網頁和網站檔案的市場推廣、SEO 及網站團隊。'],
  ['["Maintain a defined question set", "Record answers from named assistants on a date", "Compare mentions and cited sources", "Prioritise page and content improvements"]', '["Scan a public URL", "Inspect individual checks and evidence coverage", "Review proposed fixes", "Compare scans collected with the same method"]'],
  ['["維護一組既定問題", "按日期記錄指定 AI 助手的答案", "比較品牌被提及情況及引用來源", "排列頁面及內容改善的優先次序"]','["掃描公開網址", "查看逐項檢查及證據覆蓋範圍", "審閱修正建議", "比較以相同方式採集的掃描結果"]'],
  ['["Access to the AI assistants in scope", "An agreed question set and markets", "Ability to update your own web pages"]','["A public website URL", "A free account to save a scan", "A web team to review and apply changes"]'],
  ['["可使用範圍內的 AI 助手", "已確認的問題組合及市場", "可更新自家網頁"]','["公開的網站網址", "用於儲存掃描的免費帳戶", "負責審閱及套用修正的網站團隊"]'],
  ['A dated AI-search review and a prioritised improvement list.', 'A readiness report with evidence coverage and your top three fixes.'],
  ['註明日期的 AI 搜尋檢視及優先改善清單。', '列明證據覆蓋範圍及首三項修正的就緒度報告。'],
  ['{ title: { en: "Question set", zh: "問題組合" }, copy: { en: "Define the questions buyers actually ask.", zh: "界定買家真正會問的問題。" } }','{ title: { en: "Scan", zh: "掃描" }, copy: { en: "Enter the public URL to check.", zh: "輸入要檢查的公開網址。" } }'],
  ['{ title: { en: "Answer capture", zh: "記錄答案" }, copy: { en: "Record answers from named assistants on a date.", zh: "按日期記錄指定 AI 助手的答案。" } }','{ title: { en: "Read the evidence", zh: "查看證據" }, copy: { en: "Open the individual findings and check what the scan could verify.", zh: "查看逐項結果，了解掃描能核實哪些內容。" } }'],
  ['{ title: { en: "Gap analysis", zh: "差距分析" }, copy: { en: "AI compares answers with your approved facts and pages.", zh: "AI 比較答案與你的已確認資料及頁面。" } }','{ title: { en: "Review fixes", zh: "審閱建議" }, copy: { en: "Your team decides which proposals to apply.", zh: "由你的團隊決定採用哪些修正建議。" } }'],
  ['{ title: { en: "Prioritise", zh: "排序" }, copy: { en: "A specialist decides which improvements to make first.", zh: "由專家決定先處理哪些改善。" } }','{ title: { en: "Re-scan", zh: "再次掃描" }, copy: { en: "Compare the next report with a scan collected the same way.", zh: "將下一份報告與採集方式相同的掃描比較。" } }'],
  ['GEO reviews AI-assistant answers for defined questions. It does not measure social conversation, and it cannot promise how an assistant will answer.', 'The free scan checks website readiness. In the paid workspace, Pulse samples answers to selected prompts. Each observation depends on the prompt, platform and date.'],
  ['GEO 檢視 AI 助手就既定問題的答案，不量度社交討論，亦不能保證 AI 助手的回答方式。','免費體檢檢查網站就緒程度。付費工作區的 Pulse 會就選定問題抽樣記錄答案。每次觀察均取決於問題、平台及日期。'],
]);
update('content/solutions.ts', [
  ['GEO checks how AI assistants answer a defined set of questions.', 'The GEO scan checks website readiness. Pulse samples answers to selected questions.'],
  ['GEO 檢查 AI 助手如何回答一組已界定的問題。', 'GEO 體檢檢查網站就緒程度。Pulse 會就選定問題抽樣記錄答案。'],
]);
update('content/platform-pages.ts', [
  ['"Confidence is stated; conclusions are validated by people"','"Readiness findings and sampled AI answers are reported separately", "People validate conclusions"'],
  ['"列明可信程度，結論由人核實"','"分開報告就緒度結果與抽樣記錄的 AI 答案", "由人核實結論"'],
]);

const details = {
  en: {
    heading: 'Choose a scan plan',
    intro: 'Run your first scan free. Create a free account to save the result. Your team can review a proposed llms.txt file, robots.txt changes and FAQ structured data before publishing.',
    plans: ['Basic covers one brand and three scans per month.', 'Pro covers up to three brands, with fair-use on-demand scans and agency-branded client reports.', 'Enterprise covers up to ten brands and adds CSV export.'],
    report: 'Open the sample report', pricing: 'Compare plans and prices',
    caption: 'The product team created this example to show the report format. The brand, score and recommendations are fictional.',
    logoAlt: 'Fimmick product wordmark with a blue lightning bolt', imageAlt: 'Example Brand report with a synthetic-data label above the score summary',
    brandedReports: 'Agency-branded client reports are included on Pro and Enterprise.',
  },
  'zh-hant': {
    heading: '選擇掃描方案',
    intro: '首次掃描免費。開設免費帳戶即可儲存結果。發布前，您的團隊可先審閱建議的 llms.txt 檔案、robots.txt 修訂及常見問題結構化資料。',
    plans: ['基本版支援一個品牌，每月可掃描三次。','專業版支援最多三個品牌，提供合理使用範圍內的按需掃描，亦可製作帶有代理商品牌標誌的客戶報告。','企業版支援最多十個品牌，並可匯出 CSV 檔案。'],
    report: '查看示範報告', pricing: '比較方案及價格',
    caption: '產品團隊以虛構品牌、分數及建議示範報告格式。',
    logoAlt: 'Fimmick 產品字標及藍色閃電圖案', imageAlt: '示範品牌報告，分數摘要上方標示資料屬虛構',
    brandedReports: '專業版及企業版可製作帶有代理商品牌標誌的客戶報告。',
  },
  'zh-hans': {
    heading: '选择扫描方案',
    intro: '首次扫描免费。创建免费账户即可保存结果。发布前，您的团队可以先审核建议的 llms.txt 文件、robots.txt 修改和常见问题结构化数据。',
    plans: ['基础版支持一个品牌，每月可扫描三次。','专业版支持最多三个品牌，提供合理使用范围内的按需扫描，也可以生成带有代理商品牌标志的客户报告。','企业版支持最多十个品牌，并可导出 CSV 文件。'],
    report: '查看示范报告（繁体中文）', pricing: '比较方案和价格（繁体中文）',
    caption: '产品团队用虚构的品牌、分数和建议展示报告格式。图中为繁体中文版。',
    logoAlt: 'Fimmick 产品字标和蓝色闪电图案', imageAlt: '繁体中文示范品牌报告，分数摘要上方标明数据为虚构',
    brandedReports: '专业版和企业版可以生成带有代理商品牌标志的客户报告。',
  },
};
const path = 'content/v52/catalog.json';
const catalog = JSON.parse(input(path));
for (const [locale, copy] of Object.entries(details)) {
  const doc = locale === 'zh-hans' ? catalog.hans['products/geo'] : catalog.pages['products/geo'][locale];
  doc.geoDetails = copy;
}
outputs.set(path, JSON.stringify(catalog) + '\n');
for (const [path, expected] of outputs) {
  if (input(path) === expected) continue;
  if (check) throw Error(`Run geo-product-apply.mjs to refresh ${path}`);
  writeFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), expected);
}
