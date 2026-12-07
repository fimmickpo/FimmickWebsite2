import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, href, locales, zh, type LegacyLocale } from "@/lib/i18n";
import { resolveLocale } from "@/lib/page";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";
import { articleListing, contentLang } from "@/lib/resources";
import { categoryArticles, categoryLocales, categoryItems as categoryListItems } from "@/lib/archive-jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHero } from "@/components/ui";
import { knowledgeCategories } from "../../categories";

type Props = { params: Promise<{ locale: string; category: string }> };

/** Only the 22 known categories (in three locales) exist; the names decode in find(). */
export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((locale) => knowledgeCategories.map((c) => ({ locale, category: c.slug })));
}

const find = (raw: string) => {
  let value = raw;
  try {
    value = decodeURIComponent(raw);
  } catch {}
  return knowledgeCategories.find((c) => c.slug === value);
};

const categoryItems = (c: (typeof knowledgeCategories)[number], locale: LegacyLocale) => categoryArticles(c.sections, locale);

const categoryTitle = (slug: string, locale: LegacyLocale) => (locale === "en" ? `${slug} — Knowledge Hub` : `${slug}｜${zh("知識庫", locale)}`);
const categoryPath = (slug: string) => `/knowledge-hub/category/${encodeURIComponent(slug)}`;

/** A description from what the page lists: how many archived articles, and the years they were published. */
function categoryDescription(c: (typeof knowledgeCategories)[number], locale: LegacyLocale) {
  const en = locale === "en";
  const items = categoryItems(c, locale);
  if (!items.length) return en ? `The FIMMICK Knowledge Hub has no English articles on ${c.slug}. Its archived articles in this category are in Chinese, on the Traditional and Simplified Chinese pages.` : zh(`FIMMICK 知識庫存檔：${c.slug}。`, locale);
  const years = items.map((a) => a.published.slice(0, 4)).sort();
  const [first, last] = [years[0], years[years.length - 1]];
  if (en) return `${items.length} archived FIMMICK Knowledge Hub ${items.length === 1 ? "article" : "articles"} on ${c.slug}, published ${first === last ? `in ${first}` : `between ${first} and ${last}`}, each shown with its original date.`;
  return zh(`FIMMICK 知識庫「${c.slug}」分類共 ${items.length} 篇存檔文章，發布於 ${first === last ? `${first} 年` : `${first} 至 ${last} 年`}，每篇均標示原發布日期。`, locale);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const c = find((await params).category);
  if (!c) return {};
  const en = locale === "en";
  return pageMetadata({
    locale,
    path: categoryPath(c.slug),
    title: categoryTitle(c.slug, locale),
    description: categoryDescription(c, locale),
    alternates: categoryLocales(c.sections),
  });
}

export default async function CategoryPage({ params }: Props) {
  const locale = await resolveLocale(params);
  const c = find((await params).category);
  if (!c) notFound();
  const en = locale === "en";
  const items = categoryItems(c, locale);
  return (
    <>
      <JsonLd data={webPageJsonLd({ locale, path: categoryPath(c.slug), title: categoryTitle(c.slug, locale), description: categoryDescription(c, locale), type: "CollectionPage", items: categoryListItems(c.sections, locale) })} />
      <PageHero
        locale={locale}
        crumbs={[{ label: en ? "Knowledge Hub" : zh("知識庫", locale), path: "/knowledge-hub" }, { label: c.slug }]}
        eyebrow={en ? "Knowledge Hub category" : zh("知識庫分類", locale)}
        title={c.slug}
        lead={c.consolidated ? (en ? `This category now combines: ${c.sections.join(", ")}.` : zh(`此分類現合併：${c.sections.join("、")}。`, locale)) : !items.length ? (en ? "No English articles in this category. Its archived articles are in Chinese." : zh("此分類暫無文章。", locale)) : en ? `${items.length} archived articles.` : zh(`共 ${items.length} 篇存檔文章。`, locale)}
      />
      <section className="section">
        <div className="container">
          <div className="related-grid listing-grid">
            {items.map((a) => {
              // The record the article page shows, marked with its language when it is not the page’s (8.3).
              const { meta, own } = articleListing(a, locale);
              const lang = contentLang(meta.contentLanguage, locale);
              return (
                <Link key={a.slug} className="card card--link" prefetch={false} href={href(locale, `/knowledge-hub/${a.slug}`)}>
                  <span className="card-meta">{formatDate(a.published, locale)}{own ? null : <span>· {meta.contentLanguage === "en" ? (en ? "English" : zh("英文原文", locale)) : zh("原文", locale)}</span>}</span>
                  {/* Card titles sit directly under the h1 (a listing page). */}
                  <h2 lang={lang}>{meta.title}</h2>
                  <p className="small muted" lang={lang}>{meta.summary.slice(0, 180)}</p>
                </Link>
              );
            })}
          </div>
          {!items.length ? (
            <p>
              {categoryLocales(c.sections).map((l, i) => (
                <span key={l}>
                  {i ? " · " : null}
                  <Link className="text-link" hrefLang={l === "zh-hant" ? "zh-Hant" : "zh-Hans"} href={href(l, categoryPath(c.slug))}>{l === "zh-hant" ? "繁體中文" : "简体中文"} →</Link>
                </span>
              ))}
            </p>
          ) : null}
          <p style={{ marginTop: 32 }}>
            <Link className="text-link" href={href(locale, "/knowledge-hub")}>← {en ? "All articles" : zh("全部文章", locale)}</Link>
          </p>
        </div>
      </section>
    </>
  );
}
