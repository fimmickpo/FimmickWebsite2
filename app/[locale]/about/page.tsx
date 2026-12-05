import "@/app/styles/company.css";
import type { Metadata } from "next";
import { Shell } from "@/components/shell/Shell";
import { JsonLd } from "@/components/JsonLd";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { localePath } from "@/lib/v52/server-pathname";
import { pageMetadata } from "@/lib/seo";
import { aboutPageJsonLd } from "@/lib/company-seo";
import { AboutOverview } from "@/components/company/AboutPages";
import { ABOUT_META } from "@/content/company-meta";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const meta = ABOUT_META["/about"];
  return pageMetadata({ locale, path: "/about", title: t(meta.title, locale), description: t(meta.description, locale), generatedImage: true });
}

export default async function AboutPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const meta = ABOUT_META["/about"];
  return (
    <Shell locale={locale} pathname={localePath(locale, "about")}>
      <JsonLd data={aboutPageJsonLd(locale, "/about", t(meta.title, locale), t(meta.description, locale))} />
      <div className="co-page">
        <AboutOverview locale={locale} />
      </div>
    </Shell>
  );
}
