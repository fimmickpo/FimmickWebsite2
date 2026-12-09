import { toHans } from "@/lib/hans";
import type { Locale } from "@/lib/i18n";
import type { CaseSlug } from "@/content/case-photos";
import { CaseVisual } from "@/components/v52/media/CaseVisual";
import type { CaseBlock, CaseCta, CaseDetailContent } from "@/lib/v52/pages/cases";

/**
 * A v5.2 case detail page as a component (R9). It renders the same document the catalog's locked HTML
 * did (same elements and class names, so the existing v5.2 styles apply), from typed content. Two layouts:
 * "source" (en, zh-Hant) and "tess" (the zh-Hans overrides). Booking CTAs go to the on-site form (audit
 * fix 2) directly.
 */
/** The "Products / capabilities used" section's heading in each locale; the case visual closes that section. */
const PRODUCTS_HEADINGS = new Set(["Products / capabilities used", "所用產品及能力", toHans("所用產品及能力")]);
const isProductsSection = (heading: string) => PRODUCTS_HEADINGS.has(heading.trim());
/** The closing next-steps heading some zh-Hans cases print ("下一步"); the visual never goes under it. */
const NEXT_STEPS_HEADINGS = new Set(["下一步", toHans("下一步")]);
const isNextSteps = (heading: string) => NEXT_STEPS_HEADINGS.has(heading.trim());

export function CaseDetail({ content, locale, slug }: { content: CaseDetailContent; locale: Locale; slug: string }) {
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
        {/* A heading with nothing under it (zh-Hans "所用产品及能力", "预约 20 分钟咨询") is not printed. */}
        {tessShown(content.sections).map((section, i, shown) => (
          <section className="sec" key={i}>
            <div className="container">
              <div className="sec-head">
                <h2>{section.heading}</h2>
              </div>
              {section.paragraphs.map((text, j) => (
                <TessParagraph key={j} text={text} />
              ))}
              {i === visualIndex(shown) && <CaseVisual slug={slug as CaseSlug} locale={locale} />}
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
          {content.sections.map((section, i, all) => (
            <section className="prod-sec" key={i}>
              <h2>{section.heading}</h2>
              {section.blocks.map((block, j) => (
                <Block key={j} block={block} />
              ))}
              {i === visualIndex(all) && <CaseVisual slug={slug as CaseSlug} locale={locale} />}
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

/** Sections with something to print. */
function tessShown<T extends { paragraphs: string[] }>(sections: T[]): T[] {
  return sections.filter((section) => section.paragraphs.some((text) => text.trim()));
}

/**
 * The index of the products section among the printed sections. With none, the last section that is not the
 * next-steps one; the last section only when every section is a next-steps one.
 */
export function visualIndex(sections: Array<{ heading: string }>): number {
  const at = sections.findIndex((s) => isProductsSection(s.heading));
  if (at !== -1) return at;
  for (let i = sections.length - 1; i >= 0; i--) if (!isNextSteps(sections[i].heading)) return i;
  return sections.length - 1;
}

/**
 * The zh-Hans paragraphs carry their lead-in as Markdown emphasis ("*例子一：地产代理。* 前线代理…"), which
 * printed the asterisks. The lead-in is set as <em>, as the en / zh-Hant "lead" is.
 */
function TessParagraph({ text }: { text: string }) {
  const lead = /^(\s*)\*([^*]+)\*(.*)$/s.exec(text);
  if (!lead) return <p>{text}</p>;
  return (
    <p>
      {lead[1]}
      <em>{lead[2]}</em>
      {lead[3]}
    </p>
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
