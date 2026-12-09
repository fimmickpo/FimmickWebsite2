import type { Metadata } from "next";
import Link from "@/components/AppLink";
import { href, t, zh } from "@/lib/i18n";
import { resolveLocale, type LocaleParams } from "@/lib/page";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { faqJsonLdFromItems } from "@/lib/v52/structured-data";
import { paths } from "@/lib/routes";
import { startOptions } from "@/content/home";
import { solutions } from "@/content/solutions";
import { ui } from "@/content/ui";
import { PageHero, SectionHead, Faq, TableWrap } from "@/components/ui";
import { EnquirySection } from "@/components/blocks";
import { howToStartCopy as copy, howToStartFaqItems, howToStartFaqs as faqs } from "@/content/how-to-start";

const steps = [
  { title: { en: "Tell us the work", zh: "告訴我們您的工作" }, copy: { en: "Name, email, company and the work you want to improve. That is all we need to start.", zh: "姓名、電郵、公司及您想改善的工作——這些已足夠開始。" } },
  { title: { en: "We reply by email", zh: "我們以電郵回覆" }, copy: { en: "A FIMMICK team member reviews the request and proposes a time to talk. Nothing is booked until you confirm.", zh: "FIMMICK 同事會審閱要求並建議傾談時間；在您確認前不會預約任何事項。" } },
  { title: { en: "Scope conversation", zh: "範圍傾談" }, copy: { en: "We look at inputs, review points, systems and the output you need, then suggest a starting scope.", zh: "我們會了解輸入、審閱環節、系統及所需輸出，再建議起步範圍。" } },
  { title: { en: "Written proposal", zh: "書面建議" }, copy: { en: "Scope, responsibilities, dependencies and commercial terms are agreed in writing before work begins.", zh: "範圍、責任、依賴條件及商業條款會在開始前以書面議定。" } },
];

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMetadata({ locale, path: "/how-to-start", title: t(copy.title, locale), description: t(copy.lead, locale) });
}

export default async function HowToStartPage({ params }: LocaleParams) {
  const locale = await resolveLocale(params);
  const en = locale === "en";
  return (
    <>
      <JsonLd data={webPageJsonLd({ locale, path: "/how-to-start", title: t(copy.title, locale), description: t(copy.lead, locale) })} />
      <JsonLd data={faqJsonLdFromItems(locale, "/how-to-start", howToStartFaqItems(locale))} />
      <PageHero locale={locale} crumbs={[{ label: t(copy.title, locale) }]} eyebrow={t(copy.title, locale)} title={en ? "Start with one defined workflow." : zh("由一個清楚的流程開始。", locale)} accent={en ? "one defined workflow." : zh("一個清楚的流程", locale)} lead={t(copy.lead, locale)} />
      <section className="section">
        <div className="container">
          <SectionHead eyebrow={en ? "Three ways to work with us" : zh("三種合作方式", locale)} title={en ? "How much should FIMMICK do?" : zh("由 FIMMICK 承擔多少？", locale)} />
          <div className="start-grid">
            {startOptions.map((o, i) => (
              <div key={o.id} className="start-card">
                <span className="number-tag">0{i + 1}</span>
                <h3>{t(o.title, locale)}</h3>
                <p className="muted">{t(o.forWho, locale)}</p>
                <ul className="check-list small">{t(o.includes, locale).map((x) => <li key={x}>{x}</li>)}</ul>
                <p className="small"><strong>{en ? "You provide: " : zh("您需要提供：", locale)}</strong>{t(o.youProvide, locale)}</p>
                <Link className="btn btn--small" href={href(locale, paths.contact({ intent: o.intent as never }))}>{t(o.cta, locale)}</Link>
              </div>
            ))}
          </div>
          <div className="grid grid-2" style={{ marginTop: 24 }}>
            <Link className="hub-card" href={href(locale, "/ai-transformation")}>
              <h3>{en ? "Planning a wider change?" : zh("規劃更大範圍的轉變？", locale)}</h3>
              <p className="muted small">{en ? "Start with AI Transformation: readiness, roadmap, workflow design and governance." : zh("由 AI 轉型開始：準備度、路線圖、流程設計及管治。", locale)}</p>
              <span className="card-foot">{en ? "AI Transformation" : zh("AI 轉型", locale)} →</span>
            </Link>
            <Link className="hub-card" href={href(locale, "/services")}>
              <h3>{en ? "Need specialists for one job?" : zh("需要專家處理一項工作？", locale)}</h3>
              <p className="muted small">{en ? "Sixteen services with defined deliverables and starting scopes." : zh("十六項服務，各有明確交付成果及起步範圍。", locale)}</p>
              <span className="card-foot">{en ? "Services" : zh("專業服務", locale)} →</span>
            </Link>
          </div>
        </div>
      </section>
      <section className="section section--surface">
        <div className="container">
          <SectionHead eyebrow={en ? "Starting scopes" : zh("起步範圍", locale)} title={en ? "Typical first scopes by business job" : zh("按業務工作劃分的一般起步範圍", locale)} />
          <TableWrap label={en ? "Typical first scopes by business job" : zh("按業務工作劃分的一般起步範圍", locale)}>
            <table className="data">
              <thead><tr><th scope="col">{en ? "Business job" : zh("業務工作", locale)}</th><th scope="col">{t(ui.startingScope, locale)}</th></tr></thead>
              <tbody>
                {solutions.map((s) => (
                  <tr key={s.id}><td><Link href={href(locale, paths.solution(s.id))}>{t(s.name, locale)}</Link></td><td>{t(s.startingScope, locale)}</td></tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionHead eyebrow={en ? "What happens after you contact us" : zh("聯絡我們之後", locale)} title={en ? "Four steps, no surprises" : zh("四個步驟，清楚透明", locale)} />
          <ol className="steps steps--row">{steps.map((s) => <li key={s.title.en}><h3>{t(s.title, locale)}</h3><p>{t(s.copy, locale)}</p></li>)}</ol>
        </div>
      </section>
      <section className="section section--surface">
        <div className="container split">
          <div className="stack"><p className="eyebrow">{t(ui.faqs, locale)}</p><h2>{en ? "Before you get in touch" : zh("聯絡我們之前", locale)}</h2></div>
          <Faq items={faqs} locale={locale} />
        </div>
      </section>
      <EnquirySection locale={locale} title={en ? "Tell us which work to improve" : zh("告訴我們想改善哪項工作", locale)} primary={{ label: t(ui.requestDemo, locale), to: "/contact?intent=demo" }} secondary={{ label: en ? "Explore a partnership" : zh("探討合作", locale), to: paths.contact({ intent: "partnership" }) }} />
    </>
  );
}
