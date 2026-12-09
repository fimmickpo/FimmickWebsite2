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
import { ServiceLanding } from "@/components/v52/pages/ServiceLanding";
import { SolutionLanding } from "@/components/v52/pages/SolutionLanding";
import { CaseDetail } from "@/components/v52/pages/CaseDetail";
import { ProductDetail } from "@/components/v52/pages/ProductDetail";
import { THUMB_PRODUCTS, ProductThumb } from "@/components/v52/demos/ProductDemo";
import { photoSlots } from "@/components/v52/media/SlotPhoto";
import { ProofSection } from "@/components/v52/proof/ProofSection";
import { ScreenFeature } from "@/components/v52/screens/ScreenFeature";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { linkCaseCards, tagCaseCards } from "@/lib/v52/pages/cases-hub";
import { ScanLeadForm } from "@/components/v52/forms/ScanLeadForm";
import { BookingForm } from "@/components/v52/forms/BookingForm";
import { SectionIndex } from "@/components/v52/pages/SectionIndex";
import { SECTION_INDEX_PAGES, SECTION_INDEX_SLOT, withSectionIndex } from "@/lib/v52/pages/section-index";
import { solutionRelated } from "@/lib/v52/related-links";
import { RelatedLinks } from "@/components/v52/pages/RelatedLinks";
import type { TreeNode as Node } from "@/lib/v52/pages/tree";
import { HOME_JOB_LOOPS, homeSolutionScreens, homeSolutionSlugs, withHomeVisuals, withSolutionVisuals } from "@/lib/v52/visual-layer";
import { PRODUCT_LOOPS } from "@/content/product-loops";
import type { ProductVideoKey } from "@/content/product-videos";
import { CATALOG_LOOP_SIZES, ProductLoop } from "@/components/v52/media/ProductLoop";
import { LoopPlayer } from "@/components/v52/media/LoopPlayer";

/** Every product with a loop; withHomeVisuals adds a `catalog-loop-<key>` slot only for catalogue cards among them. */
const LOOP_KEYS = Object.keys(PRODUCT_LOOPS) as ProductVideoKey[];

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

/** The /products hub: cards for products with captured screens show the first one as a thumbnail. */
const productPreviews = () => Object.fromEntries(THUMB_PRODUCTS.map((slug) => [`product-preview-${slug}`, <ProductThumb key={slug} id={slug} />]));

function V52Body({ id, content: from, locale }: { id: string; content: Locale; locale: Locale }) {
  const service = serviceDetail(id, from);
  // A service page with its own copy uses the industry-page layout; the zh-Hans English fallback stays verbatim.
  if (service && from === locale) return <ServiceLanding id={id} content={service} locale={locale} />;
  if (service) return <div><ServiceDetail id={id} content={service} locale={locale} /></div>;
  const caseStudy = caseDetail(id, from);
  if (caseStudy) return <div><CaseDetail content={caseStudy} locale={locale} slug={id.slice("cases/".length)} /></div>;
  const product = productDetail(id, from);
  if (product) return <div className="v52-product"><ProductDetail slug={id.slice("products/".length)} content={product} locale={locale} /></div>;
  const home = homeDetail(id, from);
  if (home) {
    // The visual layer (lib/v52/visual-layer.ts): a loop per job and per catalogue card that has one,
    // diagrams and reveals. No loop takes priority: the hero poster is the LCP. LoopPlayer scans the
    // loops once at mount, so it lives in the page body, not in a layout that outlives a navigation.
    const loops = {
      ...Object.fromEntries(HOME_JOB_LOOPS.map((key, i) => [`job-visual-${i + 1}`, <ProductLoop key={key} id={key} locale={locale} />])),
      ...Object.fromEntries(LOOP_KEYS.map((key) => [`catalog-loop-${key}`, <ProductLoop key={key} id={key} locale={locale} sizes={CATALOG_LOOP_SIZES} />])),
    };
    // Each solution card shows the first screen of the first product its own solution page lists that no
    // earlier card already pictures (homeSolutionScreens): lazy, never the LCP.
    const solutionScreens = homeSolutionScreens(homeSolutionSlugs(home), locale);
    const screens = Object.fromEntries([...solutionScreens].map(([slug, screen]) => [`solution-screen-${slug}`, <ScreenFeature key={slug} screen={screen} locale={locale} className="vl-feature--card" />]));
    return (
      <div className={styles.screen}>
        <ContentTree content={withHomeVisuals(home, new Set(solutionScreens.keys()))} locale={locale} slots={{ proof: <ProofSection locale={locale} />, ...loops, ...screens }} />
        <LoopPlayer />
      </div>
    );
  }
  const form = formPageDetail(id, from);
  if (form) return <div><ContentTree content={form} locale={locale} slots={{ "scan-form": <ScanLeadForm locale={locale} />, "booking-form": <BookingForm locale={locale} /> }} /></div>;
  const legal = legalDetail(id, from);
  if (legal && SECTION_INDEX_PAGES.has(id)) {
    const { tree: indexed, entries } = withSectionIndex(legal);
    return <div><ContentTree content={indexed} locale={locale} slots={{ [SECTION_INDEX_SLOT]: <SectionIndex entries={entries} locale={locale} /> }} /></div>;
  }
  const solution = solutionDetail(id, from);
  // A solution page with its own copy uses the industry-page layout (components/v52/pages/SolutionLanding.tsx).
  if (solution && from === locale) return <SolutionLanding id={id} tree={solution} locale={locale} />;
  if (solution) {
    // Before the closing call to action: the products the site already connects to this solution
    // (lib/v52/related-links.ts). The typed content is unchanged; the visual layer adds its classes only
    // (withSolutionVisuals: the process diagram and the section reveals, no screens).
    const related = solutionRelated(id.slice("solutions/".length), locale);
    const visual = withSolutionVisuals(solution);
    const final = visual.findIndex((node) => typeof node === "object" && "el" in node && node.el === "section" && (node as { cls?: string }).cls === "final");
    const at = final < 0 ? visual.length : final;
    const withRelated: Node[] = related.length ? [...visual.slice(0, at), { slot: "solution-related" }, ...visual.slice(at)] : visual;
    const relatedSection = (
      <section className="sec solution-related">
        <div className="container">
          <RelatedLinks groups={related} heading={{ en: "Related", zh: "相關內容" }} locale={locale} />
        </div>
      </section>
    );
    return <div><ContentTree content={withRelated} locale={locale} slots={{ ...photoSlots(locale, id), "solution-related": relatedSection }} /></div>;
  }
  const hub = legal ?? hubDetail(id, from);
  // The case cards link to their case pages (lib/v52/pages/cases-hub.ts); the copy is unchanged.
  const tree = hub && id === "cases" ? tagCaseCards(linkCaseCards(hub, locale)) : hub;
  if (tree) return <div className={id === "products" ? "v52-products" : id === "solutions" ? "v52-solutions" : undefined}><ContentTree content={tree} locale={locale} slots={{ ...photoSlots(locale, id), ...(id === "products" ? productPreviews() : {}) }} /></div>;
  throw new Error(`V52PageBody: no typed content for "${id}" (${locale})`);
}
