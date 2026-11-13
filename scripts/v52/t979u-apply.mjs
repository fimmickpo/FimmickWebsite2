#!/usr/bin/env node
/**
 * t979u consolidated batch: product display names, order and groups (t981u), and the D13 slugs.
 *
 *   node scripts/v52/t979u-apply.mjs            apply to content/v52/catalog.json and the two route-keyed fixtures
 *                                               (public-notes-allowlist.json, zh-hans-metadata-allowlist.json)
 *   node scripts/v52/t979u-apply.mjs --check    exit 1 unless the catalog already carries every change
 *   node scripts/v52/t979u-apply.mjs --meta-from-build   after a build: refresh the allowlisted zh-Hans metadata values
 *
 * Only what the instruction names is changed. No sentence is written here:
 *   - the three "FIMMICK … AIMax OS" names and "AI website" become the product display names;
 *   - the Products menu (desktop and mobile) and the /products overview are re-ordered into the six
 *     named groups, reusing every existing link and card as it is;
 *   - AI Ad Copilot and AI Content Calendar leave the Concept group (they are Available); their
 *     pending-scope chip stays;
 *   - every Products menu entry carries the status tag of its /products card (Content File:
 *     "name + status");
 *   - links follow the D13 slugs (/products/ai-website, /products/crm-ops, /seminars for AI training);
 *   - the zh-Hans footer uses the tagline and brand line already published on the zh-Hans home hero;
 *   - page titles, meta descriptions and the Seminars H1 that differed from the 9 Nov Content File
 *     take its wording verbatim (English and Traditional).
 * Legal bodies and the locked Home hero are asserted byte-identical. The run is idempotent.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EDITS as T1112_EDITS } from "./t1112-decisions-apply.mjs";

const root = join(import.meta.dirname, "../..");
const catalogPath = join(root, "content/v52/catalog.json");
const notesPath = join(root, "scripts/v52/fixtures/public-notes-allowlist.json");
const metaPath = join(root, "scripts/v52/fixtures/zh-hans-metadata-allowlist.json");
const check = process.argv.includes("--check");

const sha = (text) => createHash("sha256").update(text).digest("hex");
function must(condition, message) {
  if (!condition) throw new Error(`t979u-apply: ${message}`);
}

const LOCALES = ["en", "zh-hant", "zh-hans"];

/** Display names. Longest first so a bare name is only reached when the prefixed one is absent. */
const NAMES = [
  ["FIMMICK GEOAIMax OS", "GEO / AI SEO"],
  ["FIMMICK InsightAIMax OS", "AI Social Listening / Insight Discovery"],
  ["FIMMICK CreativeAIMax OS", "AI Content Studio"],
  ["GEOAIMax OS", "GEO / AI SEO"],
  ["InsightAIMax OS", "AI Social Listening / Insight Discovery"],
  ["CreativeAIMax OS", "AI Content Studio"],
  ["AI website", "AI Website"],
];

/** D13 slugs. Catalog ids follow the public path so the id, the route and the links agree. */
const PAGE_IDS = [
  ["products/website-cms", "products/ai-website"],
  ["products/customer-ops", "products/crm-ops"],
];
const HREFS = [
  ["/products/website-cms", "/products/ai-website"],
  ["/products/customer-ops", "/products/crm-ops"],
  ["/services/ai-training", "/seminars"],
];

/** Groups, in order. Keys are the icon codes the existing links and cards already carry. */
const GROUPS = [
  { en: "Get Found", "zh-hant": "被搜尋", "zh-hans": "被搜索", items: ["GEO", "WEB"] },
  { en: "Create Content", "zh-hant": "內容創作", "zh-hans": "内容创作", items: ["CS", "CAL"] },
  { en: "Ads & Insight", "zh-hant": "廣告及洞察", "zh-hans": "广告及洞察", items: ["ADS", "SL"] },
  { en: "Customers & Operations", "zh-hant": "客戶及營運", "zh-hans": "客户及营运", items: ["CRM", "OPS"] },
  { en: "Platform", "zh-hant": "平台", "zh-hans": "平台", items: ["AP"] },
  { en: "Concept", "zh-hant": "概念產品", "zh-hans": "概念产品", items: ["BUY", "SME", "CR"], concept: true },
];
/** Desktop menu columns: the first three groups, then the rest. */
const MENU_COLUMNS = [GROUPS.slice(0, 3), GROUPS.slice(3)];
const ORDER = GROUPS.flatMap((group) => group.items);
const escapeHtml = (text) => text.replace(/&/g, "&amp;");

