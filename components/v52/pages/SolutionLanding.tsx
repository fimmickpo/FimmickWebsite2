import Link from "next/link";
import { href, t, zh, type Locale } from "@/lib/i18n";
import { isFaq, isSlot, type TreeNode } from "@/lib/v52/pages/tree";
import { solutionRelated } from "@/lib/v52/related-links";
import { v52MetaDoc } from "@/lib/v52/catalog";
import { solutions } from "@/content/solutions";
import { ui } from "@/content/ui";
import { PageHero, SectionHead, LinkButton } from "@/components/ui";
import { IndustryCards, RelatedSection, ServiceCards } from "@/components/blocks";
import { ScreenFeature } from "@/components/v52/screens/ScreenFeature";
import { solutionScreen } from "@/lib/v52/visual-layer";

/**
 * A solution page in the industry-page layout: hero with the situation's infographic, the pains beside how
 * we help, the official products for the work, the FAQ, related services and industries, then the closing
 * call to action with the email link.
 *
 * Every visible sentence is the approved solution copy (content/v52/pages/solutions.json); the product cards
 * use each product page's own name and published description; services and industries are the relations the
 * site already keeps (content/solutions.ts). A copy line that carries a code path (`/products/...`) is a
 * writer's note, not reader copy, and is never published.
 *
 * The visual layer (lib/v52/visual-layer.ts): the steps are a numbered diagram, every section after the hero
 * but the closing call to action rises in, and a product card whose product has an approved screen shows that
 * screen, its own and no other one (solutionScreen of the card's own href). No related case is invented.
 */
