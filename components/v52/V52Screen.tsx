import type { Metadata } from "next";
import styles from "./Pages.module.css";
import workflow from "./Workflow.module.css";
import detail from "./Detail.module.css";
import { preload } from "react-dom";
import { JsonLd } from "@/components/JsonLd";
import { zh, type Locale } from "@/lib/i18n";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { v52Description, v52Doc, v52Route } from "@/lib/v52/catalog";
import { presentPublicHtml } from "@/lib/v52/public-surface";
import { fillHansProductFaq } from "@/lib/v52/product-faq";
import { geoApplicationSchema, geoPublicFeatures, geoReportImage, geoScanActions } from "@/lib/v52/geo-product";
import { GeoProductDetails } from "./GeoProductDetails";
import { ScanOverview } from "./ScanOverview";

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
  const meta = pageMetadata({ locale, path: v52Route(id), title: doc.title, description: v52Description(doc),
    ...(doc.geoDetails && { image: geoReportImage(locale), imageAlt: doc.geoDetails.imageAlt }),
  });
  if (id === "home") return { ...meta, title: { absolute: doc.title.length <= 65 ? doc.title : doc.title.slice(0, 64) + "…" } };
  return meta;
}

const HERO_WOFF2 = "/assets/hero/Roboto-VariableFont_wdth,wght.woff2";
const HERO_DESKTOP_POSTER = ' poster="assets/hero/poster-desktop-en.png"';
const HERO_RESPONSIVE_POSTER =
  ' data-poster-desktop="/assets/hero/poster-desktop-en.webp" data-poster-mobile="/assets/hero/poster-mobile-zh.webp"';

function homePosterDataAttributes(html: string): string {
  const count = html.split(HERO_DESKTOP_POSTER).length - 1;
  if (count !== 1) throw new Error(`home hero desktop poster attribute count ${count}`);
  return html.replace(HERO_DESKTOP_POSTER, HERO_RESPONSIVE_POSTER);
}

/** Renders one locked v5.2 page body. The route shell supplies the nav and footer. */
export function V52Screen({ locale, id }: { locale: Locale; id: string }) {
  const doc = v52Doc(locale, id);
  // The report guide precedes the existing consultation CTA in all three catalog layouts.
  const html = doc.reportGuide ? doc.main.replace('<section class="final">', `${doc.reportGuide}$&`) : doc.main;
  const body = geoScanActions(presentPublicHtml(html, locale), locale);
  let main = doc.geoDetails ? geoPublicFeatures(body, locale, doc.geoDetails.brandedReports) : body;
  if (locale === "zh-hans") {
    main = fillHansProductFaq(main, id);
    if (id === "cases/property") {
      main = main.replace(/(<p>\s*)\*(例子[一二]：[^*<>]+。)\*/g, "$1<em>$2</em>");
    }
    if (id === "about") {
      main = main.replace(/<h2>\d+\. (我们的工作方式|团队|联系我们)<\/h2>/g, "<h2>$1</h2>");
    }
  }
  if (id === "home") main = homePosterDataAttributes(body);
  if (id === "products/aip") {
    // Both catalog formats have exactly one three-step workflow with bold lead-ins.
    main = body.replace(/<(ol class="steps|ul class="bul)">(?=<li(?: class="step")?><strong>(?:Research\.|資料研究。|资料研究。)<\/strong>)/, '<$1 workflow-steps">');
  }
  const crumbs = v52Crumbs(locale, id, doc.title);
  const pageClass = [
    id === "home" && styles.screen,
    id === "products" && "v52-products",
    id.startsWith("products/") && "v52-product",
    id === "products/aip" && workflow.story,
    (id.startsWith("products/") || id.startsWith("cases/")) && detail.detail,
    id.startsWith("cases/") && detail.caseFile,
  ].filter(Boolean).join(" ") || undefined;
  // A JSX preload is emitted twice on this Next/React SSR path: once as the
  // floated resource hint and again inside the layout head. preload() is the
  // single hint, the same call next/font uses. Traditional home keeps the
  // existing :lang(zh-Hant) family override, so it does not request this face.
  if (id === "home" && locale !== "zh-hant") {
    const latinFace = locale === "zh-hans" ? "/assets/hero/roboto-hans-hero.woff2" : HERO_WOFF2;
    preload(latinFace, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  if (id === "home" && locale !== "en") {
    const headlineFace = locale === "zh-hant" ? "noto-tc-home-hero" : "c2-hans-bold";
    preload(`/assets/hero/${headlineFace}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  return (
    <>
      {crumbs ? <JsonLd data={crumbs} /> : null}
      {doc.geoDetails && <JsonLd data={geoApplicationSchema(locale, doc.description)} />}
      {id === "home" ? (
        // The locked hero sheet must stay a root URL so its relative font and mask paths resolve.
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href="/hero-c2.css" precedence="hero" />
      ) : null}
      {id === "home" && locale !== "en" ? (
        // These faces cover the home copy with smaller slices of the same licensed fonts.
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href={`/assets/hero/home-${locale.slice(3)}.css`} precedence="hero" />
      ) : null}
      {id === "home" && locale === "zh-hant" ? (
        <noscript>
          {/* eslint-disable-next-line @next/next/no-css-tags */}
          <link rel="stylesheet" href="/assets/hero/home-hant-body.css" />
        </noscript>
      ) : null}
      {id === "scan" ? <ScanOverview locale={locale} /> : (
        <div data-hero-captions={doc.heroCaptions && JSON.stringify(doc.heroCaptions)} className={pageClass} dangerouslySetInnerHTML={{ __html: main }} />
      )}
      {doc.geoDetails && <GeoProductDetails locale={locale} copy={doc.geoDetails} />}
    </>
  );
}