const HANS_FOOTER = [
  ["<p>FIMMICK. AI Solutions for the AI Age.</p>", "<p>FIMMICK。为 AI 时代而设的 AI 方案。</p>"],
  ['<p class="brandline">AI prepares the work, your people decide.</p>', '<p class="brandline">AI 负责准备，决定权在您的团队。</p>'],
];

/**
 * Content File (9 Nov 2026) metadata and one heading, verbatim. Each row replaces the exact current
 * value; English and Traditional only (zh-Hans metadata is the held D6 item). Product names follow
 * t981u, which supersedes the Content File's "AI website" / AIMax OS layer.
 */
const CONTENT_FILE = [
  ["products", "en", "title", "Products — AI for the work that wins customers ｜ FIMMICK", "Products — Pick the job. We bring the AI product. ｜ FIMMICK"],
  ["products", "en", "description", "Products — AI for the work that wins customers ｜ FIMMICK", "Products — Pick the job. We bring the AI product. ｜ FIMMICK"],
  ["solutions", "en", "title", "Solutions — illustrative scenarios ｜ FIMMICK", "Solutions — Who this is for ｜ FIMMICK"],
  ["solutions", "zh-hant", "title", "方案——示意情境｜FIMMICK", "方案——適用對象｜FIMMICK"],
  ["solutions", "en", "description", "Solutions — illustrative scenarios ｜ FIMMICK", "Illustrative scenarios showing how FIMMICK products could fit industries and teams. Not client cases: no clients named, no figures given."],
  ["solutions", "zh-hant", "description", "方案——示意情境｜FIMMICK", "以示意情境說明 FIMMICK 產品可如何配合不同行業與團隊。並非客戶案例：不具名，亦不列數字。"],
  ["products/geo", "en", "description", "GEO / AI SEO — Ready to be found and recommended by AI search ｜ FIMMICK", "Our free GEO scan checks how ready your site is for AI search: 20 checks, a score out of 100 and a letter grade, plus your top 3 fixes. We pair GEO with SEO."],
  ["products/geo", "zh-hant", "description", "GEO / AI SEO——準備就緒，能被 AI 搜尋找到並推薦｜FIMMICK", "我們的免費 GEO 體檢檢查網站對 AI 搜尋的就緒程度：20 項檢查、100 分評分及等級，並列出首三項修正。我們將 GEO 與 SEO 結合。"],
  ["seminars", "zh-hant", "title", "免費講座——即將公布 ｜ FIMMICK", "免費講座——即將公布｜FIMMICK"],
  ["seminars", "zh-hant", "description", "免費講座——即將公布 ｜ FIMMICK", "免費講座——即將公布｜FIMMICK"],
  // Seminars H1. The Coming soon status tag and the "no sessions are open" sentence stay as they are.
  ["seminars", "en", "main", '<h1 class="scan-h1">Coming soon</h1>', '<h1 class="scan-h1">Learn it live — free, practical AI-search seminars.</h1>'],
  ["seminars", "zh-hant", "main", '<h1 class="scan-h1">即將公布</h1>', '<h1 class="scan-h1">現場學習：免費 AI 搜尋實務講座。</h1>'],
];

/** Values a later decided batch (scripts/v52/t1112-decisions-apply.mjs) set in place of a row above. */
const SUPERSEDED = new Map(T1112_EDITS.filter(([target]) => target.split(":").length === 4).map(([target, , to]) => [target, to]));

// Exact Content File entries superseded in check mode by published decisions.
const CHECK_SUPERSEDED = new Set([
  "solutions|en|description", "solutions|zh-hant|description", // v5.2 catalog
  "products/geo|en|description", "products/geo|zh-hant|description", // deck-v2 GEO-01 n=1–3
  "seminars|zh-hant|title", "seminars|zh-hant|description", "seminars|en|main", "seminars|zh-hant|main", // v5.2 catalog; R2.5 SEM-01 n=344–346 (Willy t1081u item 6)
]);

