#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as OpenCC from "opencc-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const checkOnly = process.argv.includes("--check");
const formsPath = "content/v52/pages/forms.json";
const catalogPath = "content/v52/catalog.json";

const convert = OpenCC.Converter({ from: "hk", to: "cn" });
const phrases = [
  ["著名", "著名"], ["顯著", "显著"], ["著作", "著作"], ["名著", "名著"], ["原著", "原著"], ["土著", "土著"],
  ["編著", "编著"], ["論著", "论著"], ["專著", "专著"], ["著稱", "著称"], ["卓著", "卓著"], ["甚麼", "什么"],
  ["回覆", "回复"], ["反覆", "反复"], ["答覆", "答复"], ["質素", "质量"], ["搜尋", "搜索"], ["預設", "默认"],
  ["介面", "界面"], ["程式", "程序"], ["影片", "视频"], ["檔案", "文件"], ["存取", "访问"], ["登入", "登录"],
  ["電郵", "邮件"], ["資訊", "信息"], ["軟件", "软件"], ["帳戶", "账户"], ["紀錄", "记录"], ["部份", "部分"],
  ["透過", "通过"], ["營運", "运营"], ["睇樓預約", "看房预约"], ["放進袋中", "放进包里"],
];
const escapedPhrase = phrases
  .map(([from]) => from)
  .sort((a, b) => b.length - a.length)
  .map((item) => item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|");
const phraseMap = new Map(phrases);
const phrasePattern = new RegExp(escapedPhrase, "g");

function toHans(text) {
  const kept = [];
  const masked = text.replace(phrasePattern, (match) => {
    kept.push(phraseMap.get(match));
    return `\u0000${kept.length - 1}\u0000`;
  });
  const converted = [...masked]
    .map((char) => (char === "著" ? "着" : convert(char)))
    .join("");
  return converted.replace(/\u0000(\d+)\u0000/g, (_, index) => kept[Number(index)]);
}

function toHansTree(value) {
  if (typeof value === "string") return toHans(value);
  if (Array.isArray(value)) return value.map(toHansTree);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, toHansTree(item)]),
    );
  }
  return value;
}

