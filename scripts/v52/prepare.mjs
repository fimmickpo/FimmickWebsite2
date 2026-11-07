/**
 * Build the v5.2 page catalog from the locked HTML draft.
 * Source folder: V52_SRC (default /tmp/v52-ref/.../v5.2).
 * Does not run Tess zh-hans/convert.py and does not OpenCC new copy.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { applyT839 } from "./t839-apply.mjs";

const src = process.env.V52_SRC || "/tmp/v52-ref/workspace/design/fimmick/website-revamp/v5.2";
const tessRoot = process.env.TESS_SRC || "/tmp/v52-ref/workspace/content/copy/fimmick-website/zh-hans";
const outDir = path.join(process.cwd(), "content/v52");
const cssOut = path.join(process.cwd(), "public/v52/scoped.css");

const FILE_PATH = {
  "index.html": "/",
  "zh-hant.html": "/",
  "products.html": "/products",
  "zh-hant-products.html": "/products",
  "products-geo.html": "/products/geo",
  "zh-hant-products-geo.html": "/products/geo",
  "products-ai-website.html": "/products/website-cms",
  "zh-hant-products-ai-website.html": "/products/website-cms",
  "products-social-listening.html": "/products/social-listening",
  "zh-hant-products-social-listening.html": "/products/social-listening",
  "products-aip.html": "/products/aip",
  "zh-hant-products-aip.html": "/products/aip",
  "products-crm-ops.html": "/products/customer-ops",
  "zh-hant-products-crm-ops.html": "/products/customer-ops",
  "products-property-tools.html": "/products/property-tools",
  "zh-hant-products-property-tools.html": "/products/property-tools",
  "solutions.html": "/solutions",
  "zh-hant-solutions.html": "/solutions",
  "solutions-property.html": "/solutions/property",
  "zh-hant-solutions-property.html": "/solutions/property",
  "solutions-management.html": "/solutions/management",
  "zh-hant-solutions-management.html": "/solutions/management",
  "services.html": "/services",
  "zh-hant-services.html": "/services",
  "cases.html": "/cases",
  "zh-hant-cases.html": "/cases",
  "case-property.html": "/cases/property",
  "zh-hant-case-property.html": "/cases/property",
  "case-b2b-exporter.html": "/cases/b2b-exporter",
  "zh-hant-case-b2b-exporter.html": "/cases/b2b-exporter",
  "case-education.html": "/cases/education",
  "zh-hant-case-education.html": "/cases/education",
  "case-food-and-beverage.html": "/cases/food-and-beverage",
  "zh-hant-case-food-and-beverage.html": "/cases/food-and-beverage",
  "case-hospitality.html": "/cases/hospitality",
  "zh-hant-case-hospitality.html": "/cases/hospitality",
  "case-cross-border-ecommerce.html": "/cases/cross-border-ecommerce",
  "zh-hant-case-cross-border-ecommerce.html": "/cases/cross-border-ecommerce",
  "about.html": "/about",
  "zh-hant-about.html": "/about",
  "contact.html": "/contact",
  "zh-hant-contact.html": "/contact",
  "partners.html": "/partners",
  "zh-hant-partners.html": "/partners",
  "seminars.html": "/seminars",
  "zh-hant-seminars.html": "/seminars",
  "scan.html": "/scan",
  "zh-hant-scan.html": "/scan",
  "privacy.html": "/privacy",
  "zh-hant-privacy.html": "/privacy",
  "terms.html": "/terms",
  "zh-hant-terms.html": "/terms",
  "cookies.html": "/cookies",
  "zh-hant-cookies.html": "/cookies",
  "data-deletion.html": "/data-deletion",
  "zh-hant-data-deletion.html": "/data-deletion",
  "service-digital-marketing.html": "/services/digitalmarketing",
  "zh-hant-service-digital-marketing.html": "/services/digitalmarketing",
  "service-seo-geo-and-aeo.html": "/services/seo-aeo",
  "zh-hant-service-seo-geo-and-aeo.html": "/services/seo-aeo",
  "service-influencer-kol-and-koc.html": "/services/koc-community",
  "zh-hant-service-influencer-kol-and-koc.html": "/services/koc-community",
  "service-content-and-creative.html": "/services/content-creative",
  "zh-hant-service-content-and-creative.html": "/services/content-creative",
  "service-crm-and-sales-automation.html": "/services/crm-sales",
  "zh-hant-service-crm-and-sales-automation.html": "/services/crm-sales",
  "service-e-commerce-growth.html": "/services/ecommerce-growth",
  "zh-hant-service-e-commerce-growth.html": "/services/ecommerce-growth",
  "service-digital-experience.html": "/services/digital-experience",
  "zh-hant-service-digital-experience.html": "/services/digital-experience",
  "service-customer-experience.html": "/services/customer-experience",
  "zh-hant-service-customer-experience.html": "/services/customer-experience",
  "service-whatsapp-automation.html": "/services/whatsapp-automation",
  "zh-hant-service-whatsapp-automation.html": "/services/whatsapp-automation",
  "service-social-listening.html": "/services/social-listening",
  "zh-hant-service-social-listening.html": "/services/social-listening",
  "service-business-intelligence.html": "/services/business-intelligence",
  "zh-hant-service-business-intelligence.html": "/services/business-intelligence",
  "service-marketing-automation.html": "/services/marketing-automation",
  "zh-hant-service-marketing-automation.html": "/services/marketing-automation",
  "service-workflow-automation.html": "/services/workflow-automation",
  "zh-hant-service-workflow-automation.html": "/services/workflow-automation",
  "service-ai-transformation.html": "/ai-transformation",
  "zh-hant-service-ai-transformation.html": "/ai-transformation",
  "service-data-hub-and-integration.html": "/services/data-hub",
  "zh-hant-service-data-hub-and-integration.html": "/services/data-hub",
  "service-ai-training-and-enablement.html": "/services/ai-training",
  "zh-hant-service-ai-training-and-enablement.html": "/services/ai-training",
};

const NAMES = [
  ["AI Social Listening / Insight Discovery", "FIMMICK InsightAIMax OS"],
  ["AI Content Studio", "FIMMICK CreativeAIMax OS"],
  ["GEO / AI SEO", "FIMMICK GEOAIMax OS"],
];

const SKIP = new Set(["draft-start.html", "route-index.html", "nav-dropdown-products.html", "nav-dropdown-solutions.html", "nav-dropdown-services.html"]);

function read(file) {
  return fs.readFileSync(path.join(src, file), "utf8");
}

function applyNames(html) {
  let out = html;
  for (const [from, to] of NAMES) out = out.split(from).join(to);
  return out;
}

function rewriteHref(href, locale) {
  if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("http") || href.startsWith("#")) return href;
  const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
  const file = href.slice(0, href.length - hash.length);
  if (!file || file.endsWith(".css") || file.endsWith(".js") || file.startsWith("assets/")) return href;
  const mapped = FILE_PATH[file];
  if (!mapped) return href;
  const pathOnly = mapped === "/" ? `/${locale}` : `/${locale}${mapped}`;
  return pathOnly + hash;
}

function rewriteLinks(html, locale) {
  return html.replace(/\b(href|poster|data-desktop|data-mobile)="([^"]+)"/g, (all, attr, value) => {
    if (attr === "href") return `${attr}="${rewriteHref(value, locale)}"`;
    return all;
  });
}

function stripDraft(html) {
  let out = html;
  out = out.replace(/<aside class="legal-design-status"[\s\S]*?<\/aside>/g, "");
  out = out.replace(/<div class="draft-ribbon">[\s\S]*?<\/div>/g, "");
  out = out.replace(/<p class="draft-copy"[^>]*>[\s\S]*?<\/p>/g, "");
  out = out.replace(/<p><span class="draft-label"[^>]*>[\s\S]*?<\/span><\/p>/g, "");
  out = out.replace(/<p class="draft-label">[\s\S]*?<\/p>/g, "");
  out = out.replace(/<p class="new-static-note"[^>]*>[\s\S]*?<\/p>/g, "");
  out = out.replace(/<p class="service-static-note"[^>]*>[\s\S]*?<\/p>/g, "");
  out = out.replace(/<p class="note">DRAFT mockup[\s\S]*?<\/p>/g, "");
  out = out.replace(/ · <span lang="en">DRAFT copy, pending Sophie claim check<\/span>/g, "");
  out = out.replace(/<p class="note">\s*No Calendly\.[\s\S]*?<\/p>/g, "");
  out = out.replace(/<p class="note">不使用 Calendly。[\s\S]*?<\/p>/g, "");
  out = out.replace(/Draft preview only\.\s*/g, "");
  out = out.replace(/僅供草稿預覽。/g, "");
  out = out.replace(/ on this draft/g, "");
  out = out.replace(/本草稿未開放任何場次報名。/g, "未開放任何場次報名。");
  out = out.replace(/this draft sends nothing\. /g, "");
  out = out.replace(/；此草稿唔會發送資料。/g, "。");
  // The consultation control in the draft is a disabled illustration. The public CTA is the mailbox.
  out = out.replace(
    /<button class="btn btn-primary" data-static="true" disabled="" type="button">(Book a 20-minute call|預約 20 分鐘諮詢)<\/button>/g,
    '<a class="btn btn-primary" href="mailto:business@fimmick.com">$1</a>',
  );
  out = out.replace(/<!--[\s\S]*?-->/g, "");
  out = out.replace(/\smeta name="robots" content="noindex,nofollow"/g, "");
  return out;
}

