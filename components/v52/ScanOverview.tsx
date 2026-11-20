import { contactEmail } from "@/lib/env";
import type { Locale } from "@/lib/i18n";
import { geoProductLink } from "@/lib/v52/geo-product";

const copy = {
  en: {
    title: "Free AI-readiness scan: a readiness result and your top 3 fixes.",
    intro: "Enter your public website address in Fimmick AISO. Your first scan checks how easily AI search tools can read your site and identifies the first three fixes for your web team to review.",
    action: "Start your free scan", faq: "Questions about the scan",
    questions: [
      ["Do I need an account?", "You can run your first scan without signing up. Create a free account on the product site to save the result."],
      ["What does the scan check?", "It checks the address you enter and site-wide files such as robots.txt, llms.txt and your sitemap. The result covers the evidence available at the time of the scan."],
      ["Does a higher score guarantee a recommendation?", "The score measures website readiness. AI search tools decide which sites to cite or recommend."],
    ],
    help: "Go through your result with us", email: "Email us to arrange a 20-minute call",
  },
  "zh-hant": {
    title: "免費 AI 搜尋就緒度體檢：就緒程度結果及首三項修正。",
    intro: "在 Fimmick AISO 輸入您的公開網址。首次免費體檢會檢查 AI 搜尋工具能否讀取網站內容，並列出首三項修正，供您的網站團隊審閱。",
    action: "開始免費體檢", faq: "常見問題",
    questions: [
      ["需要註冊帳戶嗎？", "首次體檢毋須註冊。如要儲存結果，可在產品網站開設免費帳戶。"],
      ["體檢涵蓋哪些內容？", "體檢會檢查您輸入的網址，以及 robots.txt、llms.txt 和網站地圖等全站檔案。結果反映體檢當時可取得的資料。"],
      ["分數愈高，AI 就一定會推薦我的網站嗎？", "分數反映網站的就緒程度。各個 AI 搜尋工具會自行決定引用或推薦哪些網站。"],
    ],
    help: "與我們一起解讀結果", email: "電郵安排 20 分鐘諮詢",
  },
  "zh-hans": {
    title: "免费 AI 搜索就绪度体检：就绪程度结果及首三项修正。",
    intro: "在 Fimmick AISO 输入您的公开网址。首次免费体检会检查 AI 搜索工具能否读取网站内容，并列出优先处理的三项修改，供您的网站团队审核。",
    action: "开始免费体检（繁体中文）", faq: "常见问题",
    questions: [
      ["需要注册账户吗？", "首次体检无需注册。如需保存结果，可在产品网站创建免费账户。"],
      ["体检涵盖哪些内容？", "体检会检查您输入的网址，以及 robots.txt、llms.txt 和网站地图等全站文件。结果反映体检时能获取的信息。"],
      ["分数越高，AI 就一定会推荐我的网站吗？", "分数反映网站的就绪程度。各个 AI 搜索工具会自行决定引用或推荐哪些网站。"],
    ],
    help: "与我们一起解读结果", email: "发邮件安排 20 分钟咨询",
  },
};

export function ScanOverview({ locale }: { locale: Locale }) {
  const text = copy[locale];
  return (
    <section className="sec">
      <div className="container">
        <div className="sec-head">
          <h1 className="scan-h1">{text.title}</h1>
          <p className="lead">{text.intro}</p>
        </div>
        <div className="scan-widget">
          <a className="btn btn-primary btn-lg" id="hero-cta" href={geoProductLink(locale, "scan")} hrefLang={locale === "en" ? "en" : "zh-HK"}>{text.action}</a>
        </div>
        <section className="prod-sec">
          <h2>{text.faq}</h2>
          {text.questions.map(([question, answer]) => (
            <details key={question}><summary>{question}</summary><p>{answer}</p></details>
          ))}
        </section>
        <section className="prod-sec">
          <h2>{text.help}</h2>
          <a className="link-arrow" href={`mailto:${contactEmail}`}>{text.email}</a>
        </section>
      </div>
    </section>
  );
}
