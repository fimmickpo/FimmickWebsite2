import { t, type L, type Locale } from "@/lib/i18n";
import type { CheckKey, CheckStatus } from "./types";

export interface CheckExplanation {
  question: L;
  why: L;
  fix: Record<CheckStatus, L>;
}

export const CHECK_EXPLANATIONS: Record<CheckKey, CheckExplanation> = {
  c1_robots: {
    question: {
      en: "Are public pages available to declared crawlers?",
      zh: "搜尋系統是否獲准讀取公開頁面？",
    },
    why: {
      en: "AI crawlers like GPTBot, ClaudeBot and PerplexityBot read robots.txt before fetching a page. Blocking rules there can prevent an allowed crawler from retrieving your content.",
      zh: "GPTBot、ClaudeBot 與 PerplexityBot 等 AI 爬蟲在讀取頁面前會先查看 robots.txt。當中的封鎖規則可能令獲准的爬蟲無法讀取你的內容。",
    },
    fix: {
      pass: {
        en: "AI crawlers are explicitly permitted — no action needed.",
        zh: "AI 爬蟲已獲明確允許 — 無需任何操作。",
      },
      warn: {
        en: "Add explicit Allow rules for the major AI crawlers in /robots.txt.",
        zh: "在 /robots.txt 為主要 AI 爬蟲加入明確的 Allow 規則。",
      },
      fail: {
        en: "Create or update /robots.txt to permit AI crawlers.",
        zh: "建立或更新 /robots.txt 以允許 AI 爬蟲存取。",
      },
    },
  },
  c2_llms_txt: {
    question: {
      en: "Is an optional concise site summary available?",
      zh: "網站是否提供可選的簡潔內容摘要？",
    },
    why: {
      en: "llms.txt is an emerging content-map convention, not a ranking or citation requirement. Where it is read, it describes what your site covers and which pages matter most.",
      zh: "llms.txt 是新興的內容地圖慣例，並非排名或引用的必要條件。在有讀取的情況下，它說明你的網站涵蓋什麼內容，以及哪些頁面最重要。",
    },
    fix: {
      pass: {
        en: "Your llms.txt is present — no action needed.",
        zh: "你的 llms.txt 已存在 — 無需任何操作。",
      },
      warn: {
        en: "Your llms.txt exists but has no content. Add a title, description and key URLs.",
        zh: "你的 llms.txt 存在但沒有內容。請加入標題、描述及關鍵網址。",
      },
      fail: {
        en: "Create /llms.txt at your domain root with a title, description and key URLs.",
        zh: "在網域根目錄建立 /llms.txt，加入標題、描述及關鍵網址。",
      },
    },
  },
  c3_bot_access: {
    question: {
      en: "Do declared AI crawler requests receive a normal response?",
      zh: "申報的搜尋系統請求能否取得正常回應？",
    },
    why: {
      en: "Even if robots.txt allows bots, network-level blocks (Cloudflare, WAF rules, geo-fencing) can prevent AI crawlers from fetching your pages at all.",
      zh: "即使 robots.txt 允許爬蟲存取，網絡層面的封鎖（Cloudflare、WAF 規則、地域限制）仍可能令 AI 爬蟲完全無法抓取你的頁面。",
    },
    fix: {
      pass: {
        en: "All tested AI crawler requests received a normal response — no action needed.",
        zh: "所有測試的 AI 爬蟲請求均取得正常回應 — 無需任何操作。",
      },
      warn: {
        en: "Some AI crawler requests were blocked at the network level. Check CDN/WAF bot settings and allow the affected user agents.",
        zh: "部分 AI 爬蟲在網絡層面被封鎖。請檢查 CDN/WAF 的爬蟲設定，並將受影響的 user agent 加入白名單。",
      },
      fail: {
        en: "AI crawler requests did not receive a normal response. Review firewall, Cloudflare Bot Management or server rules for GPTBot, ClaudeBot and PerplexityBot.",
        zh: "AI 爬蟲請求未能取得正常回應。請檢查防火牆、Cloudflare Bot Management 或伺服器規則，允許 GPTBot、ClaudeBot 及 PerplexityBot 存取。",
      },
    },
  },
  c4_structured_data: {
    question: {
      en: "Can systems identify the business, page and product type?",
      zh: "系統能否分辨公司、頁面及產品類型？",
    },
    why: {
      en: "JSON-LD schema markup gives AI models machine-readable context about your content — what type of page it is, who wrote it, and what it is about. Without it, that context has to be inferred from the prose.",
      zh: "JSON-LD schema 標記為 AI 模型提供關於你內容的機器可讀脈絡 — 頁面屬於甚麼類型、由誰撰寫、講述甚麼主題。沒有它，這些脈絡只能從文字中推斷。",
    },
    fix: {
      pass: {
        en: "JSON-LD schema found — no action needed.",
        zh: "已找到 JSON-LD schema — 無需任何操作。",
      },
      warn: {
        en: "Only microdata was found. Migrate to JSON-LD, the format this check looks for.",
        zh: "只找到 microdata。請遷移至 JSON-LD，即本檢查所尋找的格式。",
      },
      fail: {
        en: "No structured data found. Add JSON-LD schema to your key pages.",
        zh: "未找到結構化資料。請為關鍵頁面加入 JSON-LD schema。",
      },
    },
  },
  c5_extractability: {
    question: {
      en: "Is the key customer answer present in page text?",
      zh: "主要客戶答案是否直接出現在頁面？",
    },
    why: {
      en: "AI models can only cite text they can read. If your content is locked inside JavaScript components that require execution to render, it may never be indexed.",
      zh: "AI 模型只能引用它讀得到的文字。如果你的內容被鎖在需要執行才能呈現的 JavaScript 元件之內，便可能永遠不會被索引。",
    },
    fix: {
      pass: {
        en: "Content is extractable — no action needed.",
        zh: "內容可被提取 — 無需任何操作。",
      },
      warn: {
        en: "Limited extractable text was found. Move more content into server-rendered HTML rather than client-side JavaScript.",
        zh: "可提取的文字有限。請將更多內容放入伺服器端渲染的 HTML，而非依賴客戶端 JavaScript。",
      },
      fail: {
        en: "Very little extractable text found. Your page likely relies heavily on JavaScript to render. Switch to server-side rendering for key content.",
        zh: "可提取的文字極少。你的頁面很可能高度依賴 JavaScript 渲染。請為關鍵內容改用伺服器端渲染。",
      },
    },
  },
  c6_llms_full_txt: {
    question: {
      en: "Does the optional summary cover key pages?",
      zh: "可選網站摘要是否涵蓋主要頁面？",
    },
    why: {
      en: "A minimal llms.txt with no real content carries almost no information. A structured file with a description and multiple URL entries describes your site to any tool that reads it.",
      zh: "一份沒有實質內容的 llms.txt 幾乎不帶任何資訊。一份結構完整、附有描述及多個網址條目的檔案，能向任何會讀取它的工具說明你的網站。",
    },
    fix: {
      pass: {
        en: "Your llms.txt has good depth — no action needed.",
        zh: "你的 llms.txt 內容充實 — 無需任何操作。",
      },
      warn: {
        en: "This optional check passes with a # title, at least 5 non-empty lines and 3 distinct HTTP(S) page links, including Markdown links. A > summary is useful but not required.",
        zh: "此選配檢查以 # 標題、至少 5 個非空行及 3 個不同的 HTTP(S) 頁面連結為通過門檻，支援 Markdown 連結。> 摘要有幫助但非必要。",
      },
      fail: {
        en: "No usable llms.txt content found. Add a title, description and links to at least three key pages.",
        zh: "未找到可用的 llms.txt 內容。請加入標題、描述及至少三個主要頁面的連結。",
      },
    },
  },
  c7_mcp_card: {
    question: {
      en: "Is optional machine-readable service metadata present?",
      zh: "是否有機器可讀的服務資料？",
    },
    why: {
      en: "Some emerging AI tools look for well-known metadata endpoints such as /.well-known/ai.json. Adoption is early and the convention is not settled, so treat this as optional rather than foundational.",
      zh: "部分新興 AI 工具會檢查 /.well-known/ai.json 等元資料端點。此慣例仍在早期階段、尚未定型，宜視為可選項目而非基礎工作。",
    },
    fix: {
      pass: {
        en: "An AI metadata endpoint responded — no action needed.",
        zh: "已有 AI 元資料端點回應 — 無需任何操作。",
      },
      warn: {
        en: "AI meta tags were found but no endpoint responded. Publish /.well-known/ai.json with your site name, description and contact if you choose to support this optional convention.",
        zh: "找到 AI meta 標籤，但沒有端點回應。如選擇支援此選配慣例，請建立 /.well-known/ai.json，包含網站名稱、描述及聯絡資訊。",
      },
      fail: {
        en: "No AI metadata endpoint responded. Publishing /.well-known/ai.json is optional; if it suits your roadmap, include your site name, description and contact.",
        zh: "沒有 AI 元資料端點回應。發佈 /.well-known/ai.json 屬選配；如配合您的路線圖，可加入網站名稱、描述及聯絡資訊。",
      },
    },
  },
  c8_sitemap: {
    question: {
      en: "Can systems discover the important public pages?",
      zh: "系統能否找到重要公開頁面？",
    },
    why: {
      en: "Crawlers use your sitemap to discover and prioritise pages to index. Without one, they may miss your most important content entirely.",
      zh: "爬蟲利用你的 sitemap 來發現頁面並決定索引的優先次序。沒有 sitemap，它們可能完全錯過你最重要的內容。",
    },
    fix: {
      pass: {
        en: "Sitemap found with good coverage — no action needed.",
        zh: "已找到 sitemap 且覆蓋良好 — 無需任何操作。",
      },
      warn: {
        en: "Sitemap found but has very few URLs. Ensure all key pages are listed and the sitemap is referenced in robots.txt.",
        zh: "已找到 sitemap 但網址極少。請確保所有關鍵頁面都已列出，並在 robots.txt 中引用該 sitemap。",
      },
      fail: {
        en: "No sitemap found. Generate /sitemap.xml and reference it in robots.txt with a Sitemap: line.",
        zh: "未找到 sitemap。請生成 /sitemap.xml，並在 robots.txt 中以 Sitemap: 行引用。",
      },
    },
  },
  c9_meta_desc: {
    question: {
      en: "Does each key page explain its purpose?",
      zh: "每個主要頁面有否清楚說明用途？",
    },
    why: {
      en: "The meta description is the page summary you control. Search and AI tools may use it when presenting your page, so a concise, accurate description (50–160 characters) is worth writing deliberately.",
      zh: "Meta description 是你能自行控制的頁面摘要。搜尋及 AI 工具在呈現你的頁面時可能會採用它，因此值得認真撰寫一段簡潔準確的描述（50–160 字元）。",
    },
    fix: {
      pass: {
        en: "Meta description is well-formed — no action needed.",
        zh: "Meta description 格式良好 — 無需任何操作。",
      },
      warn: {
        en: "Meta description length is outside the 50–160 character target. Rewrite it to summarise the page's purpose clearly.",
        zh: "Meta description 長度超出 50–160 字元的理想範圍。請改寫以清楚概括頁面用途。",
      },
      fail: {
        en: "No meta description found. Add a meta description to every key page.",
        zh: "未找到 meta description。請為每個關鍵頁面加入 meta description。",
      },
    },
  },
  c10_headings: {
    question: {
      en: "Can a customer scan the page and find the answer?",
      zh: "客戶能否快速找到答案？",
    },
    why: {
      en: "AI models use heading hierarchy to understand the structure of your content. One clear H1 and multiple H2 subheadings make it easy to extract distinct, citable chunks of information.",
      zh: "AI 模型靠標題層級理解你的內容結構。一個清晰的 H1 加上多個 H2 副標題，能讓 AI 輕鬆提取出獨立、可引用的資訊區塊。",
    },
    fix: {
      pass: {
        en: "Heading hierarchy is clear — no action needed.",
        zh: "標題層級清晰 — 無需任何操作。",
      },
      warn: {
        en: "Heading structure is shallow. Add H2 subheadings to break your content into clearly labelled sections.",
        zh: "標題結構過於單薄。請加入 H2 副標題，將內容分成標示清晰的段落。",
      },
      fail: {
        en: "No H1 found. Every page should have one H1 that describes the page topic, followed by H2 section headings.",
        zh: "未找到 H1。每個頁面應有且只有一個描述頁面主題的 H1，其後配以 H2 段落標題。",
      },
    },
  },
  c11_faq: {
    question: {
      en: "Does the page answer common buying questions directly?",
      zh: "頁面有否直接回答常見購買問題？",
    },
    why: {
      en: "FAQPage JSON-LD marks a question and its answer as a discrete, machine-readable pair. That makes each answer easier to extract on its own, without a model having to infer where the answer starts and ends.",
      zh: "FAQPage JSON-LD 把問題與答案標記為獨立、機器可讀的一組。這讓每個答案更容易被單獨提取，模型無須自行推斷答案的起訖位置。",
    },
    fix: {
      pass: {
        en: "FAQPage schema found — no action needed.",
        zh: "已找到 FAQPage schema — 無需任何操作。",
      },
      warn: {
        en: "FAQ content detected but no FAQPage JSON-LD schema. Add schema markup so each question and answer forms a machine-readable pair.",
        zh: "偵測到 FAQ 內容但沒有 FAQPage JSON-LD schema。請加入 schema 標記，讓每組問題與答案成為機器可讀的一對。",
      },
      fail: {
        en: "No FAQ content or schema found. Add a FAQ section and FAQPage JSON-LD to at least your homepage and key landing pages.",
        zh: "未找到 FAQ 內容或 schema。請至少在首頁及關鍵著陸頁加入 FAQ 部分及 FAQPage JSON-LD。",
      },
    },
  },
  c12_canonical: {
    question: {
      en: "Is the intended page version unambiguous?",
      zh: "哪個網址是主要版本是否清楚？",
    },
    why: {
      en: "Canonical tags tell crawlers which version of a page is authoritative. Without them, crawlers may split authority across duplicate URLs (for example with and without a trailing slash, or http versus https).",
      zh: "Canonical 標籤告訴爬蟲哪個頁面版本是權威版本。沒有它，爬蟲可能將權威分散到重複網址上（例如有／無結尾斜線、http 與 https）。",
    },
    fix: {
      pass: {
        en: "Canonical URL is correctly set — no action needed.",
        zh: "Canonical 網址設定正確 — 無需任何操作。",
      },
      warn: {
        en: "Canonical tag points to a different origin. Verify this is intentional (for example a cross-domain canonical); otherwise update it to this page's URL.",
        zh: "Canonical 標籤指向不同的來源網域。請確認這是刻意安排（例如跨網域 canonical）；如果不是，請更新為本頁網址。",
      },
      fail: {
        en: "No canonical tag found. Add a canonical link to every key page.",
        zh: "未找到 canonical 標籤。請為每個主要頁面加入 canonical 連結。",
      },
    },
  },
  c13_render: {
    question: {
      en: "Is useful content available before complex scripts run?",
      zh: "毋須複雜程式是否已有實用內容？",
    },
    why: {
      en: "AI crawlers typically do not execute JavaScript. If your page text only appears after JS runs, crawlers see a near-empty page and have nothing to cite.",
      zh: "AI 爬蟲通常不會執行 JavaScript。如果你的頁面文字只在 JS 執行後才出現，爬蟲看到的幾乎是一個空白頁面，根本無從引用。",
    },
    fix: {
      pass: {
        en: "Content is rich in server-rendered HTML — no action needed.",
        zh: "伺服器端渲染的 HTML 內容豐富 — 無需任何操作。",
      },
      warn: {
        en: "Moderate server-rendered text detected. Move more key content out of client-side components into server-rendered templates.",
        zh: "偵測到中等程度的伺服器端渲染文字。請將更多關鍵內容從客戶端元件移至伺服器端渲染範本。",
      },
      fail: {
        en: "Very little server-rendered text found. Render all content that should be indexed and cited on the server.",
        zh: "伺服器端渲染的文字極少。請為所有需要被索引及引用的內容改用伺服器端渲染。",
      },
    },
  },
  c14_internal_links: {
    question: {
      en: "Do relevant pages lead customers to the intended answer?",
      zh: "相關頁面有否帶客戶前往正確答案？",
    },
    why: {
      en: "Internal links are how a crawler moves between your pages. A page with no inbound internal link can only be found through the sitemap or an external link.",
      zh: "內部連結是爬蟲在你的頁面之間移動的途徑。一個沒有任何內部連結指向它的頁面，只能透過 sitemap 或外部連結被發現。",
    },
    fix: {
      pass: {
        en: "Strong internal linking — no action needed.",
        zh: "內部連結結構穩健 — 無需任何操作。",
      },
      warn: {
        en: "Few internal links found. Add contextual links between related pages, especially from high-traffic pages to deeper content.",
        zh: "內部連結偏少。請在相關頁面之間加入上下文連結，尤其是由高流量頁面連到較深層的內容。",
      },
      fail: {
        en: "Very few internal links. Build a deliberate internal linking structure; this check passes at 10 or more internal links.",
        zh: "內部連結極少。請刻意建立內部連結結構；本檢查以 10 條或以上內部連結為通過門檻。",
      },
    },
  },
  c15_entity: {
    question: {
      en: "Is it clear which company and product the page describes?",
      zh: "頁面有否清楚說明公司及產品？",
    },
    why: {
      en: "Organization and Person schema states who is behind the content in a machine-readable form, rather than leaving authorship to be inferred from the page.",
      zh: "Organization 及 Person schema 以機器可讀的方式說明內容背後是誰，而非讓署名資訊只能從頁面內容推斷。",
    },
    fix: {
      pass: {
        en: "Entity schema found — no action needed.",
        zh: "已找到實體 schema — 無需任何操作。",
      },
      warn: {
        en: "Some entity signals found (og tags or author meta) but no JSON-LD. Upgrade to Organization or Person schema so authorship is stated in machine-readable form.",
        zh: "找到部分實體訊號（og 標籤或 author meta）但沒有 JSON-LD。請升級至 Organization 或 Person schema，以機器可讀的方式說明署名。",
      },
      fail: {
        en: "No entity signals found. Add og:site_name and an Organization JSON-LD block to the site header.",
        zh: "未找到實體訊號。請在網站頁首加入 og:site_name 及 Organization JSON-LD 區塊。",
      },
    },
  },
  c16_freshness: {
    question: {
      en: "Can customers tell whether the information is current?",
      zh: "客戶能否知道資料是否仍然有效？",
    },
    why: {
      en: "dateModified and datePublished in your JSON-LD state when the content was last reviewed. Without them, age has to be guessed from the content itself.",
      zh: "JSON-LD 中的 dateModified 及 datePublished 說明內容最後審閱的時間。沒有這些欄位，內容的新舊只能從內文推斷。",
    },
    fix: {
      pass: {
        en: "Content freshness signals confirmed — no action needed.",
        zh: "內容新鮮度訊號已確認 — 無需任何操作。",
      },
      warn: {
        en: "Date signals found but content appears old. Update dateModified whenever you revise content, even for minor updates.",
        zh: "找到日期訊號但內容似乎較舊。每次修訂內容時（即使是小改動）都應更新 dateModified。",
      },
      fail: {
        en: "No date signals found. Add datePublished and dateModified to Article or WebPage JSON-LD, with article:modified_time as a fallback.",
        zh: "未找到日期訊號。請在 Article 或 WebPage JSON-LD 中加入 datePublished 及 dateModified，並以 article:modified_time 作後備。",
      },
    },
  },
  c17_citation_density: {
    question: {
      en: "Can important claims be traced to a credible source?",
      zh: "重要聲稱能否追溯到可信來源？",
    },
    why: {
      en: "Citing authoritative external sources lets a reader — or a model — verify a claim. Citation density supports verification; it does not by itself produce an AI citation.",
      zh: "引用權威外部來源，讓讀者或模型能夠核實論述。引用密度有助查證，但本身並不代表會獲 AI 引用。",
    },
    fix: {
      pass: {
        en: "Strong citation density — no action needed.",
        zh: "引用密度良好 — 無需任何操作。",
      },
      warn: {
        en: "Moderate citations found. Add more links to authoritative sources (government, academic, major publications) and attribute statistics with inline source links.",
        zh: "引用數量一般。請加入更多權威來源連結（政府、學術機構、主要媒體），並以內文來源連結標明統計數字出處。",
      },
      fail: {
        en: "Very few or no external citations found. Link factual claims to authoritative sources; this check stops rewarding citations at roughly two per 1,000 words.",
        zh: "外部引用極少或完全沒有。請為事實陳述連結權威來源；本檢查在每 1,000 字約兩個引用後便不再加分。",
      },
    },
  },
  c18_factual_density: {
    question: {
      en: "Does the answer include useful facts rather than vague claims?",
      zh: "答案有否提供實用事實而非空泛宣傳？",
    },
    why: {
      en: "Concrete data — percentages, named entities, dates, comparative figures — can be checked against a source. Vague or superlative-heavy claims cannot. The optional AI assessment is marked unassessed if it cannot run.",
      zh: "具體資料 — 百分比、具名實體、日期、比較數字 — 可以對照來源查證。空泛或充斥誇張字眼的說法則無從核實。選配的 AI 評估如無法執行，會標示為未評估。",
    },
    fix: {
      pass: {
        en: "Good factual density — no action needed.",
        zh: "事實密度良好 — 無需任何操作。",
      },
      warn: {
        en: "Some facts found but content could be more data-rich. Add specific numbers, date references and comparative statements.",
        zh: "找到部分事實，但內容可以更數據化。請加入具體數字、日期參照及比較陳述。",
      },
      fail: {
        en: "Content is too vague or opinion-heavy. Replace generalisations with specific data points, named studies and measurable outcomes.",
        zh: "內容過於空泛或偏重個人意見。請以具體數據、具名研究及可量度的成果取代籠統說法。",
      },
    },
  },
  c19_topical_authority: {
    question: {
      en: "Does the site cover the main questions around the offer?",
      zh: "網站有否回答產品的主要問題？",
    },
    why: {
      en: "Covering a topic across a pillar page and linked supporting articles gives readers more than one place to land. This check groups sitemap URLs with optional AI analysis; it does not measure actual rankings, citations or consumer visibility.",
      zh: "以支柱頁加上互相連結的支援文章覆蓋同一主題，能為讀者提供多個入口。本檢查以選配 AI 分析將網站地圖網址分組；並不量度實際排名、引用或消費者曝光。",
    },
    fix: {
      pass: {
        en: "Topic clusters were detected in the sitemap structure — no action needed.",
        zh: "在網站地圖結構中偵測到主題群組 — 無需任何操作。",
      },
      warn: {
        en: "Partial topic coverage found. Review your main topics and build a pillar page for each, with supporting articles linked to it.",
        zh: "主題覆蓋不完整。請檢視核心主題，為每個主題建立一個支柱頁，並配以互相連結的支援文章。",
      },
      fail: {
        en: "No clear topic clusters were detected. Build content groups: one in-depth pillar page per key topic, surrounded by shorter supporting articles that link back to it.",
        zh: "未偵測到清晰的主題群組。請建立內容專區：每個關鍵主題一個深入的支柱頁，周圍配以連結回支柱頁的較短支援文章。",
      },
    },
  },
  c20_chunkability: {
    question: {
      en: "Can each section answer one question on its own?",
      zh: "每個分段能否獨立回答一個問題？",
    },
    why: {
      en: "This check groups visible content under H2–H4 headings and estimates section length, answer-first wording and self-contained text using local heuristics. These signals do not measure how any AI provider extracts answers.",
      zh: "本檢查按 H2–H4 標題將可見內容分段，並以長度、答案先行及內容可獨立閱讀等本地啟發式規則作估算。這些訊號並不代表已量度任何 AI 供應商如何提取答案。",
    },
    fix: {
      pass: {
        en: "The detected sections meet this check's local heuristics for self-contained answers. Review the content in context; provider extraction was not tested.",
        zh: "偵測到的分段符合本檢查就獨立答案的本地啟發式規則。請按實際內容審閱；本檢查並未測試供應商提取。",
      },
      warn: {
        en: "Some detected sections do not meet this check's local heuristics. Start each section with a direct answer, keep it self-contained, and avoid references to above or below.",
        zh: "部分偵測到的分段未符合本檢查的本地啟發式規則。請在每段開首直接回答，保持內容獨立，並避免使用「上述」或「下文」等指代。",
      },
      fail: {
        en: "No H2–H4 sections were detected, or the detected sections did not meet this check's local heuristics. Add clear headings where useful and make each section answer one question directly. Missing headings does not rule out extraction.",
        zh: "未偵測到 H2–H4 分段，或分段未符合本檢查的本地啟發式規則。請按需要加入清晰標題，讓每段直接回答一個問題。缺少標題並不代表無法被提取。",
      },
    },
  },
};

export function getCheckExplanation(key: CheckKey, locale: Locale) {
  const entry = CHECK_EXPLANATIONS[key];
  return {
    question: t(entry.question, locale),
    why: t(entry.why, locale),
    fix: {
      pass: t(entry.fix.pass, locale),
      warn: t(entry.fix.warn, locale),
      fail: t(entry.fix.fail, locale),
    } satisfies Record<CheckStatus, string>,
  };
}