function contentFile(catalog) {
  for (const [id, locale, field, from, to] of CONTENT_FILE) {
    if (check && CHECK_SUPERSEDED.has(`${id}|${locale}|${field}`)) continue;
    if (field !== "main" && catalog.pages[id]?.[locale]?.[field] === SUPERSEDED.get(`page:${id}:${locale}:${field}`)) continue;
    const doc = catalog.pages[id]?.[locale];
    must(doc, `no page ${id} ${locale}`);
    const value = doc[field];
    if (field === "main") {
      if (value.includes(to)) continue;
      must(value.split(from).length === 2, `${id} ${locale}: expected one ${from}`);
      doc.main = value.replace(from, to);
    } else if (value !== to) {
      must(value === from, `${id} ${locale} ${field} is neither the old nor the Content File value: ${value}`);
      doc[field] = to;
    }
  }
  for (const locale of ["en", "zh-hant"]) {
    const main = catalog.pages.seminars[locale].main;
    if (check) must(!/<form|session-card|calendly/i.test(main) && !/Coming soon|即將公布|即将公布/i.test(main), `seminars ${locale} must have no status label or registration form`);
    else must(main.includes('<span class="tag tag-soon">') && !/<form|session-card/.test(main), `seminars ${locale} must stay Coming soon with no session or form`);
  }
}

function rename(text) {
  let out = text;
  for (const [from, to] of NAMES) out = out.split(from).join(to);
  return out;
}
function relink(text) {
  let out = text;
  for (const locale of LOCALES) {
    for (const [from, to] of HREFS) out = out.split(`"/${locale}${from}"`).join(`"/${locale}${to}"`);
  }
  return out;
}

/** Split `html` into the blocks that open with `open`, ending where the next one (or `end`) starts. */
function blocks(html, open, end) {
  const starts = [];
  for (let at = html.indexOf(open); at >= 0; at = html.indexOf(open, at + open.length)) starts.push(at);
  return starts.map((start, index) => html.slice(start, index + 1 < starts.length ? starts[index + 1] : end));
}
function iconOf(block) {
  const match = block.match(/class="dd-icon"[^>]*>([^<]+)<\/span>|<span aria-hidden="true" class="dd-icon">([^<]+)<\/span>/);
  must(match, `no icon in block: ${block.slice(0, 80)}`);
  return match[1] ?? match[2];
}
function byIcon(list, what) {
  const map = new Map(list.map((block) => [iconOf(block), block]));
  must(map.size === ORDER.length && ORDER.every((key) => map.has(key)), `${what}: expected the 12 products, found ${[...map.keys()].join(",")}`);
  return map;
}

/** Desktop Products dropdown: two columns of headed groups, every existing link unchanged. */
function menuDesktop(html, locale) {
  const open = '<div class="dropdown dd-products" id="dd0">';
  const start = html.indexOf(open);
  const foot = html.indexOf('<div class="dd-foot">', start);
  must(start >= 0 && foot > start, `${locale} chrome has no products dropdown`);
  const bodyStart = start + open.length;
  const body = html.slice(bodyStart, foot);
  if (body.startsWith('<div class="dd-col">')) return html;
  const links = byIcon(blocks(body, '<a class="dd-link"', body.length), `${locale} products dropdown`);
  must([...links.values()].join("") === body, `${locale} products dropdown has content besides the 12 links`);
  const columns = MENU_COLUMNS.map((groups) => `<div class="dd-col">${groups.map((group) => `<p class="dd-ghead">${escapeHtml(group[locale])}</p>${group.items.map((key) => links.get(key)).join("")}`).join("")}</div>`).join("");
  return html.slice(0, bodyStart) + columns + html.slice(foot);
}

