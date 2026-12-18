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
import { photoSlots } from "@/components/v52/pages/SlotPhoto";
import { ContentTree } from "@/components/v52/pages/ContentTree";
import { linkCaseCards, tagCaseCards } from "@/lib/v52/pages/cases-hub";
import { ScanLeadForm } from "@/components/v52/forms/ScanLeadForm";
import { BookingForm } from "@/components/v52/forms/BookingForm";
import { SectionIndex } from "@/components/v52/pages/SectionIndex";
import { SECTION_INDEX_PAGES, SECTION_INDEX_SLOT, withSectionIndex } from "@/lib/v52/pages/section-index";
import { solutionRelated } from "@/lib/v52/related-links";
import { RelatedLinks } from "@/components/v52/pages/RelatedLinks";
import type { TreeNode as Node } from "@/lib/v52/pages/tree";
import { withSolutionVisuals } from "@/lib/v52/visual-layer";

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
  return <V52Body id={id} content={v52ContentLocale(id, locale)} locale={locale} />;
}

/**
 * The locale whose content a page renders: a zh-Hans page without its own override renders the English
 * content in zh-Hans (its links, such as the booking form, stay in /zh-hans), as the catalog did:
 * v52Doc("zh-hans", id) fell back to English.
 */
export function v52ContentLocale(id: string, locale: Locale): Locale {
  return locale === "zh-hans" && !hasOwnBody(id, locale) ? "en" : locale;
}

/**
 * The pages that play or show product media (players, loops, screens, thumbnails): the products, home and
 * the /products hub. Their bodies live in V52MediaBody or V52ProductBody, which their routes pass to V52Screen, so the media
 * code reaches only the routes that render it (a route's client code is collected from its imports).
 */
export function rendersV52Media(id: string, content: Locale): boolean {
  return Boolean(productDetail(id, content) ?? homeDetail(id, content)) || id === "products";
}

function hasOwnBody(id: string, locale: Locale) {
  return Boolean(serviceDetail(id, locale) ?? caseDetail(id, locale) ?? v52PageTree(id, locale));
}

function V52Body({ id, content: from, locale }: { id: string; content: Locale; locale: Locale }) {
  const service = serviceDetail(id, from);
  // A service page with its own copy uses the industry-page layout; the zh-Hans English fallback stays verbatim.
  if (service && from === locale) return <ServiceLanding id={id} content={service} locale={locale} />;
  if (service) return <div><ServiceDetail id={id} content={service} locale={locale} /></div>;
  const caseStudy = caseDetail(id, from);
  if (caseStudy) return <div><CaseDetail content={caseStudy} locale={locale} slug={id.slice("cases/".length)} /></div>;
  if (rendersV52Media(id, from)) throw new Error(`v5.2 page ${id} renders media: pass its media body from the route`);
  const form = formPageDetail(id, from);
  if (form) return <div><ContentTree content={form} locale={locale} slots={{ "scan-form": <ScanLeadForm locale={locale} />, "booking-form": <BookingForm locale={locale} />, "geo-scan": <div data-geo-scan-placeholder="true" /> }} /></div>;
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
  if (tree) return <div className={id === "solutions" ? "v52-solutions" : undefined}><ContentTree content={tree} locale={locale} slots={photoSlots(locale, id)} /></div>;
  throw new Error(`V52PageBody: no typed content for "${id}" (${locale})`);
}
