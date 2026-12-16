import { ServiceTable } from "./ServiceTable";
import type { ReactNode } from "react";
import { href, t, zh, type Locale } from "@/lib/i18n";
import type { ServiceBlock, ServiceDetailContent } from "@/lib/v52/pages/services";
import { paths } from "@/lib/routes";
import { products } from "@/content/products";
import { hubChildren } from "@/lib/v52/hub-children";
import { objectives, serviceById, services } from "@/content/services";
import { memberById } from "@/content/ecosystem";
import { casesFor } from "@/content/relations";
import { ui } from "@/content/ui";
import type { ProductId, ServiceId } from "@/content/types";
import { PageHero, SectionHead, LinkButton } from "@/components/ui";
import { CaseCards, EnquirySection, IndustryCards, ProductCards, RelatedSection, ServiceCards } from "@/components/blocks";
import Link from "@/components/AppLink";

/**
 * A service page in the industry-page layout (hero with a starting-scope card, the work, a suggested
 * workflow, FAQ, then related products, services, cases, industries and the closing call to action).
 *
 * The words are the approved service copy (content/v52/pages/services.json: headline, dek, sections, FAQ,
 * CTA). The workflow steps, inputs, deliverables and roles come from the service record the site already
 * publishes (content/services.ts). Related products and services are the ones the copy itself links.
 */