/** Mobile Products list: a note row per group (the Solutions list already uses that pattern). */
function menuMobile(html, locale) {
  const open = '<ul class="mm-sub" id="mms0">';
  const start = html.indexOf(open);
  const end = html.indexOf("</ul>", start);
  must(start >= 0 && end > start, `${locale} chrome has no mobile products list`);
  const bodyStart = start + open.length;
  const body = html.slice(bodyStart, end);
  if (body.startsWith('<li class="mm-note">')) return html;
  const items = blocks(body, "<li>", body.length);
  must(items.length === ORDER.length + 1 && items.join("") === body, `${locale} mobile products list is not 12 products and the overview link`);
  const overview = items.pop();
  // The mobile rows carry no icon; they are in the same order as the desktop links were.
  const before = ["GEO", "WEB", "SL", "AP", "CS", "CRM", "OPS", "ADS", "CAL", "BUY", "SME", "CR"];
  const hrefOf = { GEO: "/products/geo", WEB: "/products/ai-website", SL: "/products/social-listening", AP: "/products/aip", CS: "/products/aip#creativemax", CRM: "/products/crm-ops", OPS: "/products/property-tools", ADS: "/products#ai-ad-copilot", CAL: "/products#ai-content-calendar", BUY: "/products#ai-buyer-os", SME: "/products#ai-sme-solution", CR: "/products#ai-creator-studio" };
  const rows = new Map(before.map((key, index) => [key, items[index]]));
  for (const key of before) must(rows.get(key).includes(`<a href="/${locale}${hrefOf[key]}">`), `${locale} mobile products row ${key} is not ${hrefOf[key]}`);
  const list = GROUPS.map((group) => `<li class="mm-note">${escapeHtml(group[locale])}</li>${group.items.map((key) => rows.get(key)).join("")}`).join("");
  return html.slice(0, bodyStart) + list + overview + html.slice(end);
}

/** /products overview: the same 12 cards under the six groups. */
function overview(html, locale) {
  const first = html.indexOf('<div class="prod-group">');
  const final = html.indexOf('</div></section><section class="final">');
  must(first >= 0 && final > first, `${locale} products overview has no product groups`);
  const region = html.slice(first, final);
  const cards = byIcon(blocks(region, "<article", region.length).map((block) => block.slice(0, block.indexOf("</article>") + "</article>".length)), `${locale} products overview`);
  for (const key of ["ADS", "CAL"]) {
    // Available products are not presented as Concept cards. The pending-scope chip is kept.
    const card = cards.get(key).replace('<article class="pcard pcard-concept" id=', '<article class="pcard" id=');
    must(card.startsWith('<article class="pcard" id="ai-'), `${locale} ${key} card lost its anchor`);
    // 11/13 no-pills decision supersedes status badges in check mode.
    must(check ? !/tag-live|tag-concept/.test(card) : card.includes('<span class="tag tag-live">') && !card.includes("tag-concept"), `${locale} ${key} card status differs`);
    cards.set(key, card);
  }
  for (const key of ["BUY", "SME", "CR"]) must(cards.get(key).includes("pcard-concept") && (check ? !cards.get(key).includes("tag-concept") : cards.get(key).includes('<span class="tag tag-concept">Concept</span>')), `${locale} ${key} must stay Concept`);
  const groups = GROUPS.map((group) => {
    const head = group.concept ? '<div class="prod-group" id="concept">' : '<div class="prod-group">';
    const grid = group.concept ? "cards c3" : "cards c3 product-job-grid";
    // 11/13 no-pills decision also removed the public Concept heading.
    const heading = check && group.concept ? "" : `<h2 class="who-ghead">${escapeHtml(group[locale])}</h2>`;
    return `${head}${heading}<div class="${grid}">${group.items.map((key) => cards.get(key)).join("")}</div></div>`;
  }).join("");
  return html.slice(0, first) + groups + html.slice(final);
}

/**
 * Content File "Products dropdown (name + status)": every menu entry carries the status tag its
 * /products card shows. Tags are copied from the card, never written here. The pending-availability
 * chip on the AI Ops card stays on the card only.
 */
function cardTags(overviewHtml, locale) {
  const tags = new Map();
  for (const block of blocks(overviewHtml, "<article", overviewHtml.length)) {
    const card = block.slice(0, block.indexOf("</article>"));
    const tag = card.match(/<span class="tag (tag-live|tag-concept)">([^<]+)<\/span>/);
    must(tag, `${locale} card has no status tag: ${card.slice(0, 80)}`);
    tags.set(iconOf(card), `<span class="tag ${tag[1]}">${tag[2]}</span>`);
  }
  must(ORDER.every((key) => tags.has(key)), `${locale} overview lacks a card tag`);
  return tags;
}

