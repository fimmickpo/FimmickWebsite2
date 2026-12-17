/**
 * The closed vocabularies of the R9 content trees (docs/v52/R9-MIGRATION.md). Since the catalog bodies
 * were retired, content/v52/pages/*.json is the source of truth; tests/unit/r9-vocabulary.test.ts checks
 * every tree against these lists, so an edit cannot introduce an element, class, attribute or link the
 * family never had. To allow something new, add it here in the same commit, deliberately.
 *
 * Per family: element → allowed classes (null: no class) and allowed attributes; plus the extra link
 * patterns (on top of on-site paths and the business mailto) and the slot names.
 */
export const VOCABULARY = {
  products: {
    section: { classes: ["sec","prod-sec","final"], attrs: ["id"] },
    // 14 Dec 2026 (P11 zh-Hant product pages): reuse service comparison tables (table-wrap service-compare).
    table: { classes: ["data"], attrs: [] },
    thead: { classes: [null], attrs: [] },
    tbody: { classes: [null], attrs: [] },
    tr: { classes: [null], attrs: [] },
    th: { classes: [null], attrs: [] },
    td: { classes: [null], attrs: ["data-label"] },
    // 30 Nov 2026 (selling-page rewrite, Willy): pain cards reuse the v5.2 job cards (div.jobs-grid > article.job > h3 + p).
    div: { classes: ["table-wrap service-compare","container","sec-head","hero-ctas","ctas","lead","hitl-layout","tess-body","sl-correction-wrap","sl-generic-panel","sl-generic-label","jobs-grid"], attrs: ["role","aria-label"] },
    article: { classes: ["sl-correction-public","job"], attrs: [] },
    h1: { classes: ["scan-h1",null], attrs: [] },
    h2: { classes: [null], attrs: ["id"] },
    h3: { classes: [null], attrs: [] },
    p: { classes: ["note","hub-label","disclaimer",null], attrs: ["id"] },
    span: { classes: ["eyebrow","num",null], attrs: ["id"] },
    ul: { classes: ["bul",null], attrs: [] },
    ol: { classes: ["steps","hitl-flow"], attrs: [] },
    li: { classes: ["step","hitl-step","hitl-loop",null], attrs: [] },
    figure: { classes: ["still-figure"], attrs: [] },
    figcaption: { classes: [null], attrs: [] },
    a: { classes: ["btn btn-primary btn-lg","btn btn-secondary btn-lg","btn btn-secondary btn-ondark btn-lg","btn btn-secondary btn-sm","btn btn-primary","link-arrow",null], attrs: ["href","id"] },
    img: { classes: ["still","infographic","motion-fallback"], attrs: ["alt","aria-hidden","height","loading","src","width"] },
    video: { classes: ["motion-plate"], attrs: ["aria-label","loop","muted","playsinline","poster","preload"] },
    source: { classes: [null], attrs: ["src","type"] },
    b: { classes: [null], attrs: [] },
    strong: { classes: [null], attrs: [] },
    em: { classes: [null], attrs: [] },
  },
  solutions: {
    section: { classes: ["sec cp","cp-sec","cp-sec hub-sec","final cp-cta","sec","final"], attrs: ["aria-labelledby"] },
    div: { classes: ["container","cp-hero","ph cp-visual","sc-three","sc-col","svc-grid pk-grid","ptags","ctas","sec-head","tess-body","hitl-layout","lead"], attrs: ["role","aria-label"] },
    article: { classes: ["svc-card"], attrs: ["id"] },
    h1: { classes: ["scan-h1"], attrs: [] },
    h2: { classes: [null], attrs: ["id"] },
    h3: { classes: [null], attrs: ["id","lang"] },
    p: { classes: ["cp-client","pk-p","scn-pl","svc-name","svc-desc","note","disclaimer","eyebrow",null], attrs: ["lang"] },
    span: { classes: ["eyebrow","scn-label",null], attrs: ["id","style"] },
    ul: { classes: ["svc-bul","bul"], attrs: ["lang"] },
    a: { classes: ["link-arrow","ptag","btn btn-primary btn-lg","btn btn-secondary btn-ondark btn-lg",null], attrs: ["href","lang"] },
    strong: { classes: [null], attrs: [] },
    ol: { classes: ["hitl-flow"], attrs: [] },
    li: { classes: ["hitl-step","hitl-loop",null], attrs: [] },
    b: { classes: [null], attrs: [] },
    img: { classes: ["infographic","motion-fallback"], attrs: ["alt","aria-hidden","height","loading","src","width"] },
    video: { classes: ["motion-plate"], attrs: ["aria-label","loop","muted","playsinline","poster","preload"] },
    source: { classes: [null], attrs: ["src","type"] },
  },
  legal: {
    div: { classes: ["legal-wrap",null], attrs: [] },
    article: { classes: [null], attrs: ["id","lang","data-source-file"] },
    section: { classes: [null], attrs: [] },
    h1: { classes: [null], attrs: ["lang"] },
    h2: { classes: [null], attrs: [] },
    p: { classes: [null], attrs: ["lang"] },
    ul: { classes: [null], attrs: [] },
    li: { classes: [null], attrs: [] },
    a: { classes: [null], attrs: ["href"] },
    strong: { classes: [null], attrs: [] },
  },
  hubs: {
    table: { classes: ["data"], attrs: [] },
    thead: { classes: [null], attrs: [] },
    tbody: { classes: [null], attrs: [] },
    tr: { classes: [null], attrs: [] },
    th: { classes: [null], attrs: [] },
    td: { classes: [null], attrs: ["data-label"] },
    // 6 Dec 2026 (solutions hub redesign): the hub is four sections (sec sol-why / sol-roles / sol-segs); industry and team entries are article.seg-card in div.seg-grid.
    a: { classes: ["btn btn-primary","btn btn-primary btn-lg","btn btn-secondary","btn btn-secondary btn-lg","btn btn-secondary btn-ondark btn-lg","btn btn-secondary btn-sm","card-title","link-arrow","link-arrow case-link","link-arrow scenario-expansion-link","ptag",null], attrs: ["aria-label","href","id","lang"] },
    article: { classes: ["seg-card","ccard","ccard scn-card","pcard","pcard pcard-concept","pcard pcard-hub","scenario-public","svc-card",null], attrs: ["id"] },
    b: { classes: [null], attrs: [] },
    button: { classes: ["fchip"], attrs: ["aria-pressed","disabled","type"] },
    div: { classes: ["table-wrap service-compare","table-wrap","ads-support","cards c3","cards c3 product-job-grid","cards c3 scn-grid scn-grid-industry","cards c3 scn-grid scn-grid-team","cards sol-grid","why-grid","seg-grid","case-top","ccard-body","container","container hero-grid","ctas","detail-wrap","filter","filters","hero-ctas","lead","hitl-layout","pcard-top","ph hero-visual","ph scn-ph","prod-group","ptags","scenario-expansions-t789u","scn-group","sec-head","service-cta","signoff","stripe","svc-grid","tess-body",null], attrs: ["aria-hidden","aria-label","id","role"] },
    h1: { classes: ["scan-h1",null], attrs: [] },
    h2: { classes: ["who-ghead",null], attrs: ["id","lang"] },
    h3: { classes: [null], attrs: ["id","lang"] },
    li: { classes: ["hitl-step","hitl-loop",null], attrs: [] },
    p: { classes: ["brandline-hero","eyebrow","hub-label","lede","note","disclaimer","scenario-scope","scn-pl","service-scope-note","sl-correction-pending","svc-contact","svc-desc","svc-dir-next","svc-gen","svc-name","workspace-boundary",null], attrs: ["lang"] },
    section: { classes: ["final","hero","prod-sec","scenario-expansion","sec","sec sol-why","sec sol-roles","sec sol-segs","sec svc-directory","svc-group"], attrs: ["data-scenario","id"] },
    ol: { classes: ["hitl-flow"], attrs: [] },
    img: { classes: ["infographic","motion-fallback"], attrs: ["alt","aria-hidden","height","loading","src","width"] },
    video: { classes: ["motion-plate"], attrs: ["aria-label","loop","muted","playsinline","poster","preload"] },
    source: { classes: [null], attrs: ["src","type"] },
    span: { classes: ["basis","dd-icon","eyebrow","flbl","meta","ptag","svc-num","num",null], attrs: ["aria-hidden"] },
    strong: { classes: [null], attrs: [] },
    ul: { classes: ["bul","case-list","svc-bul","svc-dir",null], attrs: ["lang"] },
  },
  forms: {
    a: { classes: ["btn btn-primary btn-lg","btn btn-secondary","link-arrow"], attrs: ["aria-disabled","href","id","role","tabindex"] },
    b: { classes: [null], attrs: [] },
    button: { classes: ["btn btn-primary btn-lg"], attrs: ["disabled","id","type"] },
    div: { classes: ["contact-intents","container","field","hero-ctas","lead","sec-head","source-copy","tess-body",null], attrs: ["data-source","id"] },
    h1: { classes: ["scan-h1"], attrs: [] },
    h2: { classes: [null], attrs: [] },
    input: { classes: [null], attrs: ["id","placeholder","type"] },
    label: { classes: [null], attrs: ["for"] },
    li: { classes: [null], attrs: [] },
    img: { classes: ["infographic"], attrs: ["alt","aria-hidden","height","loading","src","width"] },
    p: { classes: ["hint","note",null], attrs: [] },
    section: { classes: ["final","prod-sec","sec"], attrs: [] },
    span: { classes: ["eyebrow"], attrs: [] },
    strong: { classes: [null], attrs: [] },
    ul: { classes: ["bul"], attrs: [] },
  },
  home: {
    a: { classes: ["btn btn-primary c2-call","c2-scan","card-title","btn btn-secondary btn-sm","who-card","link-arrow","link-arrow case-link","btn btn-secondary btn-lg","btn btn-primary btn-lg","btn btn-secondary btn-ondark btn-lg",null], attrs: ["href","id","lang"] },
    article: { classes: ["job","way","pcard","pcard pcard-hub","pcard pcard-concept","ccard"], attrs: [] },
    b: { classes: [null], attrs: [] },
    br: { classes: [null], attrs: [] },
    button: { classes: ["c2-pause","c2-skip"], attrs: ["type"] },
    canvas: { classes: [null], attrs: ["aria-hidden","id"] },
    div: { classes: ["c2-copy","c2-ctas","c2-controls","c2-ticks","container","sec-head","jobs-grid","cards c3","pcard-top","who-group","who-grid who-grid-industry","who-grid who-grid-team","ccard-body","case-top","signoff","partners-head","sem-box","sem-label","ctas","hitl-layout","ways-grid","way-links","job-links",null], attrs: ["aria-hidden","aria-label","hidden","role"] },
    h1: { classes: [null], attrs: ["id"] },
    h2: { classes: [null], attrs: [] },
    h3: { classes: ["who-ghead",null], attrs: [] },
    i: { classes: [null], attrs: [] },
    ol: { classes: ["jobs-grid jobs-flow","hitl-flow","loop-grid","loop-steps",null], attrs: [] },
    // 4 Dec 2026 (sales-pass corpus): "Two ways in" and "Three high-value business loops" were plain bullet lists.
    // 6 Dec 2026 (home redesign): they are now track cards (article.way) and loop cards (li.loop, ol.loop-steps).
    // 6 Dec 2026 (home next steps): each job ends in a link (div.job-links); the solutions section is section.solutions.
    ul: { classes: ["bul"], attrs: [] },
    li: { classes: ["job","loop","hitl-step","hitl-loop",null], attrs: [] },
    p: { classes: ["c2-sub","c2-disc","c2-scene","hub-label","note","disclaimer","eyebrow","partners-line",null], attrs: ["aria-hidden","style"] },
    path: { classes: [null], attrs: ["d"] },
    section: { classes: ["hero c2-hero","jobs","ways","loops","catalog","solutions","industries","partners","seminar","final",null], attrs: ["aria-labelledby","data-lang","data-orb","id","tabindex"] },
    span: { classes: ["c2-circle","c2-rule","c2-ai","c2-scroll","nowrap","num","eyebrow","dd-icon","who-t","who-p","meta","basis","tag tag-free","ptag",null], attrs: ["aria-hidden","id"] },
    svg: { classes: [null], attrs: ["viewBox","fill","stroke","stroke-width","aria-hidden"] },
    video: { classes: ["c2-video","motion-plate"], attrs: ["aria-hidden","aria-label","data-desktop","data-mobile","data-poster-desktop","data-poster-mobile","data-webm","loop","muted","playsinline","poster","preload","tabindex"] },
    img: { classes: ["c2-poster","infographic","motion-fallback"], attrs: ["alt","aria-hidden","decoding","fetchpriority","height","loading","src","width"] },
    source: { classes: [null], attrs: ["src","type"] },
  },
  chrome: {
    a: { classes: ["btn btn-primary","btn btn-primary btn-sm header-cta","btn btn-secondary btn-sm","dd-link","dd-slink","hdr-search","link-arrow","logo","mm-row","nav-link","sb-secondary","skip",null], attrs: ["aria-label","href"] },
    b: { classes: [null], attrs: [] },
    br: { classes: [null], attrs: [] },
    button: { classes: ["hamburger","mm-close","mm-row","nav-link"], attrs: ["aria-controls","aria-expanded","aria-label"] },
    div: { classes: ["container","container header-inner","dd-col","dd-foot","dropdown dd-about","dropdown dd-products","dropdown dd-resources","dropdown dd-services","dropdown dd-solutions","footer-bottom","footer-brand","footer-entry-links","footer-grid","mm-body","mm-group","mm-group is-collapsed","mm-pinned","mm-top","mobile-menu","nav-item","sticky-bar",null], attrs: ["aria-label","aria-modal","id","role"] },
    footer: { classes: ["site-footer"], attrs: [] },
    h2: { classes: [null], attrs: [] },
    header: { classes: ["site-header"], attrs: ["id"] },
    img: { classes: [null], attrs: ["alt","height","src","width"] },
    li: { classes: ["mm-note",null], attrs: [] },
    nav: { classes: ["nav-desktop"], attrs: ["aria-label"] },
    p: { classes: ["brandline","dd-ghead","dd-note",null], attrs: [] },
    small: { classes: [null], attrs: [] },
    span: { classes: ["chev","copy","dd-desc","dd-icon","dd-num","dd-title","dd-txt","fgroup","hdr-search-icon","logo-chip",null], attrs: ["aria-hidden","lang"] },
    ul: { classes: ["mm-sub",null], attrs: ["id"] },
  },
};

