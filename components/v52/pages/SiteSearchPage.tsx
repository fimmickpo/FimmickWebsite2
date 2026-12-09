import Link from "@/components/AppLink";
import { zh, type Locale } from "@/lib/i18n";
import type { SearchEntry } from "@/lib/search/types";
import { SiteSearch, type SiteSearchText } from "@/components/v52/pages/SiteSearch";

export const searchPageCopy = (locale: Locale) => {
  const en = locale === "en";
  return {
    eyebrow: en ? "Search" : zh("搜尋", locale),
    title: en ? "Search the site" : zh("搜尋本網站", locale),
    lead: en
      ? "Search FIMMICK’s products, solutions, services, cases, Knowledge Hub articles and events by the words on each page."
      : zh("以各頁面上的字詞，搜尋 FIMMICK 的產品、方案、服務、案例、知識庫文章及活動。", locale),
    browse: en ? "Browse the site" : zh("瀏覽網站", locale),
  };
};

const searchText = (locale: Locale): SiteSearchText => {
  if (locale === "en") {
    return {
      label: "Search fimmick.com",
      placeholder: "For example: CRM, GEO, property",
      submit: "Search",
      loading: "Loading the search…",
      failed: "The search could not load. Check your connection and try again.",
      results: "{count} results for “{query}”",
      result: "1 result for “{query}”",
      none: "No page matches every word. Try fewer or different words, or browse the site below.",
      more: "Show more results",
      all: "All",
      filter: "Filter the results by type",
      kinds: { product: "Product", solution: "Solution", service: "Service", platform: "Platform", industry: "Industry", case: "Case", article: "Article", event: "Event", overview: "Overview", company: "Company", start: "Get started", policy: "Policy" },
    };
  }
  const c = (text: string) => zh(text, locale);
  return {
    label: c("搜尋 fimmick.com"),
    placeholder: c("例如：CRM、GEO、地產"),
    submit: c("搜尋"),
    loading: c("正在載入搜尋…"),
    failed: c("未能載入搜尋。請檢查網絡連線後再試。"),
    results: c("「{query}」共有 {count} 個結果"),
    result: c("「{query}」共有 1 個結果"),
    none: c("沒有頁面包含所有字詞。請嘗試較少或不同的字詞，或瀏覽下方的網站內容。"),
    more: c("顯示更多結果"),
    all: c("全部"),
    filter: c("按類型篩選結果"),
    kinds: { product: c("產品"), solution: c("方案"), service: c("服務"), platform: c("平台"), industry: c("行業"), case: c("案例"), article: c("文章"), event: c("活動"), overview: c("總覽"), company: c("公司"), start: c("開始"), policy: c("政策") },
  };
};

/**
 * The /search page body: the search box and results (SiteSearch), then the site's overview pages to browse.
 * The browse list shows without a query or without JavaScript, and hides while results show.
 * The page is not a v5.2 catalog page, so its <main> is legacy-main; the wrapper takes the v5.2 page styles.
 */
export function SiteSearchPage({ locale, overviews }: { locale: Locale; overviews: SearchEntry[] }) {
  const text = searchPageCopy(locale);
  return (
    <div className="v52-page site-search-page">
      <section className="sec site-search-sec" aria-labelledby="site-search-h">
        <div className="container">
          <div className="sec-head">
            <span className="eyebrow">{text.eyebrow}</span>
            <h1 id="site-search-h" className="scan-h1">
              {text.title}
            </h1>
            <p>{text.lead}</p>
          </div>
          <SiteSearch locale={locale} text={searchText(locale)} />
        </div>
      </section>
      <section className="sec site-search-browse" aria-labelledby="site-search-browse-h">
        <div className="container">
          <h2 id="site-search-browse-h">{text.browse}</h2>
          <ul className="site-search-browse-list">
            {overviews.map((entry) => (
              <li key={entry.u}>
                <Link href={entry.u}>{entry.t}</Link>
                {entry.d ? <p>{entry.d}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
