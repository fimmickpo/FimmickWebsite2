import styles from "./Pages.module.css";
import type { Locale } from "@/lib/i18n";
import { serviceDetail } from "@/lib/v52/pages/services";
import { caseDetail } from "@/lib/v52/pages/cases";
import { productDetail } from "@/lib/v52/pages/products";
import { solutionDetail } from "@/lib/v52/pages/solutions";
import { legalDetail } from "@/lib/v52/pages/legal";
import { hubDetail } from "@/lib/v52/pages/hubs";
import { formPageDetail } from "@/lib/v52/pages/forms";
import { homeDetail } from "@/lib/v52/pages/home";
import type { TreeNode } from "@/lib/v52/pages/tree";
import { ServiceDetail } from "@/components/v52/pages/ServiceDetail";
import { CaseDetail } from "@/components/v52/pages/CaseDetail";
import { ProductDetail } from "@/components/v52/pages/ProductDetail";
import { DEMO_PRODUCTS, ProductPreview } from "@/components/v52/demos/ProductDemo";
import { photoSlots } from "@/components/v52/media/SlotPhoto";
import { ProofSection } from "@/components/v52/proof/ProofSection";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ScanLeadForm } from "@/components/v52/forms/ScanLeadForm";
import { BookingForm } from "@/components/v52/forms/BookingForm";

/** The content tree of a v5.2 page (null for the fixed-schema families: services and cases). */
export function v52PageTree(id: string, locale: Locale): TreeNode[] | null {
  return productDetail(id, locale) ?? solutionDetail(id, locale) ?? legalDetail(id, locale) ?? hubDetail(id, locale) ?? formPageDetail(id, locale) ?? homeDetail(id, locale);
}

/** The tree a locale renders: zh-Hans without an override renders the English one (as V52PageBody does). */
export function v52RenderedTree(id: string, locale: Locale): TreeNode[] | null {
  return v52PageTree(id, locale) ?? (locale === "zh-hans" && !serviceDetail(id, locale) && !caseDetail(id, locale) ? v52PageTree(id, "en") : null);
}

/** Whether a v5.2 page has typed content in this locale (every catalog page does: tests/unit/r9-coverage.test.ts). */
export function hasV52PageBody(id: string, locale: Locale): boolean {
  return hasOwnBody(id, locale) || (locale === "zh-hans" && hasOwnBody(id, "en"));
}

/**
 * One v5.2 page body, from typed content (R9, docs/v52/R9-MIGRATION.md). The wrapper elements and class
 * names are the ones the catalog HTML was rendered in, so the v5.2 styles apply unchanged.
 */
export function V52PageBody({ id, locale }: { id: string; locale: Locale }) {
  // A zh-Hans page without its own override renders the English content in zh-Hans (its links, such as
  // the booking form, stay in /zh-hans), as the catalog did: v52Doc("zh-hans", id) fell back to English.
  if (locale === "zh-hans" && !hasOwnBody(id, locale)) return <V52Body id={id} content="en" locale={locale} />;
  return <V52Body id={id} content={locale} locale={locale} />;
}

function hasOwnBody(id: string, locale: Locale) {
  return Boolean(serviceDetail(id, locale) ?? caseDetail(id, locale) ?? v52PageTree(id, locale));
}

/** The /products hub: each card for a product with a walkthrough shows a small preview of it. */
const productPreviews = (locale: Locale) => Object.fromEntries(DEMO_PRODUCTS.map((slug) => [`product-preview-${slug}`, <ProductPreview key={slug} id={slug} locale={locale} />]));

function V52Body({ id, content: from, locale }: { id: string; content: Locale; locale: Locale }) {
  const service = serviceDetail(id, from);
  if (service) return <div><ServiceDetail content={service} locale={locale} /></div>;
  const caseStudy = caseDetail(id, from);
  if (caseStudy) return <div><CaseDetail content={caseStudy} locale={locale} /></div>;
  const product = productDetail(id, from);
  if (product) return <div className="v52-product"><ProductDetail slug={id.slice("products/".length)} content={product} locale={locale} /></div>;
  const home = homeDetail(id, from);
  if (home) return <div className={styles.screen}><ContentTree content={home} locale={locale} slots={{ proof: <ProofSection locale={locale} /> }} /></div>;
  const form = formPageDetail(id, from);
  if (form) return <div><ContentTree content={form} locale={locale} slots={{ "scan-form": <ScanLeadForm locale={locale} />, "booking-form": <BookingForm locale={locale} /> }} /></div>;
  const tree = solutionDetail(id, from) ?? legalDetail(id, from) ?? hubDetail(id, from);
  if (tree) return <div className={id === "products" ? "v52-products" : undefined}><ContentTree content={tree} locale={locale} slots={{ ...photoSlots(locale, id), ...(id === "products" ? productPreviews(locale) : {}) }} /></div>;
  throw new Error(`V52PageBody: no typed content for "${id}" (${locale})`);
}
