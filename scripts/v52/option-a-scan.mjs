#!/usr/bin/env node
/**
 * Option A launch scope: the site no longer advertises an instant GEO scan.
 * /scan becomes a GEO readiness consultation request page, and every public CTA to
 * /scan is renamed to match. Product GEO capability copy stays in products.json;
 * this script changes only the consultation journey and its metadata.
 *
 *   node scripts/v52/option-a-scan.mjs          apply
 *   node scripts/v52/option-a-scan.mjs --check  fail if any change is still needed
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const catalogPath = "content/v52/catalog.json";
const serialize = (rel, value) => `${JSON.stringify(value, null, rel === catalogPath ? 0 : 2)}\n`;
const checkOnly = process.argv.includes("--check");

const CTA = {
  en: "Request a GEO consultation",
  "zh-hant": "預約 GEO 就緒度諮詢",
  "zh-hans": "预约 GEO 就绪度咨询",
};

const scanLang = {
  en: {
    h1: "GEO readiness consultation: know what to fix first.",
    lead: "Talk to FIMMICK about how ready your website is for AI search and which changes to consider first. This is a 20-minute consultation, not an instant scan or automatic report.",
    cta: CTA.en,
    formH2: "Talk through your readiness with us.",
    formP: "Leave your details to request a 20-minute consultation. We will discuss your website's GEO readiness and the fixes to start with; a meeting is arranged only when we confirm a time by email.",
    hint: 'If you arrived through a partner, tick "Referred by partner".',
    coverH2: "What the consultation covers",
    cover: [
      ["Your website address and public signals.", "We start with the site you share and publicly available files such as robots.txt, llms.txt and your sitemap."],
      ["Practical fixes to consider.", "The conversation can cover AI-readable summaries (llms.txt), crawler access in robots.txt and FAQ structured data, and which changes your team should consider first."],
      ["Scope.", "A 20-minute call is an initial discussion and does not examine every page or replace a full technical audit."],
    ],
    privacyH2: "How we handle your information",
    privacyP: "We use the website address and contact details you submit only to prepare for and respond to this consultation, unless you separately opt in to updates. The two consents are separate.",
    meaningH2: "What GEO readiness means",
    meaningP: "GEO readiness describes how well a website is set up to be found and understood by AI search. This consultation is an initial discussion of that readiness; it does not measure how often AI tools mention your business, and it does not guarantee citations, rankings or business results.",
    faqs: [
      ["Is this an instant scan?", "No. This is a 20-minute consultation with our team. There is no instant scan, dashboard or automatic PDF report on this page."],
      ["What do I get by leaving my details?", "A 20-minute consultation, where we discuss your website's GEO readiness and the fixes to start with."],
      ["Do I need an account or sign-up?", "No. You do not need an account to request a consultation."],
      ["Can partners request a consultation for their clients?", "Yes. Partners can request a GEO readiness consultation for their clients."],
      ["Does the consultation cover my whole website?", "No. A 20-minute call is an initial discussion of publicly available signals such as robots.txt, llms.txt and your sitemap; it does not review every page."],
      ["Does this guarantee AI citations or rankings?", "No. It can help your team understand readiness, but it does not guarantee citations, rankings or business results."],
      ["Who applies the fixes?", "Your web team reviews and applies them. If you would like help, book a 20-minute consultation."],
    ],
  },
  "zh-hant": {
    h1: "GEO 就緒度諮詢：先了解應優先處理的修正。",
    lead: "與 FIMMICK 討論您的網站對 AI 搜尋的就緒情況，以及應優先考慮的修改。這是一節 20 分鐘諮詢，並非即時掃描或自動報告。",
    cta: CTA["zh-hant"],
    formH2: "與我們討論網站的就緒情況。",
    formP: "留下聯絡資料，即可申請 20 分鐘諮詢。我們會與您討論網站的 GEO 就緒情況及應先處理的修正；雙方以電郵確認時間後，才算是已安排會面。",
    hint: "如您經合作夥伴介紹，請剔選「經合作夥伴轉介」。",
    coverH2: "諮詢涵蓋的內容",
    cover: [
      ["您的網站及公開訊號。", "我們由您提供的網站開始，查看 robots.txt、llms.txt 及網站地圖等公開檔案。"],
      ["可考慮的實際修正。", "討論可涵蓋供 AI 讀取的摘要（llms.txt）、robots.txt 的爬蟲存取設定及 FAQ 結構化資料，以及您的團隊應先考慮哪些修改。"],
      ["範圍。", "20 分鐘諮詢屬初步討論，不會逐頁檢查網站，亦不代替完整的技術審核。"],
    ],
    privacyH2: "我們如何處理您的資料",
    privacyP: "我們只會使用您提交的網站地址及聯絡資料，以準備及回覆是次諮詢；除非您另行同意，否則不會向您發送推廣資訊。兩項同意分開處理。",
    meaningH2: "GEO 就緒程度是甚麼",
    meaningP: "GEO 就緒程度反映網站是否準備好被 AI 搜尋找到及理解。本諮詢屬就緒程度的初步討論，並不量度 AI 工具實際提及您業務的次數，亦不保證被引用、排名或任何業務成果。",
    faqs: [
      ["這是否即時掃描？", "不是。這是一節與我們團隊進行的 20 分鐘諮詢；本頁不提供即時掃描、儀表板或自動 PDF 報告。"],
      ["留下聯絡資料有何得益？", "我們會與您進行 20 分鐘諮詢，討論網站的 GEO 就緒情況及應先處理的修正。"],
      ["進行諮詢是否需要帳戶或註冊？", "不需要。申請諮詢毋須帳戶。"],
      ["合作夥伴可否為客戶申請諮詢？", "可以。合作夥伴可為其客戶申請 GEO 就緒度諮詢。"],
      ["諮詢是否涵蓋整個網站？", "不會。20 分鐘諮詢只會初步討論 robots.txt、llms.txt 及網站地圖等公開訊號，不會逐頁審閱整個網站。"],
      ["這是否保證 AI 引用或排名？", "不是。諮詢有助您的團隊了解就緒程度，但不保證被引用、排名或任何業務成果。"],
      ["由誰套用修正？", "由您的網站團隊審閱及套用。如需協助，歡迎預約 20 分鐘諮詢。"],
    ],
  },
  "zh-hans": {
    h1: "GEO 就绪度咨询：先了解应优先处理的修正。",
    lead: "与 FIMMICK 讨论您的网站对 AI 搜索的就绪情况，以及应优先考虑的修改。这是一次 20 分钟咨询，并非即时扫描或自动报告。",
    cta: CTA["zh-hans"],
    formH2: "与我们讨论网站的就绪情况。",
    formP: "留下联系资料，即可申请 20 分钟咨询。我们会与您讨论网站的 GEO 就绪情况及应先处理的修正；双方通过邮件确认时间后，才算已安排会面。",
    hint: "如您经合作伙伴介绍，请勾选「经合作伙伴转介」。",
    coverH2: "咨询涵盖的内容",
    cover: [
      ["您的网站及公开信号。", "我们从您提供的网站开始，查看 robots.txt、llms.txt 及网站地图等公开文件。"],
      ["可考虑的实际修正。", "讨论可涵盖供 AI 读取的摘要（llms.txt）、robots.txt 的爬虫访问设置及 FAQ 结构化数据，以及您的团队应优先考虑哪些修改。"],
      ["范围。", "20 分钟咨询属于初步讨论，不会逐页检查网站，也不能代替完整的技术审核。"],
    ],
    privacyH2: "我们如何处理您的资料",
    privacyP: "我们只会使用您提交的网站地址及联系资料，以准备及回复本次咨询；除非您另行同意，否则不会向您发送推广信息。两项同意分开处理。",
    meaningH2: "GEO 就绪程度是什么",
    meaningP: "GEO 就绪程度反映网站是否准备好被 AI 搜索找到及理解。本咨询属于就绪程度的初步讨论，并不衡量 AI 工具实际提及您业务的次数，也不保证被引用、排名或任何业务成果。",
    faqs: [
      ["这是即时扫描吗？", "不是。这是一次与我们的团队进行的 20 分钟咨询；本页不提供即时扫描、仪表板或自动 PDF 报告。"],
      ["留下联系资料有什么好处？", "我们会与您进行 20 分钟咨询，讨论网站的 GEO 就绪情况及应先处理的修正。"],
      ["进行咨询是否需要账户或注册？", "不需要。申请咨询无需账户。"],
      ["合作伙伴可否为客户申请咨询？", "可以。合作伙伴可为其客户申请 GEO 就绪度咨询。"],
      ["咨询是否涵盖整个网站？", "不会。20 分钟咨询只会初步讨论 robots.txt、llms.txt 及网站地图等公开信号，不会逐页审阅整个网站。"],
      ["这是否保证 AI 引用或排名？", "不是。咨询有助您的团队了解就绪程度，但不保证被引用、排名或任何业务成果。"],
      ["由谁应用修正？", "由您的网站团队审阅及应用。如需协助，欢迎预约 20 分钟咨询。"],
    ],
  },
};

const scanTree = (t) => [
  {
    el: "section",
    cls: "sec",
    c: [
      {
        el: "div",
        cls: "container",
        c: [
          {
            el: "div",
            cls: "sec-head",
            c: [
              { el: "span", cls: "eyebrow", c: ["GEO"] },
              { el: "h1", cls: "scan-h1", c: [t.h1] },
              { el: "p", c: [t.lead] },
              {
                el: "div",
                cls: "hero-ctas",
                c: [{ el: "a", cls: "btn btn-primary btn-lg", id: "hero-cta", href: "#results-call", c: [t.cta] }],
              },
            ],
          },
          {
            el: "div",
            cls: "lead",
            id: "results-call",
            c: [
              { el: "h2", c: [t.formH2] },
              { el: "p", c: [t.formP] },
              { el: "p", cls: "hint", c: [t.hint] },
              { slot: "scan-form" },
            ],
          },
          {
            el: "section",
            cls: "prod-sec",
            c: [
              { el: "h2", c: [t.coverH2] },
              { el: "ul", cls: "bul", c: t.cover.map(([b, rest]) => ({ el: "li", c: [{ el: "b", c: [b] }, ` ${rest}`] })) },
            ],
          },
          { el: "section", cls: "prod-sec", c: [{ el: "h2", c: [t.privacyH2] }, { el: "p", c: [t.privacyP] }] },
          { el: "section", cls: "prod-sec", c: [{ el: "h2", c: [t.meaningH2] }, { el: "p", c: [t.meaningP] }] },
          { el: "section", cls: "prod-sec", c: [{ el: "h2", c: ["FAQ"] }, { faq: t.faqs.map(([q, a]) => ({ q, a })) }] },
        ],
      },
    ],
  },
];

const NEW_SCAN = {
  en: scanTree(scanLang.en),
  "zh-hant": scanTree(scanLang["zh-hant"]),
  "zh-hans": scanTree(scanLang["zh-hans"]),
};

const replacements = [
  ["Start a GEO readiness scan", "Request a GEO consultation"],
  ["開始 GEO 就緒度體檢", "預約 GEO 就緒度諮詢"],
  ["开始 GEO 就绪度体检", "预约 GEO 就绪度咨询"],
  [
    "For product enquiries, book a 20-minute call, or start with a GEO readiness scan. For anything else, email us at business@fimmick.com.",
    "For product enquiries, book a 20-minute call, or request a GEO consultation. For anything else, email us at business@fimmick.com.",
  ],
  [
    "如有產品查詢，可預約 20 分鐘諮詢，或以 GEO 就緒度體檢開始。其他事宜，請電郵至 business@fimmick.com。",
    "如有產品查詢，可預約 20 分鐘諮詢，或申請 GEO 就緒度諮詢。其他事宜，請電郵至 business@fimmick.com。",
  ],
  [
    "如有产品查询，可先进行 GEO 就绪度体检，或预约 20 分钟咨询。其他事宜，请发送电子邮件至 business@fimmick.com。",
    "如有产品查询，可先申请 GEO 就绪度咨询，或预约 20 分钟咨询。其他事宜，请发送电子邮件至 business@fimmick.com。",
  ],
  ["GEO readiness scan for your clients.", "GEO readiness consultation for your clients."],
  [" You can run the GEO readiness scan for your own clients.", " You can request a GEO readiness consultation for your own clients."],
  [
    "Products your customers can start with quickly, beginning with the GEO readiness scan. Sector focus includes property and healthcare: tools for property teams, and AI-readiness work for healthcare. We will walk you through how delivery works.",
    "Products your customers can start with quickly, beginning with a GEO readiness consultation. Sector focus includes property and healthcare: tools for property teams, and AI-readiness work for healthcare. We will walk you through how delivery works.",
  ],
  ["為客戶進行 GEO 就緒度體檢。", "為客戶安排 GEO 就緒度諮詢。"],
  ["您可為客戶進行 GEO 就緒度體檢。", "您可為客戶申請 GEO 就緒度諮詢。"],
  [
    "客戶可迅速上手的產品，並以 GEO 就緒度體檢作為起點。行業重點包括地產及醫療：為地產團隊提供工具，並為醫療機構提供 AI 搜尋就緒度工作。我們會向您講解交付安排。",
    "客戶可迅速上手的產品，並以 GEO 就緒度諮詢作為起點。行業重點包括地產及醫療：為地產團隊提供工具，並為醫療機構提供 AI 搜尋就緒度工作。我們會向您講解交付安排。",
  ],
  ["为客户进行 GEO 就绪度体检。", "为客户安排 GEO 就绪度咨询。"],
  ["您可为客户进行 GEO 就绪度体检。", "您可为客户申请 GEO 就绪度咨询。"],
  ["客户可迅速上手的产品，并以 GEO 就绪度体检作为起点。", "客户可迅速上手的产品，并以 GEO 就绪度咨询作为起点。"],
  [" 开始 GEO 就绪度体检", " 预约 GEO 就绪度咨询"],
  [
    "與我們合作，將 FIMMICK 產品帶給您的客戶；我們會向您講解合作如何運作。客戶可迅速上手的產品，並以 GEO 就緒度體檢作為起點。",
    "與我們合作，將 FIMMICK 產品帶給您的客戶；我們會向您講解合作如何運作。客戶可迅速上手的產品，並以 GEO 就緒度諮詢作為起點。",
  ],
  [
    "与我们合作，将 FIMMICK 产品带给您的客户，合作方式可以详谈。客户可迅速上手的产品，并以 GEO 就绪度体检作为起点。",
    "与我们合作，将 FIMMICK 产品带给您的客户，合作方式可以详谈。客户可迅速上手的产品，并以 GEO 就绪度咨询作为起点。",
  ],
];

function replaceStrings(value, changed) {
  if (typeof value === "string") {
    let next = value;
    for (const [from, to] of replacements) next = next.replaceAll(from, to);
    if (next !== value) changed.count++;
    return next;
  }
  if (Array.isArray(value)) return value.map((v) => replaceStrings(v, changed));
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) value[k] = replaceStrings(v, changed);
  }
  return value;
}

let pending = 0;
const update = (rel, mutator) => {
  const file = path.join(root, rel);
  const raw = fs.readFileSync(file, "utf8");
  const next = structuredClone(JSON.parse(raw));
  mutator(next);
  const out = serialize(rel, next);
  if (raw !== out) {
    pending++;
    if (checkOnly) console.log(`option-a-scan: ${rel} needs updating`);
    else fs.writeFileSync(file, out);
  }
};

update("content/v52/pages/forms.json", (doc) => {
  doc.scan = NEW_SCAN;
});

for (const rel of ["content/v52/pages/home.json", "content/v52/pages/hubs.json", "content/v52/pages/cases.json", "content/v52/meta-descriptions.json"]) {
  update(rel, (doc) => {
    const changed = { count: 0 };
    replaceStrings(doc, changed);
  });
}

update("content/v52/catalog.json", (doc) => {
  doc.pages.scan.en.title = "GEO readiness consultation: know what to fix first | FIMMICK";
  doc.pages.scan.en.description = "Talk to FIMMICK about how ready your website is for AI search and which changes to consider first. A 20-minute consultation, not an instant scan.";
  doc.pages.scan["zh-hant"].title = "GEO 就緒度諮詢：先了解應優先處理的修正 | FIMMICK";
  doc.pages.scan["zh-hant"].description = "與 FIMMICK 討論您的網站對 AI 搜尋的就緒情況，以及應優先考慮的修改。這是一節 20 分鐘諮詢，並非即時掃描或自動報告。";
  doc.hans.scan.title = "GEO 就绪度咨询：先了解应优先处理的修正 | FIMMICK";
  doc.hans.scan.description = "与 FIMMICK 讨论您的网站对 AI 搜索的就绪情况，以及应优先考虑的修改。这是一次 20 分钟咨询，并非即时扫描或自动报告。";
});

if (checkOnly) {
  if (pending) {
    console.error(`option-a-scan: ${pending} file(s) out of date`);
    process.exit(1);
  }
  console.log("option-a-scan: up to date");
} else {
  console.log(`option-a-scan: updated ${pending} file(s)`);
}
