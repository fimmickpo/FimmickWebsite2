import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";
import { localePath } from "@/lib/v52/server-pathname";
import { searchIndex } from "@/lib/search";
import { Shell } from "@/components/shell/Shell";
import { JsonLd } from "@/components/JsonLd";
import { SiteSearchPage, searchPageCopy } from "@/components/v52/pages/SiteSearchPage";

/** The site search (8 Dec 2026): every public page, by the title and description it publishes (lib/search). */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { title, lead } = searchPageCopy(locale);
  return pageMetadata({ locale, path: "/search", title, description: lead });
}

export default async function SearchPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const { title, lead } = searchPageCopy(locale);
  // Without a query (or without JavaScript), the page lists the site's overview pages.
  const overviews = (await searchIndex(locale)).filter((entry) => entry.k === "overview");
  return (
    <Shell locale={locale} pathname={localePath(locale, "search")}>
      <JsonLd data={webPageJsonLd({ locale, path: "/search", title, description: lead })} />
      <SiteSearchPage locale={locale} overviews={overviews} />
    </Shell>
  );
}
