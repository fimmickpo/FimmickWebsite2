import type { Metadata } from "next";
import { preload } from "react-dom";
import { JsonLd } from "@/components/JsonLd";
import { zh, type Locale } from "@/lib/i18n";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { v52Catalog, v52Description, v52Doc, v52MetaDoc, v52Route } from "@/lib/v52/catalog";
import { treeFaqItems } from "@/lib/v52/pages/tree";
import { isSolutionLanding } from "@/lib/v52/pages/solutions";
import { isServiceLanding, serviceDetail, serviceFaqItems } from "@/lib/v52/pages/services";
import { faqJsonLdFromItems, serviceJsonLd, softwareApplicationJsonLd, webPageJsonLd } from "@/lib/v52/structured-data";
import { hasV52ShareImage } from "@/lib/og-v52";
import { publicPages } from "@/lib/pages";
import { V52PageBody, v52RenderedTree } from "@/components/v52/V52PageBody";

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
  const meta = pageMetadata({ locale, path: v52Route(id), title: doc.title, description: v52Description(doc), generatedImage: hasV52ShareImage(id) || id === "home" || id === "scan" });
  if (id === "home") return { ...meta, title: { absolute: doc.title.length <= 65 ? doc.title : doc.title.slice(0, 64) + "…" } };
  return meta;
}

const HERO_WOFF2 = "/assets/hero/Roboto-VariableFont_wdth,wght.woff2";
const HERO_POSTER = "/media/motion/hero-orb-v2-poster.webp";
/** The Simplified hero H1 (bold, font-display: block) is the LCP element; this face draws it. */
const HERO_TC_BOLD_WOFF2 = "/assets/hero/NotoSansTC-Bold-hero-v0.2.3.woff2";
/**
 * The pages a hub's ItemList names: the catalog pages of its section (the cases hub its cases), in catalog
 * order, that this locale actually serves. A catalog page without a route (services/ai-training redirects to
 * /seminars) is left out, as /llms-full.txt leaves it out.
 */
export function hubChildren(locale: Locale, id: string) {
  const routed = new Set(publicPages().filter((p) => p.locales.includes(locale)).map((p) => p.path));
  return Object.keys(v52Catalog().pages)
    .filter((child) => child.startsWith(`${id}/`) && routed.has(v52Route(child)))
    .map((child) => ({ name: v52MetaDoc(locale, child).title, path: v52Route(child) }));
}

/** Renders one locked v5.2 page body. The route shell supplies the nav and footer. */
export function V52Screen({ locale, id }: { locale: Locale; id: string }) {
  const doc = v52Doc(locale, id);
  // The service landing hero draws a visible trail that emits its own BreadcrumbList.
  const crumbs = isServiceLanding(id, locale) || isSolutionLanding(id, locale) ? null : v52Crumbs(locale, id, doc.title);
  const tree = v52RenderedTree(id, locale);
  const meta = v52MetaDoc(locale, id);
  const service = serviceJsonLd(locale, id, v52Route(id), meta.title, meta.description);
  const software = softwareApplicationJsonLd(locale, id, v52Route(id), meta.title, meta.description);
  // Service pages are typed content, not trees: their FAQ comes from the visible FAQ section.
  const serviceContent = tree ? null : serviceDetail(id, locale);
  const faqItems = tree ? treeFaqItems(tree) : serviceContent ? serviceFaqItems(serviceContent) : [];
  const faq = faqJsonLdFromItems(locale, v52Route(id), faqItems);
  const children = hubChildren(locale, id);
  const page = webPageJsonLd(locale, id, v52Route(id), meta.title, meta.description, children);
  // A JSX preload is emitted twice on this Next/React SSR path: once as the
  // floated resource hint and again inside the layout head. preload() is the
  // single hint, the same call next/font uses. Traditional home keeps the
  // existing :lang(zh-Hant) family override, so it does not request this face.
  if (id === "home") preload(HERO_POSTER, { as: "image", fetchPriority: "high" });
  // The poster is the English LCP. The hero face still preloads, at a lower priority, so it does not
  // take the first packets from that image. Simplified keeps the bold CJK face at high priority.
  if (id === "home" && locale !== "zh-hant") {
    preload(HERO_WOFF2, { as: "font", type: "font/woff2", crossOrigin: "anonymous", fetchPriority: locale === "en" ? "low" : "high" });
  }
  // Without this the browser finds the C2TC bold face only after the first layout (about 1.9 s on a
  // throttled phone), so the Simplified H1 stays blank until about 3.7 s. Traditional uses the site Noto.
  if (id === "home" && locale === "zh-hans") {
    preload(HERO_TC_BOLD_WOFF2, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  return (
    <>
      {crumbs ? <JsonLd data={crumbs} /> : null}
      {service ? <JsonLd data={service} /> : null}
      {software ? <JsonLd data={software} /> : null}
      {faq ? <JsonLd data={faq} /> : null}
      {page ? <JsonLd data={page} /> : null}
      <V52PageBody id={id} locale={locale} />
    </>
  );
}