function extract(html, re) {
  const m = html.match(re);
  return m ? m[1] : "";
}

function metaOf(html) {
  const title = extract(html, /<title>([^<]*)<\/title>/) || "FIMMICK";
  const description = extract(html, /<meta name="description" content="([^"]*)"/) || title;
  return { title: title.replace(/\s+/g, " ").trim(), description: description.replace(/\s+/g, " ").trim() };
}

function mainInner(html) {
  const m = html.match(/<main id="main">([\s\S]*?)<\/main>/);
  if (!m) throw new Error("no main");
  return m[1]
    .replace(/<link rel="stylesheet" href="hero-c2\.css">/, "")
    .replace(/<script src="hero-c2\.js"><\/script>/, "")
    .replace(/<script src="new-pages-scoped\.js"><\/script>/, "");
}

function sliceBetween(html, startRe, endRe) {
  const start = html.search(startRe);
  const end = html.search(endRe);
  if (start < 0 || end < 0 || end <= start) return "";
  return html.slice(start, end);
}

function prefixCss(css) {
  const scope = ":is(.v52-page, .v52-chrome)";
  function prefixSelectorList(list) {
    return list.split(",").map((raw) => {
      const s = raw.trim();
      if (!s || s.startsWith("@") || s.includes(scope)) return s;
      if (s === ":root" || s === "html" || s === "body") return scope;
      if (s.startsWith(":root")) return scope + s.slice(5);
      if (s.startsWith("html")) return scope + s.slice(4);
      if (s.startsWith("body")) return scope + s.slice(4);
      return `${scope} ${s}`;
    }).join(",");
  }
  let i = 0;
  let out = "";
  while (i < css.length) {
    if (/\s/.test(css[i])) {
      out += css[i];
      i++;
      continue;
    }
    if (css.startsWith("/*", i)) {
      const end = css.indexOf("*/", i);
      out += css.slice(i, end + 2);
      i = end + 2;
      continue;
    }
    if (css.startsWith("@", i)) {
      const brace = css.indexOf("{", i);
      const head = css.slice(i, brace);
      if (/^@(?:media|supports|layer)\b/.test(head.trim())) {
        const inner = readBlock(css, brace);
        out += `${head}{${prefixCss(inner.body)}}`;
        i = inner.end;
        continue;
      }
      const inner = readBlock(css, brace);
      out += css.slice(i, inner.end);
      i = inner.end;
      continue;
    }
    const brace = css.indexOf("{", i);
    if (brace < 0) {
      out += css.slice(i);
      break;
    }
    const sel = css.slice(i, brace);
    const inner = readBlock(css, brace);
    if (sel.trim()) out += `${prefixSelectorList(sel)}{${inner.body}}`;
    i = inner.end;
  }
  return out;
}

