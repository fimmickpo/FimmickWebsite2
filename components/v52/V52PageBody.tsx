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
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { ScanLeadForm } from "@/components/v52/forms/ScanLeadForm";
import { BookingForm } from "@/components/v52/forms/BookingForm";

/** The content tree of a v5.2 page (null for the fixed-schema families: services and cases). */
export function v52PageTree(id: string, locale: Locale): TreeNode[] | null {
  return productDetail(id, locale) ?? solutionDetail(id, locale) ?? legalDetail(id, locale) ?? hubDetail(id, locale) ?? formPageDetail(id, locale) ?? homeDetail(id, locale);
}

/** Whether a v5.2 page has typed content in this locale (every catalog page does: tests/unit/r9-coverage.test.ts). */
export function hasV52PageBody(id: string, locale: Locale): boolean {
  return Boolean(serviceDetail(id, locale) ?? caseDetail(id, locale) ?? v52PageTree(id, locale));
}

/**
 * One v5.2 page body, from typed content (R9, docs/v52/R9-MIGRATION.md). The wrapper elements and class
 * names are the ones the catalog HTML was rendered in, so the v5.2 styles apply unchanged.
 */
export function V52PageBody({ id, locale }: { id: string; locale: Locale }) {
  const service = serviceDetail(id, locale);
  if (service) return <div><ServiceDetail content={service} locale={locale} /></div>;
  const caseStudy = caseDetail(id, locale);
  if (caseStudy) return <div><CaseDetail content={caseStudy} locale={locale} /></div>;
  const product = productDetail(id, locale);
  if (product) return <div className="v52-product"><ProductDetail content={product} locale={locale} /></div>;
  const home = homeDetail(id, locale);
  if (home) return <div className={styles.screen}><ContentTree content={home} locale={locale} /></div>;
  const form = formPageDetail(id, locale);
  if (form) return <div><ContentTree content={form} locale={locale} slots={{ "scan-form": <ScanLeadForm locale={locale} />, "booking-form": <BookingForm locale={locale} /> }} /></div>;
  const tree = solutionDetail(id, locale) ?? legalDetail(id, locale) ?? hubDetail(id, locale);
  if (tree) return <div className={id === "products" ? "v52-products" : undefined}><ContentTree content={tree} locale={locale} /></div>;
  throw new Error(`V52PageBody: no typed content for "${id}" (${locale})`);
}