function menuStatus(html, locale, tags) {
  let out = html;
  const desktopStart = out.indexOf('<div class="dropdown dd-products" id="dd0">');
  const desktopEnd = out.indexOf('<div class="dd-foot">', desktopStart);
  let desktop = out.slice(desktopStart, desktopEnd);
  for (const link of blocks(desktop, '<a class="dd-link"', desktop.length)) {
    const anchor = link.slice(0, link.indexOf("</a>") + 4);
    if (anchor.includes('class="tag ')) continue;
    const title = anchor.match(/<span class="dd-title" lang="en">[^<]+<\/span>/);
    must(title, `${locale} menu link has no title`);
    desktop = desktop.replace(anchor, anchor.replace(title[0], title[0] + tags.get(iconOf(anchor))));
  }
  out = out.slice(0, desktopStart) + desktop + out.slice(desktopEnd);
  const mobileStart = out.indexOf('<ul class="mm-sub" id="mms0">');
  const mobileEnd = out.indexOf("</ul>", mobileStart);
  let mobile = out.slice(mobileStart, mobileEnd);
  const hrefKey = { "/products/geo": "GEO", "/products/ai-website": "WEB", "/products/aip": "AP", "/products/property-tools": "OPS" };
  for (const [href, key] of Object.entries(hrefKey)) {
    const row = mobile.match(new RegExp(`<li><a href="/${locale}${href}">([\\s\\S]*?)</a></li>`));
    must(row, `${locale} mobile menu has no ${href}`);
    if (row[1].includes('class="tag ')) continue;
    const inner = row[1].includes("<br>") ? row[1].replace("<br>", ` ${tags.get(key)}<br>`) : `${row[1]} ${tags.get(key)}`;
    mobile = mobile.replace(row[0], `<li><a href="/${locale}${href}">${inner}</a></li>`);
  }
  out = out.slice(0, mobileStart) + mobile + out.slice(mobileEnd);
  return out;
}

function heroOf(main) {
  const start = main.indexOf('<section class="hero c2-hero"');
  const end = main.indexOf("</section>", start);
  must(start >= 0 && main.slice(0, start).trim() === "" && end > start, "home does not start with the locked hero");
  return main.slice(0, end);
}

