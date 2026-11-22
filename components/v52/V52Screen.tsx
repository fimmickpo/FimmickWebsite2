import type { Metadata } from "next";
import styles from "./Pages.module.css";
import { preload } from "react-dom";
import { JsonLd } from "@/components/JsonLd";
import { zh, type Locale } from "@/lib/i18n";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { v52Description, v52Doc, v52MetaDoc, v52Route } from "@/lib/v52/catalog";
import { serviceDetail } from "@/lib/v52/pages/services";
import { ServiceDetail } from "@/components/v52/pages/ServiceDetail";
import { caseDetail } from "@/lib/v52/pages/cases";
import { CaseDetail } from "@/components/v52/pages/CaseDetail";
import { productDetail } from "@/lib/v52/pages/products";
import { solutionDetail } from "@/lib/v52/pages/solutions";
import { legalDetail } from "@/lib/v52/pages/legal";
import { hubDetail } from "@/lib/v52/pages/hubs";
import { formPageDetail } from "@/lib/v52/pages/forms";
import { ScanLeadForm } from "@/components/v52/forms/ScanLeadForm";
import { BookingForm } from "@/components/v52/forms/BookingForm";
import { treeFaqItems } from "@/lib/v52/pages/tree";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ProductDetail } from "@/components/v52/pages/ProductDetail";
import { faqJsonLd, faqJsonLdFromItems, serviceJsonLd } from "@/lib/v52/structured-data";
import { hasV52ShareImage } from "@/lib/og-v52";
import { presentPublicHtml } from "@/lib/v52/public-surface";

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
  const doc = v52MetaDoc(locale, id);
  // Pages whose route draws its own share card (lib/og-v52.ts) leave og:image to that file.
  const meta = pageMetadata({ locale, path: v52Route(id), title: doc.title, description: v52Description(doc), generatedImage: hasV52ShareImage(id) });
  if (id === "home") return { ...meta, title: { absolute: doc.title.length <= 65 ? doc.title : doc.title.slice(0, 64) + "…" } };
  return meta;
}

const HERO_WOFF2 = "/assets/hero/Roboto-VariableFont_wdth,wght.woff2";
const HERO_DESKTOP_POSTER = ' poster="assets/hero/poster-desktop-en.png"';
// The catalog's PNG posters are served as WebP (audit fix 5: 629 KB → 213 KB desktop, 226 KB → 89 KB
// mobile; SSIM 0.998 against the PNG). The PNGs stay as the masters.
const HERO_RESPONSIVE_POSTER =
  ' data-poster-desktop="assets/hero/poster-desktop-en.webp" data-poster-mobile="assets/hero/poster-mobile-zh.webp"';

function homePosterDataAttributes(html: string): string {
  const count = html.split(HERO_DESKTOP_POSTER).length - 1;
  if (count !== 1) throw new Error(`home hero desktop poster attribute count ${count}`);
  return html.replace(HERO_DESKTOP_POSTER, HERO_RESPONSIVE_POSTER);
}

/** Renders one locked v5.2 page body. The route shell supplies the nav and footer. */
export function V52Screen({ locale, id }: { locale: Locale; id: string }) {
  const doc = v52Doc(locale, id);
  const body = presentPublicHtml(doc.main, locale);
  const main = id === "home" ? homePosterDataAttributes(body) : body;
  const crumbs = v52Crumbs(locale, id, doc.title);
  const serviceContent = serviceDetail(id, locale);
  const caseContent = caseDetail(id, locale);
  const productContent = productDetail(id, locale);
  const solutionContent = solutionDetail(id, locale);
  const legalContent = legalDetail(id, locale);
  const hubContent = hubDetail(id, locale);
  const formContent = formPageDetail(id, locale);
  const tree = productContent ?? solutionContent ?? legalContent ?? hubContent ?? formContent;
  const meta = v52MetaDoc(locale, id);
  const service = serviceJsonLd(locale, id, v52Route(id), meta.title, meta.description);
  const faq = tree ? faqJsonLdFromItems(locale, v52Route(id), treeFaqItems(tree)) : faqJsonLd(locale, v52Route(id), main);
  // A JSX preload is emitted twice on this Next/React SSR path: once as the
  // floated resource hint and again inside the layout head. preload() is the
  // single hint, the same call next/font uses. Traditional home keeps the
  // existing :lang(zh-Hant) family override, so it does not request this face.
  if (id === "home" && locale !== "zh-hant") {
    preload(HERO_WOFF2, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  return (
    <>
      {crumbs ? <JsonLd data={crumbs} /> : null}
      {service ? <JsonLd data={service} /> : null}
      {faq ? <JsonLd data={faq} /> : null}
      {id === "home" ? (
        // The locked hero sheet must stay a root URL so its relative font and mask paths resolve.
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href="/hero-c2.css" />
      ) : null}
      {id === "home" && locale === "zh-hans" ? (
        // eslint-disable-next-line @next/next/no-css-tags
        <link rel="stylesheet" href="/v52/hans-hero.css" />
      ) : null}
      {serviceContent ? (
        // R9: migrated families render as components from typed content (docs/v52/R9-MIGRATION.md).
        <div>
          <ServiceDetail content={serviceContent} locale={locale} />
        </div>
      ) : caseContent ? (
        <div>
          <CaseDetail content={caseContent} locale={locale} />
        </div>
      ) : productContent ? (
        <div className="v52-product">
          <ProductDetail content={productContent} locale={locale} />
        </div>
      ) : solutionContent ? (
        <div>
          <ContentTree content={solutionContent} locale={locale} />
        </div>
      ) : legalContent ? (
        <div>
          <ContentTree content={legalContent} locale={locale} />
        </div>
      ) : hubContent ? (
        <div className={id === "products" ? "v52-products" : undefined}>
          <ContentTree content={hubContent} locale={locale} />
        </div>
      ) : formContent ? (
        <div>
          <ContentTree content={formContent} locale={locale} slots={{ "scan-form": <ScanLeadForm locale={locale} />, "booking-form": <BookingForm locale={locale} /> }} />
        </div>
      ) : (
        <div className={id === "home" ? styles.screen : id === "products" ? "v52-products" : id.startsWith("products/") ? "v52-product" : undefined} dangerouslySetInnerHTML={{ __html: main }} />
      )}
    </>
  );
}