function readBlock(css, braceIndex) {
  let depth = 0;
  for (let i = braceIndex; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") {
      depth--;
      if (depth === 0) return { body: css.slice(braceIndex + 1, i), end: i + 1 };
    }
  }
  throw new Error("unbalanced css");
}

const pages = {};
const files = fs.readdirSync(src).filter((f) => f.endsWith(".html") && !SKIP.has(f));
for (const file of files) {
  const route = FILE_PATH[file];
  if (!route) throw new Error(`unmapped ${file}`);
  const locale = file.startsWith("zh-hant") ? "zh-hant" : "en";
  let html = stripDraft(applyNames(read(file)));
  html = rewriteLinks(html, locale);
  const meta = metaOf(html);
  const main = mainInner(html);
  const id = route === "/" ? "home" : route.replace(/^\//, "");
  pages[id] ||= { route, en: null, "zh-hant": null };
  if (pages[id].route !== route) throw new Error(`route clash ${id}`);
  pages[id][locale] = { title: meta.title, description: meta.description, main, file };
}

const enHtml = stripDraft(applyNames(read("index.html")));
const zhHtml = stripDraft(applyNames(read("zh-hant.html")));
function chromeOf(html, locale) {
  const header = sliceBetween(html, /<a class="skip"/, /<main id="main">/);
  const footer = sliceBetween(html, /<footer class="site-footer">/, /<script>/);
  let chrome = rewriteLinks(header + footer, locale);
  chrome = chrome.replace(/src="assets\//g, 'src="/assets/');
  return chrome;
}
let enChrome = chromeOf(enHtml, "en");
let zhChrome = chromeOf(zhHtml, "zh-hant");
let hansChrome = chromeOf(enHtml, "zh-hans");
const footerHeadings = (html) => html.replace(/<h4>/g, "<h2>").replace(/<\/h4>/g, "</h2>");
enChrome = footerHeadings(enChrome);
zhChrome = footerHeadings(zhChrome);
hansChrome = footerHeadings(hansChrome);
const hansSwaps = [
  [">Products<", ">产品<"],
  [">Solutions<", ">方案<"],
  [">Services<", ">服务<"],
  [">Cases<", ">案例<"],
  [">About<", ">关于<"],
  ["Products →", "产品 →"],
  ["Solutions →", "方案 →"],
  ["Services →", "服务 →"],
  ["Book a 20-minute call", "预约 20 分钟咨询"],
  ["Join a seminar", "报名讲座"],
  [">Services</a>", ">服务</a>"],
  [">Group</a>", ">集团</a>"],
  [">Contact</a>", ">联系我们</a>"],
  [">Seminars</a>", ">讲座</a>"],
  [">Partners</a>", ">合作伙伴</a>"],
  [">Privacy</a>", ">隐私政策</a>"],
  [">Terms</a>", ">条款及细则</a>"],
  [">Cookies</a>", ">Cookie 政策</a>"],
  ["By industry", "By industry"],
];
for (const [a, b] of hansSwaps) hansChrome = hansChrome.split(a).join(b);
// Drop Traditional halves of bilingual chips; Tess does not supply this console sentence.
hansChrome = hansChrome.replace(/待確認：[^<]*/g, "");
hansChrome = hansChrome.replace(/〔待確認[^〕]*〕/g, "〔待确认〕");

const cssFiles = ["styles.css", "components.css", "v52.css", "finish-pages-t785u.css", "legal-pages-t789u.css", "new-pages-scoped.css", "remaining-pages-t789u.css", "service-details-t789u.css"];
let css = cssFiles.map((f) => fs.readFileSync(path.join(src, f), "utf8")).join("\n");
// Card hover must not animate box-shadow (existing performance check). Border colour still transitions.
css = css.replaceAll("transition:box-shadow .15s,border-color .15s", "transition:border-color .15s");
css = prefixCss(css);
css += `
.v52-chrome > .site-header{position:fixed;top:0;left:0;right:0;width:100%;transform:none !important}
html[data-scroll] .v52-chrome > .site-header{transform:none !important}
.v52-page{padding-top:var(--header-h,64px)}
.legacy-main{padding-top:76px}
@media(max-width:1023px){.legacy-main{padding-top:64px}}
:is(.v52-page,.v52-chrome) .footer-bottom a,:is(.v52-page,.v52-chrome) .site-footer h2 a{min-height:44px;display:inline-flex;align-items:center}
:is(.v52-page,.v52-chrome) .site-footer h2{color:#fff;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin:0 0 8px}
:is(.v52-page,.v52-chrome) .final .link-arrow{color:#fff}
:is(.v52-page,.v52-chrome) .pcard{transition:border-color .15s}
@media(max-width:720px){:is(.v52-page,.v52-chrome) .tbc{white-space:normal;overflow-wrap:anywhere;max-width:100%}}
@media (prefers-reduced-motion: reduce){
  :is(.v52-page,.v52-chrome),
  :is(.v52-page,.v52-chrome) *,
  :is(.v52-page,.v52-chrome) *::before,
  :is(.v52-page,.v52-chrome) *::after{
    animation-duration:.01ms !important;
    animation-iteration-count:1 !important;
    transition-duration:.01ms !important;
    scroll-behavior:auto !important;
  }
}
@media print{
  .v52-chrome .site-header,
  .v52-chrome .site-footer,
  .v52-chrome .sticky-bar,
  .v52-chrome .mobile-menu{display:none !important}
}
`;
fs.mkdirSync(path.dirname(cssOut), { recursive: true });
fs.writeFileSync(cssOut, css);
fs.writeFileSync(path.join(process.cwd(), "public/v52/hans-hero.css"), `
.c2-hero[data-lang="zh-hans"] h1{font-size:64px;line-height:1.18;letter-spacing:0}
.c2-hero[data-lang="zh-hans"] .c2-sub{line-height:1.6;letter-spacing:0}
.c2-hero[data-lang="zh-hans"] :is(.c2-call,.c2-scan,.c2-disc){letter-spacing:0}
.c2-hero[data-lang="zh-hans"] .c2-controls button{padding:0 18px}
@media(max-width:600px){
.c2-hero[data-lang="zh-hans"] h1{font-size:clamp(2.25rem,11.5vw,4rem);line-height:1.22}
}
`);

function tessHtml(file) {
  if (!file) return null;
  const raw = fs.readFileSync(path.join(tessRoot, file), "utf8");
  const lines = raw.split("\n");
  const kept = [];
  let skip = false;
  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith(">") || t.startsWith("<!--") || t.startsWith("# zh-hans") || t.startsWith("# ")) continue;
    if (/^##\s+/.test(t) && /确认消息|Sign-up|Upcoming seminars|Past events|CTAs|Internal|Claims/.test(t)) {
      skip = true;
      continue;
    }
    if (/^##\s+/.test(t)) skip = false;
    if (skip) continue;
    if (/DRAFT|未经批准|简中版本：|待确认：简中未经/.test(t) && !/〔待确认/.test(t)) continue;
    kept.push(line);
  }
  let body = kept.join("\n");
  body = body.replace(/我们收集 Threads、Instagram、Facebook 等平台的公开讨论，您的团队查看 dashboard 及 insights。/g, '<span lang="zh-Hant">公開來源範圍按項目評估，並以許可、平台規則及已確認接駁為前提。</span>');
  const blocks = body.split(/\n(?=## )/);
  const parts = ['<div class="tess-body">'];
  for (const block of blocks) {
    const heading = (block.match(/^##\s+(.+)/) || [])[1];
    let text = block.replace(/^##\s+.+\n/, "");
    text = text
      .replace(/^###\s+(.+)$/gm, "<h3>$1</h3>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/^\|.*\|$/gm, "")
      .replace(/^---$/gm, "");
    const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter((p) => p && !p.startsWith("|"));
    parts.push('<section class="sec"><div class="container">');
    if (heading) parts.push(`<div class="sec-head"><h2>${heading.replace(/</g, "")}</h2></div>`);
    for (const p of paras) {
      if (p.startsWith("<h3>")) parts.push(p);
      else parts.push(`<p>${p.replace(/\n/g, "<br>")}</p>`);
    }
    parts.push("</div></section>");
  }
  parts.push(`<section class="final"><div class="container"><a class="btn btn-primary btn-lg" href="mailto:business@fimmick.com">预约 20 分钟咨询</a></div></section>`);
  parts.push("</div>");
  return parts.join("");
}

const TESS = {
  home: "01-home.md",
  scan: "02-scan-geo.md",
  products: "03-products-overview.md",
  "products/geo": "03-products-geo.md",
  "products/website-cms": "03-products-ai-website.md",
  "products/social-listening": "03-products-social-listening.md",
  "products/aip": "03-products-aip.md",
  "products/customer-ops": "03-products-crm-ops.md",
  "products/property-tools": "03-products-property-tools.md",
  about: "04-about.md",
  solutions: "05-industries.md",
  "solutions/property": "05-industries-property.md",
  cases: "06-cases.md",
  "cases/property": "cases/case-01-property.md",
  "cases/b2b-exporter": "cases/case-02-b2b-exporter.md",
  "cases/hospitality": "cases/case-13-hospitality.md",
  "cases/education": "cases/case-15-education.md",
  "cases/food-and-beverage": "cases/case-20-food-and-beverage.md",
  "cases/cross-border-ecommerce": "cases/case-23-cross-border-ecommerce.md",
  partners: "08-partners.md",
  services: "09-services.md",
};

const hans = {};
for (const [id, file] of Object.entries(TESS)) {
  const html = tessHtml(file);
  const page = pages[id];
  hans[id] = {
    title: page?.["zh-hant"]?.title || page?.en?.title || "FIMMICK",
    description: page?.["zh-hant"]?.description || page?.en?.description || "",
    main: html,
    source: `zh-hans/${file}`,
  };
}

// Locked hero for zh-hans uses Tess strings that match the approved Traditional hero, not a converter.
const zhHero = pages.home["zh-hant"].main.match(/<section class="hero c2-hero"[\s\S]*?<\/section>/)[0];
let hansHero = zhHero
  .replace('data-lang="zh"', 'data-lang="zh-hans"')
  .replace("為 <span class=\"c2-ai\">AI</span> 時代而設的<br>AI 方案", "为 <span class=\"c2-ai\">AI</span> 时代而设的<br>AI 方案")
  .replace("AI 負責準備，決定權在您的團隊。", "AI 负责准备，决定权在您的团队。")
  .replace("預約 20 分鐘諮詢", "预约 20 分钟咨询")
  .replace("免費體檢您的網站", "免费体检您的网站")
  .replace("體檢量度的是就緒程度，並非 AI 實際提及次數，亦不保證被引用。", "体检量度的是就绪程度，并非 AI 实际提及次数，亦不保证被引用。")
  .replace('aria-label="開場動畫控制"', 'aria-label="Intro animation controls"')
  .replace("暫停動畫", "Pause animation")
  .replace("略過動畫", "Skip animation");
hans.home.main = hansHero + hans.home.main;
hans.home.hero = true;

// Seminars: Tess file has session cards and a success confirmation that t806s3866 forbids.
// No approved simplified Coming soon string exists in Tess, so zh-hans uses the English page.
/** English v5.2 bodies still carry approved Traditional 待確認 chips. Mark those chips so a Simplified page does not look machine-translated. */
function markTraditionalChips(html) {
  const marked = html.replace(/<span class="tbc">/g, '<span class="tbc" lang="zh-Hant">');
  // Gap pages are English. A bilingual label such as「來源」stays Traditional and is marked, not converted.
  return marked.replace(/<([a-z0-9]+)([^>]*)>([^<]*)</gi, (full, tag, attrs, text) => {
    if (/lang="(?:zh-Hant|en)/.test(attrs) || !/[㐀-鿿]/.test(text)) return full;
    const wrapped = text.replace(/[㐀-鿿]+/g, (run) => `<span lang="zh-Hant">${run}</span>`);
    return `<${tag}${attrs}>${wrapped}<`;
  });
}
hans.seminars = {
  title: pages.seminars.en.title,
  description: pages.seminars.en.description,
  main: markTraditionalChips(pages.seminars.en.main),
  source: "gap: Tess 07-seminars.md withheld (session cards and registration success conflict with t806s3866); English v5.2 Coming soon body",
};
hans["solutions/management"] = {
  title: pages["solutions/management"].en.title,
  description: pages["solutions/management"].en.description,
  main: markTraditionalChips(pages["solutions/management"].en.main),
  source: "gap: no Tess file and no existing main page",
};
hans["data-deletion"] = {
  title: pages["data-deletion"].en.title,
  description: pages["data-deletion"].en.description,
  main: markTraditionalChips(pages["data-deletion"].en.main),
  source: "gap: no Tess file and no existing main page",
};

const catalog = { pages, hans, chrome: { en: enChrome, "zh-hant": zhChrome, "zh-hans": hansChrome } };
applyT839(catalog);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "catalog.json"), JSON.stringify(catalog));

const termsEn = pages.terms.en.main;
const termsZh = pages.terms["zh-hant"].main;
const report = {
  pages: Object.keys(pages).sort(),
  hans: Object.fromEntries(Object.entries(hans).map(([k, v]) => [k, v.source])),
  termsEnSha: createHash("sha256").update(termsEn).digest("hex"),
  termsZhSha: createHash("sha256").update(termsZh).digest("hex"),
  calendly: JSON.stringify(catalog).toLowerCase().includes("calendly"),
  cssBytes: fs.statSync(cssOut).size,
};
fs.writeFileSync(path.join(outDir, "prepare-stats.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pages: report.pages.length, hans: Object.keys(hans).length, calendly: report.calendly, cssBytes: report.cssBytes }, null, 2));
