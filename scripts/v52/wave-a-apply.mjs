// Willy t1108s5072: apply Wave A items 1–4 locally; excludes held, rejected,
// legal and other out-of-scope copy, rendered metadata and checker baselines.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const base = join(dirname(fileURLToPath(import.meta.url)), 'wave-a');
const catalogPath = resolve('content/v52/catalog.json');
const check = process.argv.slice(2).includes('--check');
if (process.argv.slice(2).some(x => x !== '--check')) throw Error('Unknown argument');
const read = p => readFileSync(join(base, p), 'utf8');
const html = p => { const s = read(p); if (!s.endsWith('\n')) throw Error(`Missing trailing newline: ${p}`); return s.slice(0, -1); };
const rows = JSON.parse(read('delta-rows.json')).rows;
const fields = JSON.parse(read('01-zh-hans-titles-meta/proposed-fields.json'));
const original = readFileSync(catalogPath, 'utf8');
const catalog = JSON.parse(original);
const ledger = [];
const log = (row, status, key, count) => ledger.push({ id: row.id, status, key, match_count: count });
const fail = (id, message) => { throw Error(`${id}: ${message}`); };
const count = (s, sub) => s.split(sub).length - 1;
const target = key => { const parts = key.split('.'); let parent = catalog; for (const part of parts.slice(0, -1)) { parent = parent?.[part]; if (!parent) throw Error(`Missing target ${key}`); } return [parent, parts.at(-1)]; };
const item4 = rows.filter(r => r.item === 4).sort((a, b) => b.find.length - a.find.length);
const covered = new Set(['WA-04-111', 'WA-04-113']);
// None of the approved rows contains its find in its replacement; reject a
// changed data set rather than misclassifying such a row on a second run.
for (const r of item4) if (r.replace.includes(r.find)) fail(r.id, 'replacement contains find; explicit handling required');
const finalMain = (key, value) => {
  for (const r of item4.filter(r => r.key === key && !covered.has(r.id))) {
    const n = count(value, r.find); if (n) value = value.split(r.find).join(r.replace);
  }
  return value;
};
for (const r of rows.filter(r => r.item === 3)) {
  const [obj, prop] = target(r.key); const id = r.key.slice(5, -5).replaceAll('/', '__');
  const before = html(`03-zh-hans-br-markup/${id}/current.html`);
  const after = html(`03-zh-hans-br-markup/${id}/proposed.html`);
  if (obj[prop] === before) { obj[prop] = after; log(r, 'applied', r.key, 1); }
  else if (obj[prop] === after || obj[prop] === finalMain(r.key, after)) log(r, 'already-applied', r.key, 0);
  else fail(r.id, 'current main differs from both approved states');
}
const titles = new Map();
for (const line of read('02-service-detail-mains/titles.md').split('\n')) {
  const parts = line.split('|').map(x => x.trim());
  if (parts[2] === 'zh-hans') { if (parts[3] !== parts[4]) throw Error(`Title mismatch ${parts[1]}`); titles.set(parts[1], parts[3]); }
}
if (titles.size !== 10) throw Error(`Expected 10 titles, got ${titles.size}`);
for (const [slug, title] of titles) {
  const key = `services/${slug}`;
  for (const locale of ['en', 'zh-hant', 'zh-hans']) {
    const r = rows.find(x => x.item === 2 && x.key === `${key} ${locale} main`);
    const value = html(`02-service-detail-mains/${slug}/${locale}.html`);
    const obj = locale === 'zh-hans' ? catalog.hans[key] : catalog.pages[key]?.[locale];
    if (locale === 'zh-hans' && !obj) { catalog.hans[key] = { title, description: title, main: value, source: 'Wave A item 2 (Tess draft, Fiona QC PASS; Willy t1108s5072)' }; log(r, 'applied', `hans.${key}.main`, 1); }
    else if (!obj) fail(r.id, 'missing document');
    else if (obj.main === '' && locale !== 'zh-hans') { obj.main = value; log(r, 'applied', `pages.${key}.${locale}.main`, 1); }
    else if (obj.main === value) log(r, 'already-applied', locale === 'zh-hans' ? `hans.${key}.main` : `pages.${key}.${locale}.main`, 0);
    else fail(r.id, 'main differs from approved states');
  }
  const r = rows.find(x => x.item === 2 && x.key === `${key} zh-hans title+description (NEW)`);
  const doc = catalog.hans[key]; if (doc.title !== title || doc.description !== title) fail(r.id, 'title or description differs');
  log(r, ledger.find(x => x.id === rows.find(y => y.item === 2 && y.key === `${key} zh-hans main`).id).status, `hans.${key}.title+description`, 1);
}
for (const f of fields) {
  const r = rows.find(x => x.id === f.id);
  if (f.field !== 'title') { log(r, 'rendered-only', f.catalog_key, 0); continue; }
  const doc = catalog.hans[f.catalog_key.slice(5)];
  if (doc.title === f.current && doc.description === f.current) { doc.title = f.proposed; doc.description = f.proposed; log(r, 'applied', f.catalog_key, 1); }
  else if (doc.title === f.proposed && doc.description === f.proposed) log(r, 'already-applied', f.catalog_key, 0);
  else fail(r.id, 'title or description differs from approved states');
}
for (const r of item4) {
  const [obj, prop] = target(r.key); const value = obj[prop]; const n = count(value, r.find); const replacements = count(value, r.replace);
  if (covered.has(r.id)) { if (n !== 0 || replacements !== 1) fail(r.id, `covered find count ${n}, replace count ${replacements}`); log(r, 'covered-by-WA-03-008', r.key, n); continue; }
  const expected = r.id === 'WA-04-020' ? 2 : 1;
  if (n === expected) { obj[prop] = value.split(r.find).join(r.replace); log(r, 'applied', r.key, n); }
  else if (n === 0 && replacements >= 1) log(r, 'already-applied', r.key, n);
  else fail(r.id, `find count ${n}, expected ${expected}; replace count ${replacements}`);
}
if (ledger.length !== 180 || new Set(ledger.map(r => r.id)).size !== 180) throw Error('Ledger must contain 180 unique rows');
ledger.sort((a, b) => a.id.localeCompare(b.id));
if (check && ledger.some(x => x.status === 'applied')) { console.error('Catalog does not carry all Wave A changes'); process.exitCode = 1; }
else if (!check) { const output = JSON.stringify(catalog) + '\n'; if (output !== original) writeFileSync(catalogPath, output); writeFileSync('/tmp/wave-a-ledger.json', JSON.stringify(ledger, null, 2) + '\n'); }
for (const entry of ledger) console.log(`${entry.id}\t${entry.status}\t${entry.key}\t${entry.match_count}`);