export function SolutionLanding({ id, tree, locale }: { id: string; tree: TreeNode[]; locale: Locale }) {
  const slug = id.replace(/^solutions\//, "");
  const tr = (en: string, zhText: string) => (locale === "en" ? en : zh(zhText, locale));
  const parsed = parseSolution(tree);
  const record = solutions.find((s) => s.id === slug);
  const products = (solutionRelated(slug, locale).find((g) => g.key === "products")?.links ?? []).map((link) => ({
    ...link,
    description: v52MetaDoc(locale, link.href.slice(1)).description,
    screen: solutionScreen([link.href]),
  }));
  const processLines = parsed.process.filter((line) => !isWriterNote(line));
  const productsTitle = processLines.length === 1 ? processLines[0] : PRODUCTS_BELOW[locale];
  const steps = processLines.length > 1 ? processLines : [];

  return (
    <>
      <PageHero
        locale={locale}
        crumbs={[{ label: tr("Solutions", "方案"), path: "/solutions" }, { label: parsed.name }]}
        eyebrow={`${tr("Solution", "方案")} · ${parsed.name}`}
        title={parsed.headline}
        lead={parsed.intro}
        actions={<LinkButton to={href(locale, BOOKING)} variant="accent">{parsed.cta.label}</LinkButton>}
        aside={parsed.image ? (
          // The infographic is decorative (the copy says everything it shows), as on the previous layout.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="solution-landing-art" src={parsed.image.src} width={parsed.image.width} height={parsed.image.height} alt="" aria-hidden="true" />
        ) : undefined}
      />

      <section className="section vl-reveal">
        <div className="container">
          <div className="io-grid solution-landing-why">
            {parsed.pains ? (
              <div className="io-card">
                <h2 className="solution-landing-h">{parsed.pains.heading}</h2>
                <ul className="dot-list">{parsed.pains.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            ) : null}
            {parsed.help ? (
              <div className="io-card io-card--out">
                <h2 className="solution-landing-h">{parsed.help.heading}</h2>
                {parsed.help.paragraphs.map((p) => <p key={p}>{p}</p>)}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {products.length ? (
        <section className="section section--surface vl-reveal">
          <div className="container">
            <SectionHead eyebrow={parsed.processHeading} title={productsTitle} />
            {steps.length ? (
              <ol className="journey solution-landing-steps vl-diagram">
                {steps.map((step) => <li key={step}><p>{step}</p></li>)}
              </ol>
            ) : null}
            <div className="related-grid">
              {products.map((p) => (
                // The product name is the link, stretched over the card (.card--stretch in visual-layer.css), so the
                // whole card is one tab stop and one target while the link's name is the product name alone:
                // the screen's alt and caption stay readable in the card but are not read as the link.
                <article key={p.href} className="card card--link card--stretch">
                  {p.screen ? <ScreenFeature screen={p.screen} locale={locale} className="vl-feature--card" /> : null}
                  <h3>
                    <Link className="card-stretch-link" href={href(locale, p.href)} prefetch={false}>{p.label}</Link>
                  </h3>
                  {p.description ? <p className="small muted">{p.description}</p> : null}
                  <span className="card-foot">
                    {t(ui.howItWorks, locale)} <span aria-hidden="true">→</span>
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {parsed.faq ? (
        <section className="section vl-reveal" id="faq">
          <div className="container service-landing-faq">
            <h2>{parsed.faq.heading}</h2>
            <div className="faq">
              {parsed.faq.items.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <div>
                    <p>{item.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {record?.services.length ? (
        <RelatedSection title={t(ui.relatedServices, locale)} tint reveal>
          <ServiceCards locale={locale} ids={record.services} />
        </RelatedSection>
      ) : null}
      {record?.industries.length ? (
        <RelatedSection title={t(ui.relatedIndustries, locale)} reveal>
          <IndustryCards locale={locale} ids={record.industries} />
        </RelatedSection>
      ) : null}

      <section className="section section--tight">
        <div className="container">
          <div className="cta-band">
            <div className="stack">
              <h2>{parsed.cta.heading}</h2>
              {parsed.cta.email ? (
                <p className="note">
                  <a href={`mailto:${parsed.cta.email}`}>{parsed.cta.email}</a>
                </p>
              ) : null}
            </div>
            <div className="btn-row">
              <LinkButton to={href(locale, BOOKING)} variant="accent">{parsed.cta.label}</LinkButton>
              <LinkButton to={href(locale, "/solutions")} variant="light">{tr("All solutions", "全部方案")}</LinkButton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

const BOOKING = "/contact#book";

/** The approved sentence the other solution pages use to introduce their product list. */
const PRODUCTS_BELOW: Record<Locale, string> = {
  en: "The official products below correspond to this work.",
  "zh-hant": "下列官方產品對應這項工作。",
  "zh-hans": "下列官方产品对应这项工作。",
};

/** A writer's note left in the copy: it names a code path such as `/products/ai-ops`. */
export const isWriterNote = (text: string) => /`[^`]*\/[^`]*`/.test(text);

type El = { el: string; cls?: string; attrs?: Record<string, string>; c?: TreeNode[]; href?: string };

const isEl = (node: TreeNode): node is TreeNode & El => typeof node === "object" && !isSlot(node) && !isFaq(node) && "el" in node;

const text = (node: TreeNode): string => (typeof node === "string" ? node : isEl(node) ? (node.c ?? []).map(text).join("") : "");

export type ParsedSolution = {
  name: string;
  headline: string;
  intro: string;
  image?: { src: string; width?: string; height?: string };
  pains?: { heading: string; items: string[] };
  help?: { heading: string; paragraphs: string[] };
  processHeading?: string;
  process: string[];
  faq?: { heading: string; items: { q: string; a: string }[] };
  cta: { heading: string; label: string; email?: string };
};

/**
 * Reads the solution tree (hero, then a run of h2 + content pairs in the order Pains, How we help, Process,
 * then Questions with its FAQ, then the closing section) into named parts.
 */
export function parseSolution(tree: TreeNode[]): ParsedSolution {
  const sections = tree.filter(isEl).filter((n) => n.el === "section");
  const inner = (section: El) => ((section.c ?? []).find(isEl)?.c ?? []).filter((n) => typeof n !== "string" || n.trim());
  const [hero, ...rest] = sections;
  const heroNodes = inner(hero).filter(isEl);
  const name = text(heroNodes.find((n) => n.el === "h1") ?? "");
  const headline = text(heroNodes.find((n) => n.el === "h2") ?? "") || name;
  const intro = heroNodes.filter((n) => n.el === "p").map(text).join(" ");
  const img = heroNodes.find((n) => n.el === "img");
  const out: ParsedSolution = {
    name,
    headline,
    intro,
    image: img?.attrs?.src ? { src: img.attrs.src, width: img.attrs.width, height: img.attrs.height } : undefined,
    process: [],
    cta: { heading: "", label: "" },
  };
  const run: { heading: string; body: TreeNode[] }[] = [];
  for (const section of rest) {
    if (section.cls === "final") {
      const nodes = inner(section).filter(isEl);
      out.cta.heading = text(nodes.find((n) => n.el === "p" && n.cls !== "note") ?? "");
      const button = nodes.flatMap((n) => (n.c ?? []).filter(isEl)).find((n) => n.el === "a" && (n.cls ?? "").includes("btn"));
      out.cta.label = text(button ?? "");
      const mail = nodes.find((n) => n.cls === "note")?.c?.filter(isEl).find((n) => (n.href ?? "").startsWith("mailto:"));
      out.cta.email = mail?.href?.slice("mailto:".length);
      continue;
    }
    for (const node of inner(section)) {
      if (isEl(node) && node.el === "h2") run.push({ heading: text(node), body: [] });
      else if (run.length) run[run.length - 1].body.push(node);
    }
  }
  const [pains, help, process, ...others] = run.filter((r) => !r.body.some(isFaq));
  const items = (body: TreeNode[]) => body.filter(isEl).flatMap((n) => (n.el === "ul" || n.el === "ol" ? (n.c ?? []).map(text) : []));
  const paragraphs = (body: TreeNode[]) => body.filter(isEl).filter((n) => n.el === "p").map(text);
  if (pains) out.pains = { heading: pains.heading, items: items(pains.body) };
  if (help) out.help = { heading: help.heading, paragraphs: paragraphs(help.body) };
  if (process) {
    out.processHeading = process.heading;
    out.process = [...items(process.body), ...paragraphs(process.body)];
  }
  if (others.length) throw new Error(`solution copy has an unplaced section: ${others.map((o) => o.heading).join(", ")}`);
  const faq = run.find((r) => r.body.some(isFaq));
  if (faq) out.faq = { heading: faq.heading, items: faq.body.filter(isFaq).flatMap((f) => f.faq) };
  return out;
}
