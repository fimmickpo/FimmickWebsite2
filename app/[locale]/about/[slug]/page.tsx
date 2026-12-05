import "@/app/styles/company.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";
import { localeSlugParams, resolveLocale, type SlugParams } from "@/lib/page";
import { pageMetadata } from "@/lib/seo";
import { aboutPages, leaders, type AboutPage } from "@/content/company";
import { ABOUT_META } from "@/content/company-meta";
import { concerns } from "@/content/credential";
import { JsonLd } from "@/components/JsonLd";
import { aboutPageJsonLd, leadersJsonLd, visibleFaqJsonLd } from "@/lib/company-seo";
import { HowWeWork, Leadership, OurStory, RegionalDelivery, WhyFimmick } from "@/components/company/AboutPages";

export const dynamicParams = false;
export function generateStaticParams() {
  return localeSlugParams([...aboutPages]);
}

const BODIES: Record<AboutPage, (props: { locale: Locale }) => React.ReactNode> = {
  "our-story": OurStory,
  "how-we-work": HowWeWork,
  "why-fimmick": WhyFimmick,
  "asia-delivery": RegionalDelivery,
  team: Leadership,
};

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const slug = (await params).slug as AboutPage;
  const meta = ABOUT_META[`/about/${slug}`];
  if (!meta) return {};
  return pageMetadata({ locale, path: `/about/${slug}`, title: t(meta.title, locale), description: t(meta.description, locale), generatedImage: true });
}

export default async function AboutSubPage({ params }: SlugParams) {
  const locale = await resolveLocale(params);
  const slug = (await params).slug as AboutPage;
  const Body = BODIES[slug];
  const meta = ABOUT_META[`/about/${slug}`];
  if (!Body || !meta) notFound();
  const path = `/about/${slug}`;
  // The concerns on How we work are shown as questions and answers; the FAQPage repeats only those.
  const faq =
    slug === "how-we-work"
      ? visibleFaqJsonLd(
          locale,
          path,
          concerns.items.map((item) => ({ question: t(item.concern, locale), answer: `${t(item.arrangement, locale)}${locale === "en" ? ". " : "。"}${t(item.detail, locale)}` })),
        )
      : null;
  return (
    <div className="co-page">
      <JsonLd data={aboutPageJsonLd(locale, path, t(meta.title, locale), t(meta.description, locale))} />
      {faq ? <JsonLd data={faq} /> : null}
      {slug === "team" ? <JsonLd data={leadersJsonLd(locale, path, leaders.map((l) => ({ name: l.name, jobTitle: t(l.role, locale), description: t(l.bio, locale), linkedin: l.linkedin })))} /> : null}
      <Body locale={locale} />
    </div>
  );
}
