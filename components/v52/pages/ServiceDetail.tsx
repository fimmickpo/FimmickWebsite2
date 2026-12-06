import type { Locale } from "@/lib/i18n";
import type { ServiceBlock, ServiceDetailContent } from "@/lib/v52/pages/services";
import { serviceRelated } from "@/lib/v52/related-links";
import { RelatedLinks } from "@/components/v52/pages/RelatedLinks";

/**
 * A v5.2 service detail page as a component (R9 pilot). It renders the same document the catalog's
 * locked HTML did (same elements and class names, so the existing v5.2 styles apply), from typed content
 * instead of an HTML string. The CTA goes to the booking form (audit fix 2) directly.
 *
 * Before the CTA, "Related" links the products, case studies and industries the relationship registry
 * connects to this service (lib/v52/related-links.ts). The typed content is unchanged.
 */
export function ServiceDetail({ id, content, locale }: { id?: string; content: ServiceDetailContent; locale: Locale }) {
  const related = id ? serviceRelated(id.replace(/^services\//, ""), locale) : [];
  return (
    <div className="detail-wrap">
      <p className="eyebrow" lang={content.eyebrowLang}>
        {content.eyebrow}
      </p>
      <article id="service-body">
        <p className="service-scope-note">{content.scopeNote}</p>
        <h1>{content.title}</h1>
        {content.intro.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
        {content.sections.map((section, i) => (
          <Section key={i} heading={section.heading} blocks={section.blocks} />
        ))}
        {/* Heading and links are direct children, like each section, so the article grid places them the same way. */}
        <RelatedLinks groups={related} heading={{ en: "Related", zh: "相關內容" }} locale={locale} />
        <div className="service-cta">
          <h2>{content.cta.heading}</h2>
          <p>{content.cta.body}</p>
          <a className="btn btn-primary" href={`/${locale}/contact#book`}>
            {content.cta.label}
          </a>
        </div>
      </article>
      <p>
        <a className="link-arrow" href={content.back.href}>
          {content.back.label}
        </a>
      </p>
    </div>
  );
}

function Section({ heading, blocks }: { heading: string; blocks: ServiceBlock[] }) {
  return (
    <>
      <h2>{heading}</h2>
      {blocks.map((block, i) =>
        block.type === "p" ? (
          <p key={i}>{block.text}</p>
        ) : (
          <ul key={i}>
            {block.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </>
  );
}
