import type { Metadata } from "next";
import "@/app/styles/article.css";
import { notFound } from "next/navigation";
import { resolveLocale, type SlugParams } from "@/lib/page";
import { applyKhHansPins } from "@/lib/kh-hans-meta";
import { localeUrl, pageMetadata } from "@/lib/seo";
import { articleBody, articleCanonical, articleDescription, articleIndex, articleIndexedLocales, eventCopyOf, hasEnglish } from "@/lib/resources";
import { ArticleView, articleSource } from "@/components/ArticleView";

/**
 * Preserved production article URLs. EN and zh-HK cover every article in
 * either language; zh-Hans covers every article so the language switch never
 * 404s — native Simplified articles render as themselves, others fall back to
 * the original language with a canonical to that version.
 */
export const dynamicParams = false;
export function generateStaticParams() {
  // /en only for genuine English articles; Chinese "en" records redirect to zh-hant (next.config.ts).
  return [
    ...articleIndex.filter(hasEnglish).map((a) => ({ locale: "en", slug: a.slug })),
    ...articleIndex.filter((a) => hasEnglish(a) || a.locales["zh-hant"]).map((a) => ({ locale: "zh-hant", slug: a.slug })),
    ...articleIndex.map((a) => ({ locale: "zh-hans", slug: a.slug })),
  ];
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const found = articleSource((await params).slug, locale);
  if (!found) return {};
  const { entry, meta, fallback, source } = found;
  const available = articleIndexedLocales(entry);
  // zh-Hans fallback pages keep their pinned summary and source body (ArticleView does the same).
  const pinned = locale === "zh-hans" && fallback;
  const base = pageMetadata({
    locale: fallback ? source : locale,
    path: `/knowledge-hub/${entry.slug}`,
    title: meta.title,
    description: articleDescription(meta.summary, await articleBody(entry.slug, source, { verbatim: pinned }), { pinned, locale }).slice(0, 300),
    type: "article",
    alternates: available,
    generatedImage: true,
    publishedTime: entry.published,
    modifiedTime: entry.modified,
  });
  const meta2 = locale === "zh-hans" && fallback ? applyKhHansPins(`/zh-hans/knowledge-hub/${entry.slug}`, meta, base) : base;
  // An English event copy points at its event page and carries no hreflang set of its own (eventCopyOf).
  const event = locale === "en" ? eventCopyOf(entry) : null;
  if (event) return pointAt(meta2, localeUrl("en", `/events/${event}`));
  // An archive duplicate points at its original and carries no hreflang set of its own (lib/resources.ts).
  const canon = articleCanonical(entry, locale);
  if (!canon.duplicate) return meta2;
  return pointAt(meta2, localeUrl(canon.locale, `/knowledge-hub/${canon.slug}`));
}

/** A page whose canonical is another URL: no hreflang set of its own, and og:url names the canonical too, so shares count once. */
function pointAt(meta: Metadata, canonical: string): Metadata {
  return { ...meta, alternates: { canonical }, openGraph: { ...meta.openGraph, url: canonical } };
}

export default async function ArticlePage({ params }: SlugParams) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  if (!articleSource(slug, locale)) notFound();
  return <ArticleView slug={slug} locale={locale} shellLocale={locale} />;
}
