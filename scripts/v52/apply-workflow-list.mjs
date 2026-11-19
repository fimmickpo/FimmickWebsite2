import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../../content/v52/catalog.json', import.meta.url);
const original = readFileSync(file, 'utf8');
const catalog = JSON.parse(original);
const product = catalog.pages['products/aip'];
for (const doc of [product.en, product['zh-hant'], catalog.hans['products/aip']]) {
  let found = 0;
  doc.main = doc.main.replace(/<(ol|ul) class="(steps|bul)(?: workflow-steps)?">(?=<li(?: class="step")?><strong>(?:Research\.|資料研究。|资料研究。)<\/strong>)/g, (_, tag, list) => {
    found++;
    return `<${tag} class="${list} workflow-steps">`;
  });
  if (found !== 1) throw new Error(`Expected one research, draft and review list in ${doc.title}, found ${found}`);
}
const updated = JSON.stringify(catalog) + (original.endsWith('\n') ? '\n' : '');
if (updated !== original) {
  if (process.argv.includes('--check')) throw new Error('Workflow list presentation is stale');
  writeFileSync(file, updated);
}
