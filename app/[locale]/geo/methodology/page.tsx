import type { Metadata } from "next";
import Link from "@/components/AppLink";
import { href, t } from "@/lib/i18n";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { pageMetadata } from "@/lib/seo";
import { canonicalOrigin } from "@/lib/env";
import { GEO_METHODOLOGY_DRAFT_DATE as DATE, NEW_GEO_METHOD_COPY_FOR_APPROVAL as COPY } from "@/content/geo-methodology";
import { Shell } from "@/components/shell/Shell";
import { localePath } from "@/lib/v52/server-pathname";
import { PageHero } from "@/components/ui";
import { JsonLd } from "@/components/JsonLd";

/**
 * GEO scan methodology (R3), DRAFT. Always noindex, not in the sitemap (lib/pages publicPages does not
 * list it) and linked from nowhere, until the GEO team confirms the items under "To confirm" and the
 * copy is approved. To publish: add it to publicPages, drop the robots override and the draft note, and
 * link it from /scan and /products/geo.
 */
export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const meta = pageMetadata({ locale, path: "/geo/methodology", title: t(COPY.title, locale).replace(/[.。]$/, ""), description: t(COPY.lead, locale) });
  return { ...meta, robots: { index: false, follow: false } };
}

export default async function GeoMethodologyPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const en = locale === "en";
  const title = t(COPY.title, locale);
  return (
    <Shell locale={locale} pathname={localePath(locale, "geo", "methodology")}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
          description: t(COPY.lead, locale),
          dateModified: DATE,
          inLanguage: en ? "en" : locale === "zh-hans" ? "zh-Hans" : "zh-Hant-HK",
          author: { "@type": "Organization", name: "FIMMICK", url: canonicalOrigin },
          publisher: { "@type": "Organization", name: "FIMMICK", url: canonicalOrigin },
          about: { "@type": "Thing", name: "GEO / AI SEO scan" },
        }}
      />
      <p className="notice container" role="note" style={{ marginTop: 16 }}>{t(COPY.draftNote, locale)}</p>
      <PageHero locale={locale} crumbs={[{ label: t(COPY.eyebrow, locale) }]} eyebrow={t(COPY.eyebrow, locale)} title={title} accent={t(COPY.accent, locale)} lead={t(COPY.lead, locale)} />
      <section className="section">
        <div className="container stack" style={{ maxWidth: 820 }}>
          <p className="micro muted">
            {t(COPY.reviewed, locale)}{en ? ": " : "："}<time dateTime={DATE}>{DATE}</time>
          </p>
          {COPY.sections.map((s) => (
            <section key={s.title.en} className="stack" style={{ ["--stack" as string]: "10px" }}>
              <h2>{t(s.title, locale)}</h2>
              <ul className="stack" style={{ ["--stack" as string]: "6px", paddingLeft: 20 }}>
                {s.items.map((item) => <li key={item.en}>{t(item, locale)}</li>)}
              </ul>
            </section>
          ))}
          <aside className="io-card stack" aria-labelledby="to-confirm">
            <h2 id="to-confirm" style={{ fontSize: "1.2rem" }}>{t(COPY.toConfirmTitle, locale)}</h2>
            <ol className="stack" style={{ ["--stack" as string]: "6px", paddingLeft: 20 }}>
              {COPY.toConfirm.map((item) => <li key={item.en}>{t(item, locale)}</li>)}
            </ol>
          </aside>
          <p>
            <Link className="btn btn--primary" href={href(locale, "/scan")}>{t(COPY.cta, locale)}</Link>
          </p>
        </div>
      </section>
    </Shell>
  );
}
