/**
 * The string part of the v5.2 public render pass (steers 11–13), dependency-free so both the app
 * (lib/v52/public-surface.ts) and the R9 extractors (scripts/v52/extract-*.mjs) run the same code.
 * Catalog JSON stays intact for the existing copy gates. Status pills, hold chips, sample blocks and
 * the Concept group label are removed here, once, for every page. The booking-link rewrite is applied
 * after this by presentPublicHtml (it needs the locale's booking labels, lib/v52/booking.ts).
 */
const STATUS_TAG = /<span class="tag tag-(?:live|soon|concept)[^"]*">[^<]*<\/span>/g;
const TBC = /<([a-z0-9]+)[^>]*\bclass=(?:"[^"]*\btbc\b[^"]*"|'[^']*\btbc\b[^']*'|tbc\b)[^>]*>[\s\S]*?<\/\1>/gi;
const CONCEPT_CHIP = /<p class="concept-chip">\s*<\/p>/g;
const SAMPLE_SECTION = /<section class="(?:prod-sec|sec)">(?:<div class="container">)?(?:<div class="sec-head">)?<h2>[^<]*(?:Sample|示例|示意方案|示意情境)[^<]*<\/h2>[\s\S]*?<\/section>/g;
const SAMPLE_BADGE = /<span class="sample">[\s\S]*?<\/span>/g;
const OVERVIEW_FEATURES = /<ul class="bul" id="product-features-(?:calendar|ads)">[\s\S]*?<\/ul>/g;
const ILLUSTRATIVE_LABEL = /<(small|p)\b[^>]*>\s*(?:Illustrative solution · Proposed work|示意方案 · 擬議工作|示意方案 · 拟议工作)\s*<\/\1>/g;

const DROP_EXACT = [
  "<h2 class=\"who-ghead\">Concept</h2>",
  "<h2 class=\"who-ghead\">概念產品</h2>",
  "<h2 class=\"who-ghead\">概念产品</h2>",
  "<p class=\"dd-ghead\">Concept</p>",
  "<p class=\"dd-ghead\">概念產品</p>",
  "<p class=\"dd-ghead\">概念产品</p>",
  "<li class=\"mm-note\">Concept</li>",
  "<li class=\"mm-note\">概念產品</li>",
  "<li class=\"mm-note\">概念产品</li>",
  "Explore analysis conversations, planning templates and account overview alerts.",
];

const DROP_REPLACED = [
  ["Explore analysis conversations, planning templates and account overview alerts.", "Explore analysis conversations, planning templates and an account overview."],
];

/** @param {string} html @param {"en" | "zh-hant" | "zh-hans"} locale @returns {string} */
export function publicPass(html, locale = "en") {
  let next = html
    .replace(STATUS_TAG, "")
    .replace(TBC, "")
    .replace(SAMPLE_SECTION, "")
    .replace(SAMPLE_BADGE, "")
    .replace(OVERVIEW_FEATURES, "")
    .replace(ILLUSTRATIVE_LABEL, "")
    .replaceAll("*示例 Sample——以示例数据作说明。*", "")
    .replaceAll(" 待確認：除「管理層團隊」外，團隊繁中標籤為工作譯名，尚未核實。", "")
    .replace(/\sdata-unwired="[^"]*"/g, "")
    .replace(/<p class="note">AI Ops new-client availability\s*<\/p>/g, "")
    .replace(/<p class="note">AI Ops 新客戶供應\s*<\/p>/g, "")
    .replace(/<p class="note">AI Ops 新客户供应\s*<\/p>/g, "");
  for (const phrase of DROP_EXACT) {
    if (phrase.startsWith("Explore")) continue;
    next = next.replaceAll(phrase, "");
  }
  for (const [from, to] of DROP_REPLACED) next = next.replaceAll(from, to);
  next = next.replace(CONCEPT_CHIP, "").replace(/<span class="tagwrap">\s*<\/span>/g, "");
  if (locale === "zh-hant") {
    next = next.replaceAll('<span class="note">CRM ops</span>', '<span class="note">客戶營運</span>');
    next = next.replaceAll("Property tools", "物業工具");
  } else if (locale === "zh-hans") {
    next = next.replaceAll('<span class="note">CRM ops</span>', '<span class="note">客户运营</span>');
    next = next.replaceAll("Property tools", "物业工具");
  }
  return next;
}

const HERO_DESKTOP_POSTER = ' poster="assets/hero/poster-desktop-en.png"';
// The catalog's PNG posters are served as WebP (audit fix 5: 629 KB → 213 KB desktop, 226 KB → 89 KB
// mobile; SSIM 0.998 against the PNG). The PNGs stay as the masters.
const HERO_RESPONSIVE_POSTER = ' data-poster-desktop="assets/hero/poster-desktop-en.webp" data-poster-mobile="assets/hero/poster-mobile-zh.webp"';

/** Home only: the hero video's PNG poster attribute → the responsive WebP data attributes (hero-c2.js picks one). */
export function homePosterPass(html) {
  const count = html.split(HERO_DESKTOP_POSTER).length - 1;
  if (count !== 1) throw new Error(`home hero desktop poster attribute count ${count}`);
  return html.replace(HERO_DESKTOP_POSTER, HERO_RESPONSIVE_POSTER);
}
