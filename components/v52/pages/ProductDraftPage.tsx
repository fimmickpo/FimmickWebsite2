import type { Metadata } from "next";
import { href, t, type Locale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { Shell } from "@/components/shell/Shell";
import { localePath } from "@/lib/v52/server-pathname";
import { Faq, LinkButton, PageHero, SectionHead, TextLink } from "@/components/ui";
import { EnquirySection } from "@/components/blocks";
import { ProductScreens } from "@/components/v52/screens/ProductScreens";
import { ProductVideo } from "@/components/v52/demos/ProductVideo";
import { PRODUCT_PAGE_COPY as COPY, type ProductDraft, type ProductDraftSlug } from "@/content/product-drafts";

/**
 * A product page built from content/product-drafts.ts (AI Content Calendar, AI Ad Copilot), published
 * 30 Nov 2026: listed in publicPages and linked from the /products hub cards and the Products menu.
 */
export function productDraftMetadata(locale: Locale, slug: ProductDraftSlug): Metadata {
  const page = COPY.pages[slug];
  return pageMetadata({ locale, path: `/products/${slug}`, title: `${page.name} — ${t(page.title, locale).replace(/[.。]$/, "")}`, description: t(page.lead, locale) });
}

export function ProductDraftPage({ locale, slug }: { locale: Locale; slug: ProductDraftSlug }) {
  const page: ProductDraft = COPY.pages[slug];
  return (
    <Shell locale={locale} pathname={localePath(locale, "products", slug)}>
      <PageHero
        locale={locale}
        crumbs={[{ label: t(COPY.products, locale), path: "/products" }, { label: page.name }]}
        eyebrow={page.name}
        title={t(page.title, locale)}
        accent={t(page.accent, locale)}
        lead={`${t(page.problem, locale)} ${t(page.lead, locale)}`}
        actions={<LinkButton to={`/${locale}/contact#book`} variant="accent">{t(COPY.cta, locale)}</LinkButton>}
      />
      <section className="section section--surface" aria-labelledby="problem">
        <div className="container">
          <SectionHead eyebrow={t(COPY.problem, locale)} title={<span id="problem">{t(page.pains.heading, locale)}</span>} />
          <div className="grid grid-3">
            {page.pains.items.map((card) => (
              <article key={card.title.en} className="card">
                <h3>{t(card.title, locale)}</h3>
                <p>{t(card.text, locale)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section" aria-labelledby="how">
        <div className="container">
          <SectionHead eyebrow={t(COPY.how, locale)} title={<span id="how">{t(page.steps.heading, locale)}</span>} />
          <ol className="grid grid-4" style={{ listStyle: "none", padding: 0 }}>
            {page.steps.items.map((step, i) => (
              <li key={step.title.en} className="card">
                <p className="number-tag">{String(i + 1).padStart(2, "0")}</p>
                <h3>{t(step.title, locale)}</h3>
                <p>{t(step.text, locale)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      {/* Captured screens and the film follow the problem and the steps: the proof, not the opener. */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container stack" style={{ ["--stack" as string]: "24px" }}>
          <ProductScreens id={slug} locale={locale} />
          <ProductVideo id={slug} locale={locale} />
        </div>
      </section>
      <section className="section section--surface" aria-labelledby="features">
        <div className="container stack" style={{ ["--stack" as string]: "12px" }}>
          <h2 id="features">{t(COPY.features, locale)}</h2>
          <ul className="check-list" style={{ maxWidth: 820 }}>
            {page.features.map((f) => <li key={f.formLine} data-form-line={f.formLine}>{t(f.text, locale)}</li>)}
          </ul>
          <p className="muted" style={{ maxWidth: 820 }}>{t(page.boundary, locale)}</p>
        </div>
      </section>
      {page.proof ? (
        <section className="section" aria-labelledby="proof">
          <div className="container stack" style={{ ["--stack" as string]: "12px", maxWidth: 820 }}>
            <h2 id="proof">{t(COPY.proof, locale)}</h2>
            <p>{t(page.proof.text, locale)}</p>
            <p><TextLink to={href(locale, page.proof.href)}>{t(page.proof.label, locale)}</TextLink></p>
          </div>
        </section>
      ) : null}
      <section className="section" aria-labelledby="faq">
        <div className="container stack" style={{ ["--stack" as string]: "16px", maxWidth: 820 }}>
          <h2 id="faq">{t(COPY.faq, locale)}</h2>
          <Faq locale={locale} items={page.faqs} />
        </div>
      </section>
      <EnquirySection
        locale={locale}
        title={t(COPY.finalTitle, locale)}
        primary={{ label: t(COPY.cta, locale), to: "/contact#book" }}
        secondary={{ label: t(COPY.back, locale), to: "/products" }}
      />
    </Shell>
  );
}