const SCAN = {
  en: {
    h1: "Free GEO readiness scan: see what to fix first.",
    lead: "Enter a public website address to run up to 20 checks and see a point-in-time score, grade and prioritised fixes. The scan covers the site's homepage and public files, requires no signup, and does not execute page JavaScript or access private pages. You can also request an optional 20-minute consultation.",
    ctaScan: "Run the free GEO scan",
    ctaConsult: "Request a GEO consultation",
    scanH2: "Run the free scan",
    consultH2: "Talk through your readiness with us.",
    consultP: "Leave your details to request an optional 20-minute consultation. We will discuss your website's GEO readiness and the fixes to start with; a meeting is arranged only when we confirm a time by email.",
    consultHint: 'If you arrived through a partner, tick "Referred by partner".',
    coverH2: "What the free scan checks",
    cover: [
      [
        "Public homepage and files.",
        "We read the website homepage HTML and public files such as robots.txt, llms.txt and sitemap.xml where they exist.",
      ],
      [
        "Up to 20 checks.",
        "Checks cover crawl policy, bot access, metadata, structured data, FAQ, canonical, internal links, freshness, extractability and chunkability, plus citation, factual and topical signals when the optional providers are available.",
      ],
      [
        "Scope and limits.",
        "The scan is free and requires no signup. It does not log in, execute page JavaScript, measure actual AI citations or rankings, or guarantee business results. A 20-minute consultation is optional.",
      ],
    ],
    privacyH2: "How we handle your information",
    privacyP:
      "The scan is stateless: this site does not create an account or save the result to a database. The submitted address is fetched from the public internet; validated sitemap URLs and page excerpts may be sent to OpenRouter for provider-backed checks, and domain names to Wikipedia and Tranco for authority lookups. The separate consultation form below sends your contact details only when you submit it, and the two consents are separate.",
    meaningH2: "What GEO readiness means",
    meaningP:
      "GEO readiness describes how well a website is set up to be found and understood by AI search. This scan is a point-in-time diagnostic of public signals; it does not measure how often AI tools mention your business, and it does not guarantee citations, rankings or business results.",
    faqs: [
      ["Is the scan free?", "Yes. The scan is free and requires no signup or account. You can also request an optional 20-minute consultation below."],
      ["What does the scan check?", "It reads the website homepage HTML and public files such as robots.txt, llms.txt and sitemap.xml, then runs up to 20 checks covering technical accessibility, structured content and GEO content signals. Provider-backed checks are marked unassessed if the provider is unavailable."],
      ["Does the scan log in or run page JavaScript?", "No. It only fetches public pages and files from the internet. It does not log in, submit forms, execute page JavaScript or access private pages, so content that only appears after JavaScript runs may not be seen."],
      ["Does the scan guarantee AI citations or rankings?", "No. The scan is a point-in-time diagnostic of public signals. It does not measure actual AI mentions, rankings or consumer exposure, and it does not guarantee citations or business results."],
      ["Where is my result saved?", "The result is shown on this page for the current visit and is not saved to an account or database. Use Print / Save as PDF or copy the page before leaving; there is no saved history or share link."],
      ["Why are some checks marked not assessed?", "A check is marked not assessed when its input or optional provider is unavailable, such as an unreachable sitemap or an unavailable AI assessment. Unassessed checks are excluded from failure counts. If the site refuses access to the page, no score or grade is shown."],
      ["Do I need a consultation?", "No. The scan is self-serve. If you want to discuss the findings, you can submit the separate consultation form to request a 20-minute call; a meeting is arranged only when we confirm a time by email."],
    ],
    meta: {
      title: "Free GEO readiness scan: see what to fix first | FIMMICK",
      description: "Run a free 20-check GEO readiness scan of a public website's homepage and public files. See a score, grade and prioritised fixes.",
    },
  },
  "zh-hant": {
    h1: "免費 GEO 就緒度掃描：先了解應優先處理的修正。",
    lead: "輸入公開網站網址，即可執行最多 20 項檢查，查看特定時間點的分數、評級及優先修正。掃描涵蓋網站首頁及公開檔案，無需註冊，不會執行頁面 JavaScript 或存取私密頁面。您亦可預約選填的 20 分鐘諮詢。",
    ctaScan: "免費執行 GEO 掃描",
    ctaConsult: "預約 GEO 就緒度諮詢",
    scanH2: "免費執行掃描",
    consultH2: "與我們討論網站的就緒情況。",
    consultP: "留下聯絡資料，即可申請選填的 20 分鐘諮詢。我們會與您討論網站的 GEO 就緒情況及應先處理的修正；雙方以電郵確認時間後，才算是已安排會面。",
    consultHint: "如您經合作夥伴介紹，請剔選「經合作夥伴轉介」。",
    coverH2: "免費掃描會檢查甚麼",
    cover: [
      ["公開首頁及檔案。", "我們會讀取網站首頁 HTML，以及 robots.txt、llms.txt 和 sitemap.xml 等公開檔案（如存在）。"],
      ["最多 20 項檢查。", "檢查涵蓋爬蟲政策、Bot 存取、元資料、結構化資料、FAQ、標準網址、內部連結、新鮮度、可提取性及可分塊性；選配供應商可用時，亦包括引用、事實及主題訊號。"],
      ["範圍及限制。", "掃描免費且無需註冊。它不會登入、執行頁面 JavaScript、量度實際 AI 引用或排名，亦不保證業務成果。20 分鐘諮詢屬選填。"],
    ],
    privacyH2: "我們如何處理您的資料",
    privacyP: "本掃描不設狀態：本網站不會建立帳戶，亦不會將結果儲存至資料庫。您提交的網址會從公開互聯網讀取；經核實的網站地圖網址及頁面摘錄或會傳送至 OpenRouter 以執行供應商支援的檢查，網域名稱則或會傳送至 Wikipedia 及 Tranco 作權威性查閱。下方獨立的諮詢表格只會在您提交時傳送聯絡資料，兩項同意分開處理。",
    meaningH2: "GEO 就緒程度是甚麼",
    meaningP: "GEO 就緒程度反映網站是否準備好被 AI 搜尋找到及理解。本掃描是公開訊號在特定時間點的診斷；並不量度 AI 工具實際提及您業務的次數，亦不保證被引用、排名或任何業務成果。",
    faqs: [
      ["掃描是否免費？", "是。本掃描免費，無需註冊或帳戶。您亦可選擇在下方申請 20 分鐘諮詢。"],
      ["掃描會檢查甚麼？", "本掃描會讀取網站首頁 HTML，以及 robots.txt、llms.txt 和 sitemap.xml 等公開檔案，然後執行最多 20 項檢查，涵蓋技術可存取性、結構化內容及 GEO 內容訊號。如供應商未能使用，供應商支援的檢查會標示為未評估。"],
      ["掃描會登入或執行頁面 JavaScript 嗎？", "不會。它只會從互聯網讀取公開頁面及檔案，不會登入、提交表格、執行頁面 JavaScript 或存取私密頁面；因此只在 JavaScript 執行後才出現的內容可能無法被讀取。"],
      ["掃描是否保證 AI 引用或排名？", "不會。本掃描是公開訊號在特定時間點的診斷，並不量度實際 AI 提及、排名或消費者曝光，亦不保證被引用或任何業務成果。"],
      ["我的結果會儲存在哪裡？", "結果只會於本次瀏覽顯示於本頁，不會儲存至帳戶或資料庫。離開前請使用「列印／儲存為 PDF」或複製頁面內容；本服務不設已儲存記錄或分享連結。"],
      ["為何部分檢查標示為未評估？", "當檢查所需的輸入或選配供應商無法使用（例如網站地圖無法讀取或 AI 評估暫時不可用），該項會標示為未評估。未評估的檢查不會計入未通過數目。如網站拒絕頁面存取，則不會顯示分數或評級。"],
      ["我需要預約諮詢嗎？", "不需要。掃描可自助使用。如希望討論結果，您可提交下方獨立的諮詢表格申請 20 分鐘通話；雙方以電郵確認時間後，才算是已安排會面。"],
    ],
    meta: {
      title: "免費 GEO 就緒度掃描：先了解應優先處理的修正｜FIMMICK",
      description: "免費掃描公開網站的 GEO 就緒度：讀取首頁及公開檔案、執行最多 20 項檢查，查看分數、優先修正及選填的 20 分鐘諮詢。",
    },
  },
};

