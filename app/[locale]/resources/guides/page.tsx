import type { Metadata } from "next";
import Link from "@/components/AppLink";
import { href, t, formatDate, zh } from "@/lib/i18n";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { describeWith, pageMetadata, webPageJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { paths } from "@/lib/routes";
import { guides } from "@/content/resources";
import { workstreamById } from "@/content/transformation";
import { PageHero } from "@/components/ui";
import { EnquirySection } from "@/components/blocks";

const copy = {
  // The H1 (award pass 3); `title` stays the page's name in the crumbs and <title>.
  headline: { en: "Guides you can use before talking to anyone.", zh: "無須先找任何人傾談，下載即可使用。" },
  accent: { en: "before talking to anyone.", zh: "下載即可使用" },
  title: { en: "Guides & playbooks", zh: "指南與實務手冊" },
  lead: { en: "Practical downloads you can use before talking to anyone. Sample rows are labelled as samples.", zh: "無須先與任何人傾談便可使用的實用下載資料；示例內容已清楚標示。" },
};

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMetadata({ locale, path: "/resources/guides", title: t(copy.title, locale), description: describeWith(t(copy.lead, locale), t(guides[0].summary, locale)) });
}

export default async function GuidesPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const en = locale === "en";
  return (
    <>
      <JsonLd data={webPageJsonLd({ locale, path: "/resources/guides", title: t(copy.title, locale), description: describeWith(t(copy.lead, locale), t(guides[0].summary, locale)), type: "CollectionPage" })} />
      <PageHero locale={locale} crumbs={[{ label: en ? "Resources" : zh("資源中心", locale), path: "/resources" }, { label: t(copy.title, locale) }]} eyebrow={en ? "Resources" : zh("資源中心", locale)} title={t(copy.headline, locale)} accent={t(copy.accent, locale)} lead={t(copy.lead, locale)} />
      <section className="section">
        <div className="container stack" style={{ ["--stack" as string]: "24px" }}>
          {guides.map((g) => {
            const ws = g.related.workstream ? workstreamById(g.related.workstream) : undefined;
            return (
              <article key={g.slug} id={g.slug} className="io-card" style={{ display: "grid", gap: 16 }}>
                <p className="card-meta micro muted" style={{ fontWeight: 700 }}>
                  <span className="chip chip--lime">{t(g.format, locale)}</span> {formatDate(g.published, locale)}
                </p>
                <h2 style={{ fontSize: "1.6rem" }}>{t(g.title, locale)}</h2>
                <p className="muted">{t(g.summary, locale)}</p>
                <ul className="check-list small">{t(g.contents, locale).map((c) => <li key={c}>{c}</li>)}</ul>
                <div className="btn-row">
                  <a className="btn btn--accent" href={g.file.en.href} download hrefLang="en">{en ? "Download (English, PDF)" : zh("下載（英文 PDF）", locale)}</a>
                  <a className="btn btn--ghost" href={g.file["zh-hant"].href} download hrefLang="zh-Hant-HK">{en ? zh("Download (繁體中文, PDF)", locale) : zh("下載（繁體中文 PDF）", locale)}</a>
                  {ws ? <Link className="text-link" href={href(locale, paths.workstream(ws.id))}>{t(ws.name, locale)} →</Link> : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <EnquirySection locale={locale} title={en ? "Want help filling it in?" : zh("需要協助填寫？", locale)} primary={{ label: en ? "Discuss a transformation scope" : zh("討論轉型範圍", locale), to: paths.contact({ intent: "transformation", resource: "ai-readiness-checklist" }) }} />
    </>
  );
}