export function ServiceLanding({ id, content, locale }: { id: string; content: ServiceDetailContent; locale: Locale }) {
  const slug = id.replace(/^services\//, "") as ServiceId;
  const record = services.find((s) => s.id === slug);
  const en = locale === "en";
  const tr = (en: string, zhText: string) => (locale === "en" ? en : zh(zhText, locale));
  const booking = "/contact#book";

  const bounded = content.sections.find((s) => BOUNDED.test(s.heading));
  const hasDraftWorkflow = content.sections.some((section) => section.eyebrow === "建議流程");
  const faq = content.sections.find((s) => s.blocks.some((b) => b.type === "faq"));
  const body = content.sections.filter((s) => s !== bounded && s !== faq);
  const [dek, ...intro] = content.intro;
  const linked = linkedPaths(content);
  const productIds = uniq(linked.flatMap((p) => productFor(p)));
  const serviceIds = uniq(linked.flatMap((p) => serviceFor(p, slug)));
  const relatedProducts = productIds.length ? productIds : record?.products ?? [];
  // Products the copy links that the legacy registry does not cover (AI Creator Studio from the KOC page,
  // for one): carded from their published catalog title, so the rail matches the links in the copy.
  const catalogProducts = catalogProductCards(linked, locale);
  const evidence = record ? casesFor({ service: record.id }, 3) : [];
  const objective = record ? objectives.find((o) => o.id === record.objective) : undefined;
  const accent = headlineAccent(content.title);
  const heroScreen = locale === "zh-hant" ? HERO_SCREENS[slug] : undefined;
  const showScope = Boolean(bounded || content.scopeNote || locale !== "zh-hant");
  const levelHeadings = locale === "zh-hant" && hasDraftWorkflow;

  const productCards = (
    <>
      <ProductCards locale={locale} ids={relatedProducts} />
      {catalogProducts.length ? (
        <div className="related-grid">
          {catalogProducts.map((p) => (
            <Link key={p.path} className="card card--link" href={href(locale, p.path)}>
              <h3>{p.name}</h3>
              {p.line ? <p className="small muted">{p.line}</p> : null}
              <span className="card-foot">
                {t(ui.howItWorks, locale)} <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      ) : null}
    </>
  );

  return (
    <>
      <PageHero
        locale={locale}
        crumbs={[{ label: tr("Services", "服務"), path: "/services" }, { label: content.eyebrow }]}
        eyebrow={hasDraftWorkflow ? content.eyebrow : `${objective ? t(objective.name, locale) : tr("Service", "服務")} · ${content.eyebrow}`}
        title={content.title}
        accent={accent}
        lead={<Inline text={dek} />}
        actions={<LinkButton to={href(locale, booking)} variant="accent">{content.cta.label}</LinkButton>}
        singleColumn={locale === "zh-hant" && !showScope && !heroScreen}
        aside={showScope ? (
          <div className="io-card io-card--out">
            <h2 style={{ fontSize: "1rem", marginBottom: 8 }}>{t(ui.startingScope, locale)}</h2>
            {bounded ? <Blocks blocks={bounded.blocks} small /> : record ? <p className="small">{t(record.startingScope, locale)}</p> : null}
            {content.scopeNote && <p className="small muted" style={{ marginTop: 12 }}>{content.scopeNote}</p>}
          </div>
        ) : heroScreen ? (
          <figure className={heroScreen.src.includes("geo-sample-report-card") ? "service-hero-screen service-hero-screen--portrait" : "service-hero-screen"}>
            {/* eslint-disable-next-line @next/next/no-img-element -- an approved hero screen served as is */}
            <img src={heroScreen.src} alt={heroScreen.alt} />
          </figure>
        ) : undefined}
      />

      <section className="section service-landing-work">
        <div className="container">
          {!hasDraftWorkflow && <SectionHead eyebrow={tr("The work", "工作範圍")} title={record ? t(record.problem, locale) : content.eyebrow} />}
          {intro.length || content.lead ? (
            <div className="service-landing-intro">
              {intro.map((text, i) => (
                <p key={i}>
                  <Inline text={text} />
                </p>
              ))}
              {content.lead ? <Blocks blocks={content.lead} /> : null}
            </div>
          ) : null}
          {body.length ? (
            <div className="io-grid service-landing-cards">
              {body.map((section) =>
                DECIDES.test(section.heading) ? (
                  <div key={section.heading} className="decision-callout">
                    {levelHeadings ? <h2>{section.heading}</h2> : <h3>{section.heading}</h3>}
                    <Blocks blocks={section.blocks} subheadingAs={levelHeadings ? "h3" : "h4"} />
                  </div>
                ) : (
                  <div key={section.heading} className={section.blocks.some((b) => b.type === "table") ? "io-card service-landing-table-card" : "io-card"}>
                    {section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}
                    {levelHeadings ? <h2>{section.heading}</h2> : <h3>{section.heading}</h3>}
                    <Blocks blocks={section.blocks} subheadingAs={levelHeadings ? "h3" : "h4"} />
                  </div>
                ),
              )}
            </div>
          ) : null}
        </div>
      </section>

      {record && !hasDraftWorkflow ? (
        <section className="section section--surface">
          <div className="container">
            <SectionHead eyebrow={tr("Suggested workflow", "建議流程")} title={tr("From source information to a reviewed result", "由來源資料到經審閱的成果")} lead={t(record.aiRole, locale)} />
            <ol className="journey">
              {record.process.map((step) => (
                <li key={step.title.en}>
                  <strong>{t(step.title, locale)}</strong>
                  <p>{t(step.copy, locale)}</p>
                </li>
              ))}
            </ol>
            <div className="io-grid" style={{ marginTop: 32 }}>
              <div className="io-card">
                <h3>{t(ui.inputs, locale)}</h3>
                <ul className="dot-list">{t(record.inputs, locale).map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
              <div className="io-card">
                <h3>{tr("Deliverables", "交付成果")}</h3>
                <ul className="check-list">{t(record.deliverables, locale).map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
              <div className="decision-callout">
                <strong>{t(ui.humanDecision, locale)}</strong>
                <ul className="check-list">
                  <li>{t(record.specialistRole, locale)}</li>
                  <li>{t(record.reviewResponsibility, locale)}</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {faq ? (
        <section className="section" id="faq">
          <div className="container service-landing-faq">
            <h2>{faq.heading}</h2>
            <div className="faq">
              {faq.blocks.flatMap((b) => (b.type === "faq" ? b.items : [])).map((item) => (
                <details key={item.q}>
                  <summary>
                    <Inline text={item.q} />
                  </summary>
                  <div>
                    <p>
                      <Inline text={item.a} />
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {relatedProducts.length || catalogProducts.length ? (
        <RelatedSection title={t(ui.relatedProducts, locale)} tint>
          {locale === "zh-hant" ? <div className="related-grid service-related-products">{productCards}</div> : productCards}
        </RelatedSection>
      ) : null}
      {serviceIds.length ? (
        <RelatedSection title={t(ui.relatedServices, locale)}>
          <ServiceCards locale={locale} ids={serviceIds} />
        </RelatedSection>
      ) : null}
      {evidence.length ? (
        <RelatedSection title={t(ui.relatedCases, locale)} tint>
          <CaseCards locale={locale} items={evidence} />
        </RelatedSection>
      ) : null}
      {record?.industries.length ? (
        <RelatedSection title={t(ui.relatedIndustries, locale)} tint={!evidence.length}>
          <IndustryCards locale={locale} ids={record.industries} />
        </RelatedSection>
      ) : null}
      {record?.members.length ? (
        <section className="section section--tight">
          <div className="container related-block">
            <h2>{t(ui.relatedEcosystem, locale)}</h2>
            <ul className="chips">
              {record.members.map((m) => (
                <li key={m}>
                  <Link className="chip chip--lime" href={href(locale, paths.member(m))}>
                    {memberById(m).name} — {t(memberById(m).role, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <EnquirySection locale={locale} title={content.cta.heading} body={content.cta.body} primary={{ label: content.cta.label, to: booking }} secondary={{ label: en ? "All services" : zh("全部服務", locale), to: "/services" }} />
    </>
  );
}

const BOUNDED = /^(Bounded start|有界線的起步|有界线的起步)$/;
const DECIDES = /^(Your team decides|由您的團隊決定|由您的团队决定)$/;

const uniq = <T,>(list: T[]) => [...new Set(list)];

/** On-site paths the copy links, locale prefix removed. */
function linkedPaths(content: ServiceDetailContent): string[] {
  const text = JSON.stringify(content);
  return [...text.matchAll(/\]\((\/[^)\s]+)\)/g)].map((m) => m[1].replace(/^\/(en|zh-hant|zh-hans)(?=\/)/, "").split("#")[0]);
}

/** Linked product pages outside the legacy registry, with the name and strapline of their catalog title. */
function catalogProductCards(linked: string[], locale: Locale) {
  const wanted = new Set(linked.filter((path) => /^\/products\/[a-z0-9-]+$/.test(path) && !productFor(path).length));
  if (!wanted.size) return [];
  return hubChildren(locale, "products")
    .filter((child) => wanted.has(child.path))
    .map((child) => {
      const [name, ...rest] = child.name.replace(/\s*[|｜]\s*FIMMICK\s*$/, "").split(/\s+[—–]\s+|——/);
      return { path: child.path, name: name.trim(), line: rest.join(" ").trim() };
    });
}

function productFor(path: string): ProductId[] {
  const product = products.find((p) => paths.product(p.id) === path);
  return product ? [product.id] : [];
}

function serviceFor(path: string, self: ServiceId): ServiceId[] {
  const m = path.match(/^\/services\/([^/]+)$/);
  if (!m || m[1] === self) return [];
  return services.some((s) => s.id === m[1]) ? [serviceById(m[1] as ServiceId).id] : [];
}

/** The phrase after the headline's colon, set as the editorial accent (as on the industry pages). */
const HERO_SCREENS: Partial<Record<ServiceId, { src: string; alt: string }>> = {
  digitalmarketing: { src: "/media/product-screens/studio-home.png", alt: "AI Content Studio" },
  "content-creative": { src: "/media/product-screens/studio-home.png", alt: "AI Content Studio" },
  "seo-aeo": { src: "/media/product-screens/geo-sample-report-card.png", alt: "GEO / AI SEO" },
  "crm-sales": { src: "/media/product-screens/crm-tasks.png", alt: "AI CRM" },
};

function headlineAccent(title: string): string | undefined {
  const m = title.match(/(?:：|: )([^：:]+)$/);
  return m && m[1].length <= 48 ? m[1].trim() : undefined;
}

function Blocks({ blocks, small, subheadingAs = "h4" }: { blocks: ServiceBlock[]; small?: boolean; subheadingAs?: "h3" | "h4" }) {
  return (
    <>
      {blocks.map((block, i) => {
        if (block.type === "subheading") {
          const Subheading = subheadingAs;
          return <Subheading key={i}>{block.text}</Subheading>;
        }
        if (block.type === "table") return <ServiceTable key={i} {...block} />;
        if (block.type === "p") return <p key={i} className={small ? "small" : undefined}><Inline text={block.text} /></p>;
        if (block.type === "faq") return null;
        const List = block.type === "ol" ? "ol" : "ul";
        return (
          <List key={i} className={block.type === "ol" ? "service-landing-ol" : "dot-list"}>
            {block.items.map((item, j) => (
              <li key={j}>
                <Inline text={item} />
              </li>
            ))}
          </List>
        );
      })}
    </>
  );
}

/** The two inline marks of the typed copy: **bold** and [label](/on-site/path). */
function Inline({ text }: { text: string }): ReactNode {
  if (!text.includes("**") && !text.includes("](")) return text;
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[(.+?)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) parts.push(<strong key={m.index}><Inline text={m[1]} /></strong>);
    else parts.push(<a key={m.index} href={m[3]}><Inline text={m[2]} /></a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
