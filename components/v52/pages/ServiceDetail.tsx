import type { ReactNode } from "react";
import { zh, type Locale } from "@/lib/i18n";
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
 *
 * Each section heading carries an anchor, and "On this page" lists them (a sticky column beside the
 * article on wide screens; hidden below 1100 px, where the article already fills the width).
 */
export function ServiceDetail({ id, content, locale }: { id?: string; content: ServiceDetailContent; locale: Locale }) {
  const related = id ? serviceRelated(id.replace(/^services\//, ""), locale) : [];
  const anchors = sectionAnchors(content.sections.map((s) => s.heading));
  const relatedHeading = { en: "Related", zh: "相關內容" };
  const toc = content.sections.map((s, i) => ({ id: anchors[i], label: plain(s.heading) }));
  if (related.length) toc.push({ id: "related", label: locale === "en" ? relatedHeading.en : zh(relatedHeading.zh, locale) });
  return (
    <div className={toc.length >= 3 ? "detail-wrap has-toc" : "detail-wrap"}>
      <p className="eyebrow" lang={content.eyebrowLang}>
        {content.eyebrow}
      </p>
      <article id="service-body">
        <p className="service-scope-note">{content.scopeNote}</p>
        <h1>{content.title}</h1>
        {content.intro.map((text, i) => (
          <p key={i}>{inline(text)}</p>
        ))}
        {content.lead ? <Blocks blocks={content.lead} /> : null}
        {content.sections.map((section, i) => (
          <Section key={i} id={anchors[i]} heading={section.heading} blocks={section.blocks} />
        ))}
        {/* Heading and links are direct children, like each section, so the article grid places them the same way. */}
        <RelatedLinks groups={related} heading={relatedHeading} locale={locale} id="related" />
        <div className="service-cta">
          <h2>{content.cta.heading}</h2>
          <p>{content.cta.body}</p>
          <a className="btn btn-primary" href={`/${locale}/contact#book`}>
            {content.cta.label}
          </a>
        </div>
      </article>
      {toc.length >= 3 ? (
        <nav className="service-toc" aria-labelledby="service-toc-title">
          <div>
            <p id="service-toc-title">{locale === "en" ? "On this page" : zh("本頁內容", locale)}</p>
            <ol>
              {toc.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`}>{item.label}</a>
                </li>
              ))}
            </ol>
          </div>
        </nav>
      ) : null}
      <p className="detail-back">
        <a className="link-arrow" href={content.back.href}>
          {content.back.label}
        </a>
      </p>
    </div>
  );
}

/** Anchor ids for section headings: a Latin slug when the heading has one, else section-N; always unique. */
export function sectionAnchors(headings: string[]): string[] {
  const used = new Set<string>(["service-body", "related", "service-toc-title"]);
  return headings.map((heading, i) => {
    const slug = plain(heading)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48)
      .replace(/-+$/, "");
    const base = /[㐀-鿿]/.test(heading) || slug.length < 3 ? `section-${i + 1}` : slug;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  });
}

const plain = (text: string) => text.replace(/\*\*/g, "").replace(/\[(.+?)\]\([^)]*\)/g, "$1");

function Section({ id, heading, blocks }: { id: string; heading: string; blocks: ServiceBlock[] }) {
  return (
    <>
      <h2 id={id}>{heading}</h2>
      <Blocks blocks={blocks} />
    </>
  );
}

function Blocks({ blocks }: { blocks: ServiceBlock[] }) {
  return (
    <>
      {blocks.map((block, i) => {
        if (block.type === "p") return <p key={i}>{inline(block.text)}</p>;
        if (block.type === "faq") {
          return (
            <div className="service-faq" key={i}>
              {block.items.map((item, j) => (
                <div key={j}>
                  <h3>{inline(item.q)}</h3>
                  <p>{inline(item.a)}</p>
                </div>
              ))}
            </div>
          );
        }
        const List = block.type === "ol" ? "ol" : "ul";
        return (
          <List key={i}>
            {block.items.map((item, j) => (
              <li key={j}>{inline(item)}</li>
            ))}
          </List>
        );
      })}
    </>
  );
}

/** The two inline marks of the typed copy: **bold** and [label](/on-site/path). Plain text passes through. */
function inline(text: string): ReactNode {
  if (!text.includes("**") && !text.includes("](")) return text;
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[(.+?)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) parts.push(<strong key={m.index}>{inline(m[1])}</strong>);
    else parts.push(<a key={m.index} href={m[3]}>{inline(m[2])}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
