import type { Metadata } from "next";
import Link from "next/link";
import { href, locales, t, zh, type Locale } from "@/lib/i18n";
import { localeUrl, pageMetadata, webPageJsonLd } from "@/lib/seo";
import { feedPath } from "@/lib/knowledge-feed";
import { categoryLocales, knowledgeHubItems } from "@/lib/archive-jsonld";
import { JsonLd } from "@/components/JsonLd";
import { knowledgePageCount } from "@/lib/resources";
import { PageHero } from "@/components/ui";
import { ArticleList } from "@/components/ArticleView";
import { knowledgeCategories } from "./categories";

/**
 * The Knowledge Hub listing, shared by the hub (page 1) and its static pages `/knowledge-hub/page/<n>`
 * (award pass 2, 8.2.1: no searchParams, so every page is prerendered).
 */
const copy = {
  // The H1 (award pass 3); `title` stays the page's name in the crumbs and <title>.
  headline: { en: "Our article archive, kept with its original dates.", zh: "文章存檔，保留原本的發布日期。" },
  accent: { en: "kept with its original dates.", zh: "保留原本的發布日期" },
  title: { en: "Knowledge Hub", zh: "知識庫" },
  lead: { en: "FIMMICK’s article archive since 2015 — kept at its original addresses, with original dates and language. Newer guides and the product explainer are in the Resource Centre.", zh: "FIMMICK 自 2015 年起的文章存檔，保留原有網址、日期及語言。較新的指南及產品示範影片見資源中心。" },
};

const pagePath = (page: number) => (page === 1 ? "/knowledge-hub" : `/knowledge-hub/page/${page}`);

/** Each page is its own canonical; alternates list the locales that have that many pages. */
export const hubTitle = (locale: Locale, page: number) => {
  const title = t(copy.title, locale);
  return page === 1 ? title : locale === "en" ? `${title}, page ${page}` : `${title}｜${zh(`第 ${page} 頁`, locale)}`;
};

/** The lead, and from page 2 which page of how many: each listing page gets its own description. */
export const hubDescription = (locale: Locale, page: number) => {
  const lead = t(copy.lead, locale);
  if (page === 1) return lead;
  const total = knowledgePageCount(locale);
  return locale === "en" ? `Page ${page} of ${total}. ${lead}` : `${zh(`第 ${page} 頁，共 ${total} 頁。`, locale)}${lead}`;
};

export function knowledgeHubMetadata(locale: Locale, page: number): Metadata {
  const meta = pageMetadata({
    locale,
    path: pagePath(page),
    title: hubTitle(locale, page),
    description: hubDescription(locale, page),
    alternates: locales.filter((l) => knowledgePageCount(l) >= page),
  });
  // Feed readers find the locale's RSS feed (lib/knowledge-feed.ts) from every listing page.
  return { ...meta, alternates: { ...meta.alternates, types: { "application/rss+xml": [{ url: localeUrl(locale, feedPath), title: `FIMMICK ${hubTitle(locale, 1)}` }] } } };
}

export function KnowledgeHubView({ locale, page }: { locale: Locale; page: number }) {
  return (
    <>
      <JsonLd data={webPageJsonLd({ locale, path: pagePath(page), title: hubTitle(locale, page), description: hubDescription(locale, page), type: "CollectionPage", items: knowledgeHubItems(locale, page) })} />
      <PageHero locale={locale} crumbs={[{ label: locale === "en" ? "Resources" : zh("資源中心", locale), path: "/resources" }, { label: t(copy.title, locale) }]} eyebrow={locale === "en" ? "Insights & articles" : zh("洞察與文章", locale)} title={t(copy.headline, locale)} accent={t(copy.accent, locale)} lead={t(copy.lead, locale)} />
      <section className="section">
        <div className="container">
          <nav className="filter-bar" aria-label={locale === "en" ? "Categories" : zh("分類", locale)}>
            <div className="filter-group">
              <span className="filter-label">{locale === "en" ? "Category" : zh("分類", locale)}</span>
              {knowledgeCategories.filter((c) => categoryLocales(c.sections).includes(locale)).map((c) => (
                <Link key={c.slug} className="filter-pill" prefetch={false} href={href(locale, `/knowledge-hub/category/${encodeURIComponent(c.slug)}`)}>
                  {c.slug}
                </Link>
              ))}
            </div>
          </nav>
          {/* A plain anchor: the feed is XML, not a page to prefetch (lib/knowledge-feed.ts). */}
          <p className="kh-feed">
            <a className="text-link" href={href(locale, feedPath)} type="application/rss+xml">
              {locale === "en" ? "Follow new articles by RSS" : zh("以 RSS 訂閱新文章", locale)}
            </a>
          </p>
          <ArticleList locale={locale} shellLocale={locale} page={page} basePath={href(locale, "/knowledge-hub")} />
        </div>
      </section>
    </>
  );
}
