/**
 * Page-level structured data for v5.2 catalog pages (audit fix 7).
 *
 * - Service for product, service and transformation pages. FIMMICK publishes no prices, so there
 *   is no Offer; the provider is the site-wide Organization node.
 * - FAQPage only from questions and answers visible on the page (<details class="faq-item">), so
 *   the markup never says more than the page does.
 */
import type { Locale } from "@/lib/i18n";
import { localeMeta } from "@/lib/i18n";
import { localeUrl, organizationId } from "@/lib/seo";
import { canonicalOrigin } from "@/lib/env";

const decode = (text: string) =>
  text
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
const plain = (html: string) => decode(html.replace(/<span class="tbc"[^>]*>[\s\S]*?<\/span>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** Visible FAQ items: the summary is the question, the rest of the details element the answer. */
export function faqItems(html: string): { question: string; answer: string }[] {
  const items: { question: string; answer: string }[] = [];
  for (const match of html.matchAll(/<details class="faq-item"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)) {
    const question = plain(match[1]);
    const answer = plain(match[2]);
    if (question && answer) items.push({ question, answer });
  }
  return items;
}

export function faqJsonLd(locale: Locale, path: string, html: string) {
  return faqJsonLdFromItems(locale, path, faqItems(html));
}

/** FAQPage from items a migrated page holds as data (R9), rather than parsed from its HTML. */
export function faqJsonLdFromItems(locale: Locale, path: string, items: { question: string; answer: string }[]) {
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${localeUrl(locale, path)}#faq`,
    inLanguage: localeMeta[locale].htmlLang,
    mainEntity: items.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
  };
}

/** Catalog ids that describe something FIMMICK provides. */
export function isServicePage(id: string) {
  return /^(products|services|solutions)\/[^/]+$/.test(id) || id === "ai-transformation" || id === "scan";
}

const SERVICE_TYPE: Record<string, string> = {
  products: "AI product",
  services: "Specialist service",
  solutions: "Solution",
  "ai-transformation": "AI transformation advisory",
  scan: "AI search readiness scan",
};

export function serviceJsonLd(locale: Locale, id: string, path: string, title: string, description: string) {
  if (!isServicePage(id)) return null;
  const name = title.replace(/\s*[|｜—–-]\s*FIMMICK\s*$/, "").split(/\s+—\s+|——/)[0].trim();
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${localeUrl(locale, path)}#service`,
    name,
    description,
    url: localeUrl(locale, path),
    serviceType: SERVICE_TYPE[id.split("/")[0]] ?? SERVICE_TYPE[id],
    provider: { "@id": organizationId },
    areaServed: [
      { "@type": "Place", name: "Hong Kong" },
      { "@type": "Place", name: "Asia" },
    ],
    availableLanguage: ["en", "zh-Hant", "zh-Hans"],
    inLanguage: localeMeta[locale].htmlLang,
    ...(id === "scan" ? { isAccessibleForFree: true } : {}),
  };
}

/** Product pages also name the official product as software. No price and no rating. */
export function softwareApplicationJsonLd(locale: Locale, id: string, path: string, title: string, description: string) {
  if (!/^products\/[^/]+$/.test(id)) return null;
  const name = title.replace(/\s*[|｜—–-]\s*FIMMICK\s*$/, "").split(/\s+—\s+|——/)[0].trim();
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${localeUrl(locale, path)}#software`,
    name,
    description,
    applicationCategory: "BusinessApplication",
    brand: { "@type": "Brand", name: "FIMMICK" },
    url: localeUrl(locale, path),
    provider: { "@id": organizationId },
    inLanguage: localeMeta[locale].htmlLang,
  };
}

/** Hub pages that list a section's pages. */
const HUBS = new Set(["products", "services", "solutions", "cases"]);
/** Pages described by a Service node, the home page (FAQPage), About (company pages) and the legal pages carry no page node here. */
const PAGE_NODE_SKIP = new Set(["home", "about", "privacy", "terms", "cookies", "data-deletion"]);

const pageName = (title: string) =>
  title
    .replace(/\s*[|｜—–-]\s*FIMMICK\s*$/, "")
    .replace(/\s*[|｜]\s*(Case|案例)\s*$/, "")
    .split(/\s+—\s+|——/)[0]
    .trim();

/**
 * The page itself, for catalog pages that are not a Service: ContactPage for contact, CollectionPage
 * with an ItemList of its pages for a hub, WebPage otherwise (cases, partners, seminars). Name and
 * description are the page's published title and meta description; a hub lists only pages the
 * catalog publishes, under their own titles.
 */
export function webPageJsonLd(locale: Locale, id: string, path: string, title: string, description: string, children: { name: string; path: string }[] = []) {
  if (isServicePage(id) || PAGE_NODE_SKIP.has(id)) return null;
  const url = localeUrl(locale, path);
  const hub = HUBS.has(id);
  return {
    "@context": "https://schema.org",
    "@type": id === "contact" ? "ContactPage" : hub ? "CollectionPage" : "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: pageName(title),
    description,
    inLanguage: localeMeta[locale].htmlLang,
    isPartOf: { "@id": `${canonicalOrigin}/#website` },
    publisher: { "@id": organizationId },
    ...(id === "contact" ? { about: { "@id": organizationId } } : {}),
    ...(hub && children.length
      ? { mainEntity: { "@type": "ItemList", itemListElement: children.map((child, index) => ({ "@type": "ListItem", position: index + 1, name: pageName(child.name), url: localeUrl(locale, child.path) })) } }
      : {}),
  };
}
