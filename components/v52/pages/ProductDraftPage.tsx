import type { Metadata } from "next";
import { href, t, type Locale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { Shell } from "@/components/shell/Shell";
import { localePath } from "@/lib/v52/server-pathname";
import { LinkButton, PageHero } from "@/components/ui";
import { ProductScreens } from "@/components/v52/screens/ProductScreens";
import { ProductVideo } from "@/components/v52/demos/ProductVideo";
import { PRODUCT_PAGE_COPY as COPY, type ProductDraftSlug } from "@/content/product-drafts";

/**
 * A product page built from content/product-drafts.ts (AI Content Calendar, AI Ad Copilot), published
 * 30 Nov 2026: listed in publicPages and linked from the /products hub cards and the Products menu.
 */
export function productDraftMetadata(locale: Locale, slug: ProductDraftSlug): Metadata {
  const page = COPY.pages[slug];
  return pageMetadata({ locale, path: `/products/${slug}`, title: `${page.name} — ${t(page.title, locale).replace(/[.。]$/, "")}`, description: t(page.lead, locale) });
}

export function ProductDraftPage({ locale, slug }: { locale: Locale; slug: ProductDraftSlug }) {
  const page = COPY.pages[slug];
  return (
    <Shell locale={locale} pathname={localePath(locale, "products", slug)}>
      <PageHero
        locale={locale}
        crumbs={[{ label: t(COPY.products, locale), path: "/products" }, { label: page.name }]}
        eyebrow={page.name}
        title={t(page.title, locale)}
        accent={t(page.accent, locale)}
        lead={t(page.lead, locale)}
        actions={<LinkButton to={`/${locale}/contact#book`} variant="accent">{t(COPY.cta, locale)}</LinkButton>}
      />
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container stack" style={{ ["--stack" as string]: "24px" }}>
          <ProductScreens id={slug} locale={locale} />
          <ProductVideo id={slug} locale={locale} />
          <section className="stack" aria-labelledby="features" style={{ ["--stack" as string]: "12px" }}>
            <h2 id="features">{t(COPY.features, locale)}</h2>
            <ul className="stack" style={{ ["--stack" as string]: "6px", paddingLeft: 20, maxWidth: 820 }}>
              {page.features.map((f) => <li key={f.formLine} data-form-line={f.formLine}>{t(f.text, locale)}</li>)}
            </ul>
            <p className="muted" style={{ maxWidth: 820 }}>{t(page.boundary, locale)}</p>
          </section>
          <div className="row" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <LinkButton to={`/${locale}/contact#book`} variant="accent">{t(COPY.cta, locale)}</LinkButton>
            <LinkButton to={href(locale, "/products")} variant="ghost">{t(COPY.back, locale)}</LinkButton>
          </div>
        </div>
      </section>
    </Shell>
  );
}
