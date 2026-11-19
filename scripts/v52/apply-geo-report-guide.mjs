import { readFileSync, writeFileSync } from 'node:fs';

// Product owner source: https://aiso-kappa.vercel.app/en/sample-report and /en/methodology.
const guide = {
  en: {
    title: 'How to read your readiness report',
    checks: 'Start with the top three fixes. Open each check to see whether it passed, needs work, failed or could not be checked. For example, check whether a crawler can read your service details in the page HTML.',
    comparison: 'After your team makes a change, run the scan again. Compare scores from scans collected the same way. A change in collection method can affect the score even when the site stays the same.',
    link: 'Explore the sample report',
    language: 'en',
  },
  'zh-hant': {
    title: '如何閱讀網站就緒度報告',
    checks: '先看首三項修正建議，再逐項查看哪些檢查已通過、需要改善、未通過或未能檢查。例如，您可以核對爬蟲能否從網頁的 HTML 讀取服務詳情。',
    comparison: '團隊完成修改後，可再次掃描。比較分數時，應選擇採集方式相同的兩次掃描。即使網站內容相同，採集方式改變也可能影響分數。',
    link: '查看範例報告',
    language: 'zh-HK',
  },
  'zh-hans': {
    title: '如何阅读网站就绪度报告',
    checks: '先看前三项修正建议，再逐项查看哪些检查已通过、需要改进、未通过或未能检查。例如，您可以核对爬虫能否从网页的 HTML 中读取服务详情。',
    comparison: '团队完成修改后，可以再次扫描。比较分数时，应选择采集方式相同的两次扫描。即使网站内容相同，采集方式改变也可能影响分数。',
    link: '查看繁体中文示例报告',
    language: 'zh-HK',
  },
};

const file = new URL('../../content/v52/catalog.json', import.meta.url);
const original = readFileSync(file, 'utf8');
const catalog = JSON.parse(original);
for (const [locale, copy] of Object.entries(guide)) {
  const doc = locale === 'zh-hans' ? catalog.hans['products/geo'] : catalog.pages['products/geo'][locale];
  if (doc.main.split('<section class="final">').length !== 2) throw Error(`Unexpected GEO section structure in ${locale}`);
  doc.reportGuide = `<section class="prod-sec" id="geo-sample-report"><div class="container"><h2>${copy.title}</h2><p>${copy.checks}</p><p>${copy.comparison}</p><a class="link-arrow" href="https://aiso-kappa.vercel.app/${copy.language}/sample-report" hreflang="${copy.language}">${copy.link}</a></div></section>`;
}
const expected = JSON.stringify(catalog) + '\n';
if (process.argv.includes('--check')) {
  if (expected !== original) throw Error('GEO report guidance differs from its source copy');
} else if (expected !== original) {
  writeFileSync(file, expected);
}
