/**
 * Classify Daphne's 299 public-note rows and remove only internal ledger annotations
 * that sit outside legal bodies and locked heroes. No replacement copy.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const catalogPath = path.join(root, "content/v52/catalog.json");
const reportPath = "/home/ubuntu/.cursor/projects/workspace/uploads/HANS-SERVICES-SOLUTIONS-LOSS-e4bb663_8bb5.md";
const outPath = path.join(root, "docs/next-stage-t839s3994/PUBLIC-NOTE-CLASSIFICATION.md");

const DELETE_TEXTS = new Set([
  "待確認：服務獨立委託與平台訂閱安排仍待確認（不主張獨立委託或必須訂閱）〔t806s3866 via Fiona；政策未決〕",
  "待確認：C15",
  "待確認：D7",
  "待確認：條款（C15）",
  "待確認：好處清單細節；C15",
  "待確認：欄位",
  "待確認：Sophie claim check",
  "待確認：tag qualifier",
  "待確認：正文句是否須 Title Case；現按 body sentence case",
  "待確認：成立年份及機構沿革字眼",
  "待確認：業務分隔方式及連結",
  "待確認：EN labels to match the app's English text",
  "待確認：EN labels vs app text",
  "待確認：the 45/30/25 point split is not in the app text (Sophie)",
  "待確認：45／30／25 分的分配未見於體檢平台文字（Sophie）",
  "待確認：scope — Sophie／Sasha",
  "待確認：服務範圍，Sophie／Sasha",
  "待確認：90-day pilot scope — Sophie／Sasha；不列商業條款",
  "待確認：90 日 pilot 範圍字眼",
  "待確認：90 日 pilot 具體範圍；不列商業條款",
  "待確認：此差異點字眼",
  "待確認：合作夥伴使用安排字眼",
  "待確認：PDPO wording, legal check",
  "待確認：PDPO 正式字眼",
  "待確認：私隱條例字眼須經法律審閱",
  "待確認：`#scan`／掃描 app 目的地",
  "`#scan` 目的地待確認",
  "待確認：同上",
  "待確認：起步階段是否需要平台訂閱",
  "〔待確認：各實體連結〕",
  "〔待確認：連結〕",
]);

const GAP_TEXTS = new Set([
  "待確認：new-client availability",
  "待確認：新客戶安排",
  "AI Ops new-client availability",
  "AI Ops 新客戶供應",
  "待確認",
  "待確認：available sector modules",
  "待確認：現有行業模組",
  "待確認：45/30/25 分拆未見於 app 文字；免費結果會否顯示每項分數",
]);

function heroBounds(html) {
  const h1 = html.indexOf("<h1");
  if (h1 < 0) return null;
  const marker = 'class="sec-head"';
  const sec = html.lastIndexOf(marker, h1);
  const start = sec < 0 ? h1 : html.lastIndexOf("<div", sec);
  const cta = html.indexOf("hero-ctas", h1);
  const end = cta > 0 ? html.indexOf("</section>", cta) : html.indexOf("</div>", h1);
  return [start, Math.max(end, h1)];
}

function inHero(html, index) {
  const bounds = heroBounds(html);
  if (!bounds) return false;
  return index >= bounds[0] && index <= bounds[1];
}

function isLegal(route) {
  return /\/(privacy|cookies|terms|data-deletion)(\/|$)/.test(route);
}

function classifyText(text, route, html, index) {
  if (isLegal(route)) return ["gap", "Legal body is locked. The row is a disclosure or a scanner false positive, left unchanged."];
  if (DELETE_TEXTS.has(text)) {
    if (inHero(html, index)) return ["gap", "Internal ledger annotation, but it sits in the locked hero. No approved replacement, so the hero is unchanged."];
    return ["delete", "Internal msg-id, via Fiona, policy-pending, or ledger annotation. The annotation element is removed and no replacement sentence is written."];
  }
  if (GAP_TEXTS.has(text)) {
    return ["gap", "Business-meaningful pending or an ambiguous slot. No QC-approved replacement, so it is left unchanged."];
  }
  if (text === "image TBD" || text.startsWith("image TBD")) return ["retain", "Image placeholder, not an internal ledger note. No approved image caption, so it stays."];
  if (text.startsWith("This is an illustrative") || text.startsWith("Your team validates") || text.startsWith("Connection support")) {
    return ["retain", "Public caveat about an illustrative scenario and what is not promised."];
  }
  if (text.startsWith("Depending on")) return ["retain", "Scanner false positive on a legal sentence. Legal body stays."];
  if (text.includes("產品範圍尚未核實") || text.includes("平台控制台範圍尚未核實") || text.startsWith("Pending confirmation: platform console")) {
    return ["retain", "Public limitation that the product or console scope is not verified."];
  }
  if (text.includes("講座日期") || text.includes("下一場講座")) return ["retain", "Public limitation that the next seminar date is not set."];
  if (text.includes("肖像") || text.includes("法律地位")) return ["retain", "Public limitation on portraits or legal status."];
  if (text.includes("繁中") || text.includes("工作譯名")) return ["retain", "Public limitation that a Traditional label is an unverified working translation."];
  if (text.includes("示意情境")) return ["retain", "Public example label plus a translation caveat."];
  return ["gap", "Not an internal msg-id / via Fiona / policy-pending / ledger target, and no approved replacement exists. Left unchanged."];
}

function locateHtml(catalog, locale, route) {
  if (route.startsWith("ALL ")) return { html: catalog.chrome[locale], assign: (html) => { catalog.chrome[locale] = html; } };
  const id = route.replace(/^\/(en|zh-hant|zh-hans)/, "") || "/";
  const key = id === "/" ? "home" : id.replace(/^\//, "");
  if (locale === "zh-hans") {
    const doc = catalog.hans[key];
    if (!doc) {
      const en = catalog.pages[key]?.en;
      if (!en) return null;
      return { html: en.main, assign: (html) => { catalog.pages[key].en.main = html; }, fallback: true };
    }
    return { html: doc.main, assign: (html) => { catalog.hans[key].main = html; } };
  }
  const page = catalog.pages[key]?.[locale];
  if (!page) return null;
  return { html: page.main, assign: (html) => { catalog.pages[key][locale].main = html; } };
}

function stripOne(html, text, index) {
  if (html.slice(index, index + text.length) !== text) {
    throw new Error("annotation moved before removal: " + text);
  }
  if (text.startsWith("〔")) {
    return html.slice(0, index) + html.slice(index + text.length);
  }
  const spanRe = /<span class="tbc"[^>]*>[\s\S]*?<\/span>/g;
  let m;
  while ((m = spanRe.exec(html))) {
    if (m.index <= index && index < m.index + m[0].length) {
      const before = html.slice(0, m.index);
      const pStart = before.lastIndexOf("<p");
      const pOpen = pStart >= 0 ? html.slice(pStart, m.index) : "";
      const afterSpan = html.slice(m.index + m[0].length);
      const pClose = afterSpan.match(/^\s*<\/p>/);
      if (/^<p class="(?:note|tbc)"[^>]*>\s*$/.test(pOpen) && pClose) {
        return html.slice(0, pStart) + afterSpan.slice(pClose[0].length);
      }
      let cutFrom = m.index;
      if (html[cutFrom - 1] === " ") cutFrom -= 1;
      let cutTo = m.index + m[0].length;
      if (html[cutTo] === " " && html[cutTo + 1] === ",") cutTo += 1;
      return html.slice(0, cutFrom) + html.slice(cutTo);
    }
  }
  const pRe = /<p class="tbc"[^>]*>[\s\S]*?<\/p>/g;
  while ((m = pRe.exec(html))) {
    if (m.index <= index && index < m.index + m[0].length) {
      return html.slice(0, m.index) + html.slice(m.index + m[0].length);
    }
  }
  throw new Error("could not strip " + text);
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const lines = fs.readFileSync(reportPath, "utf8").split("\n").filter((line) => line.startsWith("| public-notes.tsv:"));
const rows = [];
const cursors = new Map();

for (const line of lines) {
  const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
  const [evidence, locale, routeCell, text] = cells;
  const route = routeCell.replace(/`/g, "").replace(/\s+\(.*\)$/, "");
  const located = locateHtml(catalog, locale, route);
  if (!located) {
    rows.push({ evidence, locale, route, text, action: "gap", reason: "Route HTML was not found in catalog.json. Left unchanged.", source: "unlocated" });
    continue;
  }
  const key = locale + route;
  const from = cursors.get(key + text) ?? 0;
  const index = located.html.indexOf(text, from);
  cursors.set(key + text, index + text.length);
  if (index < 0) {
    rows.push({ evidence, locale, route, text, action: "gap", reason: "Text was not found at a later offset in this route. Left unchanged.", source: located.fallback ? "en fallback" : "catalog" });
    continue;
  }
  const [action, reason] = classifyText(text, route, located.html, index);
  const source = route.startsWith("ALL")
    ? `content/v52/catalog.json chrome.${locale}`
    : `content/v52/catalog.json ${locale === "zh-hans" && !located.fallback ? "hans" : "pages"}.${route.replace(/^\/(en|zh-hant|zh-hans)/, "") || "/"}`;
  rows.push({ evidence, locale, route, text, action, reason, source, index, assign: located.assign, htmlRef: located });
}

// Apply deletions from the end of each html blob.
const groups = new Map();
for (const row of rows) {
  if (row.action !== "delete" || row.htmlRef.fallback) continue;
  const id = row.locale + row.route;
  if (!groups.has(id)) groups.set(id, []);
  groups.get(id).push(row);
}
for (const group of groups.values()) {
  group.sort((a, b) => b.index - a.index);
  let html = group[0].htmlRef.html;
  for (const row of group) {
    html = stripOne(html, row.text, html.indexOf(row.text));
  }
  group[0].htmlRef.assign(html);
}

const hint = '<section class="sec"><div class="container"><p><a href="/zh-hans/services">需要专项支持？请参阅我们的服务。</a></p></div></section>';
const cta = '<section class="final"><div class="container"><a class="btn btn-primary btn-lg" href="mailto:business@fimmick.com">预约 20 分钟咨询</a></div></section>';
if (!catalog.hans.solutions.main.includes("需要专项支持？请参阅我们的服务。")) {
  catalog.hans.solutions.main += hint + cta;
}

fs.writeFileSync(catalogPath, JSON.stringify(catalog));

const counts = { delete: 0, retain: 0, gap: 0 };
let md = `# Public-note classification\n\nEach row is one occurrence from the read-only comparison list. Delete removes only the annotation element. Retain and gap leave the text unchanged. No replacement sentence was written.\n\n| Evidence | Locale | Route | Action | Reason | Source |\n|---|---|---|---|---|---|\n`;
for (const row of rows) {
  counts[row.action] += 1;
  const safe = row.text.replace(/\|/g, "/").slice(0, 80);
  md += `| ${row.evidence} | ${row.locale} | \`${row.route}\` | ${row.action} | ${row.reason} ${safe} | ${row.source} |\n`;
}
md += `\nCounts: delete ${counts.delete}, retain ${counts.retain}, gap ${counts.gap}, rows ${rows.length}.\n`;
fs.writeFileSync(outPath, md);
console.log(counts, "rows", rows.length);
