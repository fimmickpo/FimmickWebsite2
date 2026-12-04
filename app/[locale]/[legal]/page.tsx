import "@/app/styles/v52-pages.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { V52Screen, v52Metadata } from "@/components/v52/V52Screen";
import { locales, t, zh, type Locale } from "@/lib/i18n";
import { v52IdFor } from "@/lib/v52/routes";
import { resolveLocale } from "@/lib/page";
import { pageMetadata } from "@/lib/seo";
import { policies } from "@/content/legal";
import { Crumbs } from "@/components/ui";

type Props = { params: Promise<{ locale: string; legal: string }> };

/** Only the three preserved policy routes exist; anything else is a 404. */
export const dynamicParams = false;

/** The v5.2 policy body, or (zh-Hans terms and cookies, lib/v52/routes.ts) the older content/legal.ts text. */
const usesV52 = (locale: Locale, id: string) => policies.some((x) => x.id === id) && v52IdFor(locale, `/${id}`) !== null;

export function generateStaticParams() {
  return locales.flatMap((locale) => policies.map((p) => ({ locale, legal: p.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { legal } = await params;
  if (usesV52(locale, legal)) return v52Metadata(locale, legal);
  const p = policies.find((x) => x.id === legal);
  if (!p) return {};
  return pageMetadata({ locale, path: `/${p.id}`, title: t(p.title, locale), description: `${p.sections[0].body[0]} Last updated ${p.updated}.` });
}

export default async function PolicyPage({ params }: Props) {
  const locale = await resolveLocale(params);
  const { legal } = await params;
  if (usesV52(locale, legal)) return <V52Screen locale={locale} id={legal} />;
  const p = policies.find((x) => x.id === legal);
  if (!p) notFound();
  const en = locale === "en";
  return (
    <article className="section">
      <div className="container">
        <Crumbs locale={locale} items={[{ label: t(p.title, locale) }]} />
        <h1>{t(p.title, locale)}</h1>
        <p className="meta-row">{en ? "Last updated" : zh("最後更新", locale)}: {p.updated}</p>
        {!en ? <p className="archive-banner" style={{ marginTop: 20 }}>{zh("此政策以英文發布，以下為英文原文。", locale)}</p> : null}
        <div className="prose" lang="en" style={{ marginTop: 28 }}>
          {p.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.body.map((b, i) => <p key={i}>{b}</p>)}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
