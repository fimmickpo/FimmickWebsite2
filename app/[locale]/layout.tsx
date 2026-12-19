import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
// Every route’s sheets (award pass 2, 8.2.3). Route-specific sheets load from their routes, after
// these: cinematic.css + award-home.css (the homepage), diagrams.css and examples.css (the pages that
// draw diagrams or show worked examples) and contact.css (contact).
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/components.css";
import "../styles/shell.css";
import "../styles/pages.css";
import "../styles/editorial.css";
import "../styles/award.css";
import "../styles/unified.css";
// The v5.2 shared rules (tokens, buttons, header, menu, sticky bar, footer), bundled last so they keep their
// place in the cascade: after every other sheet, including the home screen's CSS module, which is imported
// here first for that reason (the v5.2 rules load after it and win ties). The v5.2 page-body rules
// (v52-pages.css) are imported first by each route that renders V52Screen, so they follow these and come
// before that route's own sheets.
import "@/components/v52/Pages.module.css";
import "../styles/v52-chrome.css";
import { fontVariables } from "../fonts";
import { Consent, Gtm } from "@/components/analytics/Gtm";
import { FieldMonitor } from "@/components/analytics/FieldMonitor";
import { ClickTracker } from "@/components/analytics/ClickTracker";
import { JsonLd } from "@/components/JsonLd";
import { homeDocumentTitle } from "@/content/home";
import { isLocale, localeMeta, locales } from "@/lib/i18n";
import { canonicalOrigin, isProduction } from "@/lib/env";
import { localeUrl, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { hubChildren } from "@/lib/v52/hub-children";
import { notoFaces } from "@/lib/noto";
import { notoScFaces } from "@/lib/noto-sc";


export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    metadataBase: new URL(canonicalOrigin),
    title: { default: homeDocumentTitle(locale), template: "%s | FIMMICK" },
    applicationName: "FIMMICK",
    // Icons and the manifest come from the file conventions: app/icon.svg, app/apple-icon.png, app/manifest.ts.
    robots: isProduction() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/**
 * Runs before paint: marks JS availability so reveal styles never hide content without JS. A reload or a
 * Back/Forward load (not from the bfcache) also gets data-cv-off: the browser restores the old scroll offset,
 * which only lands on the same spot if every section above it has its real height, so the sections that
 * otherwise skip rendering until near the viewport (v52-pages.css, v52-chrome.css) render at once. A soft
 * Back/Forward (an App Router popstate: the navigation type stays the first load's) sets it too, from then on
 * for this document. This listener is added before the router's, so it runs first and the restored page is
 * laid out at full height before its scroll position is restored. The same listener turns smooth scrolling
 * off and forces a reflow before that restoration: with scroll-behavior smooth, Firefox animates the
 * restored offset and clamps it to the scroll range of the page being left, so Back onto a deeper page
 * lands short. The previous scroll behavior returns on the following frames.
 */
const bootScript = `document.documentElement.classList.add('js');try{var n=performance.getEntriesByType('navigation')[0];if(n&&(n.type==='reload'||n.type==='back_forward'))document.documentElement.setAttribute('data-cv-off','')}catch(e){}addEventListener('popstate',function(){var h=document.documentElement;h.setAttribute('data-cv-off','');var b=h.style.scrollBehavior;h.style.scrollBehavior='auto';h.getClientRects();var r=function(){h.style.scrollBehavior=b};requestAnimationFrame(function(){requestAnimationFrame(r)})});`;

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={localeMeta[locale].htmlLang} className={fontVariables} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        {locale !== "en" ? (
          // Phase 4 audit (8 Dec 2026): the rules used to load as a separate media="print" sheet switched on
          // after load. On a slow phone it arrived at about 1.8 s, during hydration, and applying it restyled
          // and re-shaped the whole page in one 400–900 ms task. Inlined, the faces are known at the first
          // style pass: TBT on the zh-Hant hubs fell from 350–470 ms to about 110 ms and LCP improved, with
          // the same fonts (font-display: swap). English pages still carry none of it.
          // Track 1 (T1.1b): zh-Hant inlines Noto Sans TC; zh-Hans inlines its own Noto Sans SC subsets.
          <style id="noto-faces" dangerouslySetInnerHTML={{ __html: locale === "zh-hans" ? notoScFaces : notoFaces }} />
        ) : null}
        <JsonLd data={{ ...organizationJsonLd(), hasOfferCatalog: productCatalog(locale) }} />
        <JsonLd data={websiteJsonLd(locale)} />
      </head>
      <body>
        <Gtm />
        <Consent locale={locale} />
        {/* Field Core Web Vitals and script errors (R11, docs/monitoring.md); off in development or with NEXT_PUBLIC_RUM=off. */}
        {process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_RUM !== "off" ? <FieldMonitor /> : null}
        <ClickTracker />
        {children}
      </body>
    </html>
  );
}

/**
 * The products the /products hub lists, in its order and this locale's names: the same list the hub's
 * ItemList and /llms.txt carry, so an answer engine reads one product line-up wherever it looks.
 */
function productCatalog(locale: (typeof locales)[number]) {
  return {
    "@type": "OfferCatalog",
    name: locale === "en" ? "FIMMICK products" : locale === "zh-hant" ? "FIMMICK 產品" : "FIMMICK 产品",
    url: localeUrl(locale, "/products"),
    itemListElement: hubChildren(locale, "products").map((p, i) => ({
      "@type": "Offer",
      position: i + 1,
      itemOffered: { "@type": "Service", name: p.name.replace(/\s*[|｜]\s*FIMMICK\s*$/, "").split(" — ")[0].trim(), url: localeUrl(locale, p.path) },
    })),
  };
}
