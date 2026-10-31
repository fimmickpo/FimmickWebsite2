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
import { fontVariables } from "../fonts";
import { Shell } from "@/components/shell/Shell";
import { Gtm } from "@/components/analytics/Gtm";
import { ClickTracker } from "@/components/analytics/ClickTracker";
import { JsonLd } from "@/components/JsonLd";
import { homeDocumentTitle } from "@/content/home";
import { isLocale, localeMeta, locales } from "@/lib/i18n";
import { canonicalOrigin, isProduction } from "@/lib/env";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";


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

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={localeMeta[locale].htmlLang} className={fontVariables} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        {locale === "zh-hant" ? (
          // Noto's unicode-range sheet stays off the English bundle (the 50 KB services budget).
          // eslint-disable-next-line @next/next/no-css-tags
          <link rel="stylesheet" href="/fonts/noto-sans-tc.css" />
        ) : null}
        {locale === "zh-hans" ? (
          // eslint-disable-next-line @next/next/no-css-tags
          <link rel="stylesheet" href="/fonts/noto-sans-sc.css" />
        ) : null}
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd(locale)} />
      </head>
      <body>
        <Gtm />
        <ClickTracker />
        <Shell locale={locale}>{children}</Shell>
      </body>
    </html>
  );
}