export const LINKS = {
  products: [],
  solutions: [],
  legal: [/^mailto:info@fimmick\.com$/, /^https:\/\/www\.aboutcookies\.org$/],
  // 2 Dec 2026 (products hub regrouped by job): the hero's jump index to the six product groups.
  hubs: [/^tel:\+85236225388$/, /^#scenario-copy-[a-z]+$/, /^#pg-[a-z-]+$/],
  forms: [/^tel:\+85236225388$/, /^#results-call$/, /^#geo-scan$/],
  home: [],
  chrome: [/^#main$/, /^tel:\+85236225388$/],
};

export const SLOTS = { products: ["product-demo", "product-film", "product-video-studio"], solutions: ["photo-review-desk", "photo-workshop-wall", "photo-specialist-studio", "photo-specialist-desk", "photo-property-gallery", "photo-retail-counter", "photo-hotel-desk", "photo-proposal-table", "photo-community-event", "photo-night-table"], legal: [], hubs: ["photo-review-desk", "photo-workshop-wall", "photo-specialist-studio", "photo-specialist-desk", "photo-property-gallery", "photo-retail-counter", "photo-hotel-desk", "photo-proposal-table", "photo-community-event", "photo-night-table", "product-preview-geo", "product-preview-aip", "product-preview-crm-ops"], forms: ["scan-form", "booking-form", "geo-scan"], home: ["proof"], chrome: ["lang", "mm-lang", "cookie-settings"] };

const DEFAULT_LINKS = [/^\//, /^mailto:business@fimmick\.com$/];
/** Node keys → the HTML attribute they stand for. */
const KEY_ATTR = { id: "id", role: "role", lang: "lang", style: "style", label: "aria-label", labelledby: "aria-labelledby", sourceFile: "data-source-file", href: "href" };
const STRUCTURAL = new Set(["el", "cls", "c", "attrs", "book"]);

/** Every problem in a family's tree, as readable strings (empty: valid). */
export function treeProblems(family, nodes, where = family) {
  const vocab = VOCABULARY[family];
  const links = [...DEFAULT_LINKS, ...LINKS[family]];
  const problems = [];
  const walk = (list, path) => {
    for (const [i, node] of list.entries()) {
      const at = `${path}[${i}]`;
      if (typeof node === "string") continue;
      if ("slot" in node) {
        if (!SLOTS[family].includes(node.slot)) problems.push(`${at}: slot "${node.slot}" is not allowed`);
        continue;
      }
      if ("faq" in node) {
        for (const item of node.faq) if (typeof item.q !== "string" || typeof item.a !== "string" || !item.q || !item.a) problems.push(`${at}: faq item needs q and a`);
        continue;
      }
      const rule = vocab[node.el];
      if (!rule) {
        problems.push(`${at}: element <${node.el}> is not in the ${family} vocabulary`);
        continue;
      }
      if (!rule.classes.includes(node.cls ?? null)) problems.push(`${at}: <${node.el} class="${node.cls}"> is not allowed`);
      for (const key of Object.keys(node)) {
        if (STRUCTURAL.has(key)) continue;
        const attr = KEY_ATTR[key];
        if (!attr) problems.push(`${at}: unknown key "${key}"`);
        else if (!rule.attrs.includes(attr)) problems.push(`${at}: attribute ${attr} on <${node.el}> is not allowed`);
      }
      for (const attr of Object.keys(node.attrs ?? {})) if (!rule.attrs.includes(attr)) problems.push(`${at}: attribute ${attr} on <${node.el}> is not allowed`);
      if (node.el === "a") {
        if (node.book && node.href) problems.push(`${at}: a link is either book or href`);
        if (node.href && !links.some((re) => re.test(node.href))) problems.push(`${at}: link ${node.href} is not allowed`);
        if (!node.book && !node.href && node.attrs?.["aria-disabled"] !== "true") problems.push(`${at}: link without href`);
      } else if (node.book || node.href) problems.push(`${at}: only links take href or book`);
      if (node.c) walk(node.c, `${at}.c`);
    }
  };
  walk(nodes, where);
  return problems;
}
