import type { Locale } from "@/lib/i18n";
import type { CaseBlock, CaseCta, CaseDetailContent } from "@/lib/v52/pages/cases";

/**
 * A v5.2 case detail page as a component (R9). It renders the same document the catalog's locked HTML
 * did (same elements and class names, so the existing v5.2 styles apply), from typed content. Two layouts:
 * "source" (en, zh-Hant) and "tess" (the zh-Hans overrides). Booking CTAs go to the on-site form (audit
 * fix 2) directly.
 */
export function CaseDetail({ content, locale }: { content: CaseDetailContent; locale: Locale }) {
  const href = (cta: CaseCta) => (cta.book ? `/${locale}/contact#book` : cta.href);
  if (content.layout === "tess") {
    return (
      <div className="tess-body">
        <section className="sec">
          <div className="container">
            <div className="sec-head">
              <h1 className="scan-h1">{content.title}</h1>
            </div>
          </div>
        </section>
        {content.sections.map((section, i) => (
          <section className="sec" key={i}>
            <div className="container">
              <div className="sec-head">
                <h2>{section.heading}</h2>
              </div>
              {section.paragraphs.map((text, j) => (
                <p key={j}>{text}</p>
              ))}
            </div>
          </section>
        ))}
        <section className="final">
          <div className="container">
            <a className="btn btn-primary btn-lg" href={href(content.cta)}>
              {content.cta.label}
            </a>
          </div>
        </section>
      </div>
    );
  }
  return (
    <section className="sec">
      <div className="container" data-source={content.source}>
        <div className="sec-head">
          <h1 className="scan-h1">{content.title}</h1>
        </div>
        <div className="source-copy">
          <p className="note">{content.note}</p>
          {content.sections.map((section, i) => (
            <section className="prod-sec" key={i}>
              <h2>{section.heading}</h2>
              {section.blocks.map((block, j) => (
                <Block key={j} block={block} />
              ))}
            </section>
          ))}
          <div className="ctas">
            <a className="btn btn-primary" href={href(content.cta)}>
              {content.cta.label}
            </a>
          </div>
          {content.ctaNote !== undefined && <p className="note">{content.ctaNote}</p>}
          <p>
            <a className="link-arrow" href={content.back.href}>
              {content.back.label}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

function Block({ block }: { block: CaseBlock }) {
  if (block.type === "ul") {
    return (
      <ul className="bul">
        {block.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <p>
      {block.lead !== undefined && <em>{block.lead}</em>}
      {block.text}
    </p>
  );
}