function transform(source) {
  const catalog = JSON.parse(source);
  const legal = ["terms", "privacy", "cookies", "data-deletion"];
  const frozen = (cat) => sha(JSON.stringify([
    legal.map((id) => [cat.pages[id]?.en.main, cat.pages[id]?.["zh-hant"].main, cat.hans[id]?.main]),
    [heroOf(cat.pages.home.en.main), heroOf(cat.pages.home["zh-hant"].main), heroOf(cat.hans.home.main)],
  ]));
  const before = frozen(catalog);

  for (const [from, to] of PAGE_IDS) {
    for (const store of [catalog.pages, catalog.hans]) {
      if (!(from in store)) continue;
      must(!(to in store), `${to} already exists beside ${from}`);
      // Rebuild in place so the key order, and so the diff, stays stable.
      for (const [key, value] of Object.entries(store)) {
        delete store[key];
        store[key === from ? to : key] = value;
      }
    }
    must(catalog.pages[to], `catalog has no page ${to}`);
    catalog.pages[to].route = `/${to}`;
  }

  const applyDoc = (id, doc) => {
    if (!doc) return;
    for (const field of ["title", "description", "main"]) {
      if (typeof doc[field] !== "string") continue;
      // Willy 2026-11-13: /products/geo keeps "FIMMICK GEOAIMax OS". GEO / AI SEO is the descriptor.
      doc[field] = relink(id === "products/geo" ? doc[field] : rename(doc[field]));
    }
  };
  for (const [id, page] of Object.entries(catalog.pages)) for (const locale of ["en", "zh-hant"]) applyDoc(id, page[locale]);
  for (const [id, doc] of Object.entries(catalog.hans)) applyDoc(id, doc);
  for (const locale of LOCALES) catalog.chrome[locale] = menuMobile(menuDesktop(relink(rename(catalog.chrome[locale])), locale), locale);
  for (const [from, to] of HANS_FOOTER) {
    const chrome = catalog.chrome["zh-hans"];
    if (chrome.includes(to)) continue;
    must(chrome.split(from).length === 2, `zh-hans footer line not found once: ${from}`);
    catalog.chrome["zh-hans"] = chrome.replace(from, to);
  }
  // The two footer lines are the ones the zh-Hans home hero already publishes.
  const hansHeroText = heroOf(catalog.hans.home.main).replace(/<[^>]+>/g, "").replace(/\s+/g, "");
  must(hansHeroText.includes("为AI时代而设的AI方案") && hansHeroText.includes("AI负责准备，决定权在您的团队。"), "zh-Hans hero no longer carries the tagline and brand line");

  catalog.pages.products.en.main = overview(catalog.pages.products.en.main, "en");
  catalog.pages.products["zh-hant"].main = overview(catalog.pages.products["zh-hant"].main, "zh-hant");
  catalog.hans.products.main = overview(catalog.hans.products.main, "zh-hans");
  const overviewOf = { en: catalog.pages.products.en.main, "zh-hant": catalog.pages.products["zh-hant"].main, "zh-hans": catalog.hans.products.main };
  for (const locale of LOCALES) {
    if (check) { // 11/13 no-pills decision
      must(!/class="tag tag-(?:live|concept)"/.test(catalog.chrome[locale]), `${locale} menu has status pills`);
    } else catalog.chrome[locale] = menuStatus(catalog.chrome[locale], locale, cardTags(overviewOf[locale], locale));
  }

  contentFile(catalog);

  must(frozen(catalog) === before, "a legal body or the locked Home hero changed");
  const rest = JSON.parse(JSON.stringify(catalog));
  delete rest.pages["products/geo"];
  delete rest.hans["products/geo"];
  must(!JSON.stringify(rest).includes("AIMax"), "catalog still contains AIMax outside /products/geo");
  for (const doc of [catalog.pages["products/geo"].en, catalog.pages["products/geo"]["zh-hant"], catalog.hans["products/geo"]]) {
    must(doc.main.includes("FIMMICK GEOAIMax OS") && doc.main.includes(">GEO / AI SEO<"), "geo page is missing the approved name or the GEO / AI SEO descriptor");
    must(!/InsightAIMax|CreativeAIMax/.test(doc.main), "geo page carries another AIMax name");
  }
  const text = JSON.stringify(catalog);
  for (const banned of ["AISO", "aiso-kappa", "alendly", "Request a demo", "/products/website-cms", "/products/customer-ops", "/products/creativemax\"", "/en/services/ai-training", "/zh-hant/services/ai-training", "/zh-hans/services/ai-training"]) {
    must(!text.includes(banned), `catalog still contains ${banned}`);
  }
  for (const locale of LOCALES) {
    const chrome = catalog.chrome[locale];
    must(!/whatsapp-aigc/i.test(chrome), `${locale} chrome links WhatsApp AIGC`);
    must((chrome.match(/class="nav-link"/g) || []).length === 5, `${locale} chrome is not a five-item nav`);
    // R2.5 WEB-CHROME n=108–110 updates the website product name.
    const titles = [...chrome.slice(chrome.indexOf('id="dd0"'), chrome.indexOf('<div class="dd-foot">')).matchAll(/class="dd-title" lang="en">([^<]+)</g)].map((m) => m[1].replace(/\u00a0/g, " "));
    must(JSON.stringify(titles) === JSON.stringify(["GEO / AI SEO", check ? "AI Website / AI eCommerce Site" : "AI Website", "AI Content Studio", "AI Content Calendar", "AI Ad Copilot", "AI Social Listening / Insight Discovery", "AI CRM", "AI Ops", "FIMMICK AI Platform", "AI Buyer OS", "AI SME Solution", "AI Creator Studio"]), `${locale} products menu order is ${JSON.stringify(titles)}`);
  }
  return `${JSON.stringify(catalog)}\n`.replace(/\n$/, source.endsWith("\n") ? "\n" : "");
}

