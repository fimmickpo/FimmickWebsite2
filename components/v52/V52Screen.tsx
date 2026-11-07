import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { zh, type Locale } from "@/lib/i18n";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { v52Description, v52Doc, v52Route } from "@/lib/v52/catalog";

const sectionZh: Record<string, string> = {
  products: "產品",
  solutions: "方案",
  services: "服務",
  cases: "案例",
  about: "關於",
};

/** Hierarchy for pages whose locked body has no visible trail. The last crumb is the page itself. */
function v52Crumbs(locale: Locale, id: string, title: string) {
  const route = v52Route(id);
  if (route === "/") return null;
  const parts = route.split("/").filter(Boolean);
  const items: { name: string; path?: string }[] = [{ name: locale === "en" ? "Home" : zh("首頁", locale), path: "/" }];
  if (parts.length > 1) {
    const key = parts[0];
    const name = locale === "en" ? key.charAt(0).toUpperCase() + key.slice(1) : zh(sectionZh[key] ?? key, locale);
    items.push({ name, path: `/${key}` });
  }
  items.push({ name: title.split(" — ")[0].trim() || title });
  return breadcrumbJsonLd(locale, items);
}

export function v52Metadata(locale: Locale, id: string): Metadata {
  const doc = v52Doc(locale, id);
  const meta = pageMetadata({ locale, path: v52Route(id), title: doc.title, description: v52Description(doc) });
  if (id === "home") return { ...meta, title: { absolute: doc.title.length <= 65 ? doc.title : doc.title.slice(0, 64) + "…" } };
  return meta;
}

/** Renders one locked v5.2 page body. The route shell supplies the nav and footer. */
export function V52Screen({ locale, id }: { locale: Locale; id: string }) {
  const doc = v52Doc(locale, id);
  const crumbs = v52Crumbs(locale, id, doc.title);
  return (
    <>
      {crumbs ? <JsonLd data={crumbs} /> : null}
      {id === "home" ? (
        // The locked hero sheet must stay a root URL so its relative font and mask paths resolve.
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href="/hero-c2.css" />
      ) : null}
      {id === "home" && locale === "zh-hans" ? (
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href="/v52/hans-hero.css" />
      ) : null}
      <div dangerouslySetInnerHTML={{ __html: doc.main }} />
    </>
  );
}
