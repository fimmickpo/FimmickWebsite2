import { readFileSync } from "node:fs";
import { join } from "node:path";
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

/** Runs before paint: marks JS availability so reveal styles never hide content without JS. */
const bootScript = `document.documentElement.classList.add('js');`;

/**
 * Noto Sans TC's @font-face rules (public/fonts/noto-sans-tc.css, written by scripts/build-noto-subset.mjs),
 * read at build time and inlined in the head of the Chinese pages, comments and line breaks removed
 * (about 25 KB, 8 KB gzipped).
 */
const notoFaces = readFileSync(join(process.cwd(), "public/fonts/noto-sans-tc.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "");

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
          <style id="noto-faces" dangerouslySetInnerHTML={{ __html: notoFaces }} />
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
