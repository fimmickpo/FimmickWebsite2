import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../../content/v52/catalog.json', import.meta.url);
const original = readFileSync(file, 'utf8');
const catalog = JSON.parse(original);
// The first scene breaks at the comma on phones. Other scenes use the same line at both sizes.
const captions = {
  en: { play: 'Play animation', opening: ['Data, requests, deadlines,', 'everywhere.'], preparation: 'AI prepares the work.', decision: 'Your people decide.' },
  'zh-hant': { play: '播放動畫', opening: ['資料、需求、限期，', '散落各處。'], preparation: 'AI 負責準備。', decision: '決定權在您的團隊。' },
  'zh-hans': { play: '播放动画', opening: ['资料、需求、限期，', '散落各处。'], preparation: 'AI 负责准备。', decision: '决定权在您的团队。' },
};
for (const [locale, text] of Object.entries(captions)) {
  const home = locale === 'zh-hans' ? catalog.hans.home : catalog.pages.home[locale];
  home.heroCaptions = text;
}
const updated = JSON.stringify(catalog) + (original.endsWith('\n') ? '\n' : '');
if (original !== updated) {
  if (process.argv.includes('--check')) throw new Error('Home hero captions differ from the approved catalog values');
  writeFileSync(file, updated);
}
