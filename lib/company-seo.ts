import { localeMeta, type Locale } from "@/lib/i18n";
import { canonicalOrigin } from "@/lib/env";
import { localeUrl, organizationId } from "@/lib/seo";

/**
 * Structured data for the company pages. Every value is visible on the page it describes.
 * No founding date, headcount, ratings or prices.
 */
export function aboutPageJsonLd(locale: Locale, path: string, name: string, description: string) {
  const url = localeUrl(locale, path);
  return {
    "@context": "https://schema.org",
    "@type": path === "/about" ? "AboutPage" : "WebPage",
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: localeMeta[locale].htmlLang,
    isPartOf: { "@id": `${canonicalOrigin}/#website` },
    about: { "@id": organizationId },
    publisher: { "@id": organizationId },
  };
}

/** FAQPage from questions and answers shown on the page. */
export function visibleFaqJsonLd(locale: Locale, path: string, items: { question: string; answer: string }[]) {
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${localeUrl(locale, path)}#faq`,
    inLanguage: localeMeta[locale].htmlLang,
    mainEntity: items.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
  };
}

/** The leaders shown on Leadership: name, role, bio and LinkedIn, all as the page shows them. */
export function leadersJsonLd(locale: Locale, path: string, people: { name: string; jobTitle: string; description: string; linkedin?: string }[]) {
  const url = localeUrl(locale, path);
  return {
    "@context": "https://schema.org",
    "@graph": people.map((person) => ({
      "@type": "Person",
      "@id": `${url}#${person.name.toLowerCase().replace(/\s+/g, "-")}`,
      name: person.name,
      jobTitle: person.jobTitle,
      description: person.description,
      worksFor: { "@id": organizationId },
      ...(person.linkedin ? { sameAs: [person.linkedin] } : {}),
      mainEntityOfPage: { "@id": `${url}#webpage` },
    })),
  };
}