/** The notes allowlist and the zh-Hans metadata allowlist are keyed by route: follow the slugs and names. */
function notesFixture(source) {
  const doc = JSON.parse(source);
  for (const entry of doc.entries) {
    for (const [from, to] of HREFS.slice(0, 2)) if (entry.route.endsWith(from)) entry.route = entry.route.slice(0, -from.length) + to;
  }
  return doc;
}
function metaFixture(source) {
  const doc = JSON.parse(source);
  const gone = "/zh-hans/products/creativemax";
  doc.entries = doc.entries.filter((entry) => entry.path !== gone);
  for (const entry of doc.entries) {
    for (const [from, to] of HREFS.slice(0, 2)) if (entry.path.endsWith(from)) entry.path = entry.path.slice(0, -from.length) + to;
    entry.value = /\/products\/geo$/.test(entry.path) ? entry.value : rename(entry.value);
  }
  doc.provenance.paths = doc.provenance.paths.filter((p) => p !== gone).map((p) => {
    for (const [from, to] of HREFS.slice(0, 2)) if (p.endsWith(from)) return p.slice(0, -from.length) + to;
    return p;
  }).sort();
  doc.provenance.pages = doc.provenance.paths.length;
  doc.provenance.fields = doc.entries.length;
  return doc;
}

/**
 * --meta-from-build: metadata descriptions are clipped to 155 characters, so a longer product name
 * moves the cut. Take the emitted <title> / description for the keys already in the allowlist from
 * the build in .next. Keys are never added here.
 */
if (process.argv.includes("--meta-from-build")) {
  const doc = JSON.parse(readFileSync(metaPath, "utf8"));
  const decode = (text) => text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'");
  let changed = 0;
  for (const entry of doc.entries) {
    const html = readFileSync(join(root, ".next/server/app", `${entry.path.slice(1)}.html`), "utf8");
    const match = entry.field === "title" ? html.match(/<title>([^<]*)<\/title>/) : html.match(/<meta name="description" content="([^"]*)"/);
    must(match, `no ${entry.field} in the build for ${entry.path}`);
    const value = decode(match[1]);
    if (value !== entry.value) {
      entry.value = value;
      changed += 1;
    }
  }
  doc.provenance.entriesSha256 = sha(`${JSON.stringify(doc.entries, null, 2)}\n`);
  writeFileSync(metaPath, `${JSON.stringify(doc, null, 2)}\n`);
  console.log(`zh-Hans metadata allowlist: ${changed} value(s) taken from the build, ${doc.entries.length} fields`);
  process.exit(0);
}

const source = readFileSync(catalogPath, "utf8");
const next = transform(source);
must(transform(next) === next, "second run changed the catalog");
if (check) {
  if (next !== source) {
    console.error("t979u-apply --check: content/v52/catalog.json does not carry the t979u changes");
    process.exit(1);
  }
  console.log("t979u-apply --check: catalog is current");
} else {
  writeFileSync(catalogPath, next);
  console.log(`catalog ${next === source ? "unchanged" : "updated"} (${next.length} bytes, sha256 ${sha(next).slice(0, 12)})`);
  // Both fixtures are pretty-printed JSON; entriesSha256 is sha256 of the pretty-printed entries plus a newline.
  const stamp = (doc, note) => {
    doc.provenance.entriesSha256 = sha(`${JSON.stringify(doc.entries, null, 2)}\n`);
    doc.provenance.t979u = note;
    return `${JSON.stringify(doc, null, 2)}\n`;
  };
  const notes = notesFixture(readFileSync(notesPath, "utf8"));
  notes.provenance.entries = notes.entries.length;
  writeFileSync(notesPath, stamp(notes, "Routes follow the D13 slugs (/products/ai-website, /products/crm-ops). No note was added or removed."));
  const meta = metaFixture(readFileSync(metaPath, "utf8"));
  writeFileSync(metaPath, stamp(meta, "Paths follow the D13 slugs and values follow the product display names. /zh-hans/products/creativemax now redirects to /zh-hans/products/aip#creativemax, so its two fields left the list. Nothing was added."));
  console.log(`notes allowlist: ${notes.entries.length} entries; zh-Hans metadata allowlist: ${meta.provenance.pages} pages, ${meta.provenance.fields} fields`);
}