function scanTree(t) {
  return [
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
                  c: [
                    {
                      el: "a",
                      cls: "btn btn-primary btn-lg",
                      id: "hero-cta",
                      href: "#geo-scan",
                      c: [t.ctaScan],
                    },
                    {
                      el: "a",
                      cls: "btn btn-secondary",
                      href: "#results-call",
                      c: [t.ctaConsult],
                    },
                  ],
                },
              ],
            },
            {
              el: "section",
              cls: "prod-sec",
              c: [
                { el: "h2", c: [t.scanH2] },
                { el: "div", id: "geo-scan", c: [{ slot: "geo-scan" }] },
              ],
            },
            {
              el: "div",
              cls: "lead",
              id: "results-call",
              c: [
                { el: "h2", c: [t.consultH2] },
                { el: "p", c: [t.consultP] },
                { el: "p", cls: "hint", c: [t.consultHint] },
                { slot: "scan-form" },
              ],
            },
            {
              el: "section",
              cls: "prod-sec",
              c: [
                { el: "h2", c: [t.coverH2] },
                {
                  el: "ul",
                  cls: "bul",
                  c: t.cover.map(([bold, rest]) => ({
                    el: "li",
                    c: [{ el: "b", c: [bold] }, ` ${rest}`],
                  })),
                },
              ],
            },
            {
              el: "section",
              cls: "prod-sec",
              c: [{ el: "h2", c: [t.privacyH2] }, { el: "p", c: [t.privacyP] }],
            },
            {
              el: "section",
              cls: "prod-sec",
              c: [{ el: "h2", c: [t.meaningH2] }, { el: "p", c: [t.meaningP] }],
            },
            {
              el: "section",
              cls: "prod-sec",
              c: [
                { el: "h2", c: ["FAQ"] },
                { faq: t.faqs.map(([q, a]) => ({ q, a })) },
              ],
            },
          ],
        },
      ],
    },
  ];
}

const hans = toHansTree(SCAN["zh-hant"]);
const scan = {
  en: scanTree(SCAN.en),
  "zh-hant": scanTree(SCAN["zh-hant"]),
  "zh-hans": scanTree(hans),
};
const meta = {
  en: SCAN.en.meta,
  "zh-hant": SCAN["zh-hant"].meta,
  "zh-hans": hans.meta,
};

const serialize = (relativePath, value) =>
  `${JSON.stringify(value, null, relativePath === catalogPath ? 0 : 2)}\n`;

let pending = 0;
function update(relativePath, mutate) {
  const file = path.join(root, relativePath);
  const raw = fs.readFileSync(file, "utf8");
  const next = structuredClone(JSON.parse(raw));
  mutate(next);
  const output = serialize(relativePath, next);
  if (raw !== output) {
    pending += 1;
    if (checkOnly) console.log(`geo-scan-content: ${relativePath} needs updating`);
    else fs.writeFileSync(file, output);
  }
}

update(formsPath, (document) => {
  document.scan = scan;
});

update(catalogPath, (catalog) => {
  catalog.pages.scan.en.title = meta.en.title;
  catalog.pages.scan.en.description = meta.en.description;
  catalog.pages.scan["zh-hant"].title = meta["zh-hant"].title;
  catalog.pages.scan["zh-hant"].description = meta["zh-hant"].description;
  catalog.hans.scan.title = meta["zh-hans"].title;
  catalog.hans.scan.description = meta["zh-hans"].description;
});

if (checkOnly) {
  if (pending) {
    console.error(`geo-scan-content: ${pending} file(s) out of date`);
    process.exit(1);
  }
  console.log("geo-scan-content: up to date");
} else {
  console.log(`geo-scan-content: updated ${pending} file(s)`);
}
