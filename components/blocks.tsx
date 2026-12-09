import Link from "@/components/AppLink";
import type { ReactNode } from "react";
import { href, t, type L, type Locale, zh } from "@/lib/i18n";
import { paths } from "@/lib/routes";
import { ui } from "@/content/ui";
import { promotedProducts, productById, promotedProductIds } from "@/content/products";
import { services, serviceById } from "@/content/services";
import { industries, industryById } from "@/content/industries";
import { caseKindLabel } from "@/content/cases";
import { sampleHeatmap, heatmapColumns, workstreamById } from "@/content/transformation";
import { solutionById } from "@/content/solutions";
import { functionById, type FunctionId } from "@/content/functions";
import type { CaseStudy, IndustryId, ProductId, ServiceId, SolutionId } from "@/content/types";
import { CtaBand, LinkButton, TableWrap } from "./ui";
import { AccentText } from "./motion/Headline";
import { caseDetail } from "@/lib/v52/pages/cases";

export type EditorialRow = {
  id: string;
  href: string;
  /** Small label beside the index, e.g. the service name. */
  label?: string;
  /** The record’s headline (link text); `accent` is the phrase inside it set in the editorial face. */
  headline: string;
  accent?: string;
  /** One line: the deliverable or job. */
  line?: string;
  /** One supporting artefact on the right: deliverables, an output, a photo. Never a link. */
  aside?: ReactNode;
  /** What the link opens ("How it works"); the arrow alone when no specific label exists. */
  cue?: string;
};

/**
 * Hub list (award pass 2, 5.1): one row per record. The headline is the only link, stretched over
 * the row, so the row is one target and the link is named by its headline; the cue is decorative.
 */
export function EditorialList({ rows, start = 1 }: { rows: EditorialRow[]; start?: number }) {
  return (
    <ol className="editorial-list" start={start}>
      {rows.map((row, i) => (
        <li key={row.id} className="editorial-row">
          <div className="editorial-row__main">
            <p className="editorial-row__meta">
              <span className="editorial-row__index" aria-hidden="true">{String(start + i).padStart(2, "0")}</span>
              {row.label ? <span className="editorial-row__label">{row.label}</span> : null}
            </p>
            <h3 className="editorial-row__title">
              <Link href={row.href}>
                <AccentText text={row.headline} accent={row.accent} />
              </Link>
            </h3>
            {row.line ? <p className="editorial-row__line">{row.line}</p> : null}
          </div>
          {row.aside ? <div className="editorial-row__aside">{row.aside}</div> : null}
          {/* Last on phones (after the artefact); under the text on desktop (award.css). */}
          <span className="editorial-row__cue" aria-hidden="true">
            {row.cue ? `${row.cue} ` : null}
            <span className="arrow">→</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const tr = <T,>(value: L<T>, locale: Locale) => t(value, locale);

export function IndustryMatrix({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <TableWrap label={en ? "Which products each industry page applies" : zh("各行業應用的產品", locale)}>
      <table className="data matrix">
        <caption className="sr-only">{en ? "Which products each industry page applies" : zh("各行業應用的產品", locale)}</caption>
        <thead>
          <tr>
            <th scope="col">{en ? "Industry" : zh("行業", locale)}</th>
            {promotedProducts.map((p) => (
              <th scope="col" key={p.id}>
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {industries.map((i) => (
            <tr key={i.id}>
              <th scope="row">
                <Link href={href(locale, paths.industry(i.id))}>{tr(i.name, locale)}</Link>
              </th>
              {promotedProducts.map((p) =>
                i.products.includes(p.id) ? (
                  <td key={p.id} className="on">
                    <span aria-hidden="true" />
                    <span className="sr-only">{en ? "Applied" : zh("適用", locale)}</span>
                  </td>
                ) : (
                  <td key={p.id} className="off" aria-label={en ? "Not applied" : zh("不適用", locale)}>
                    –
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}

export function HeatmapTable({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <TableWrap label={en ? "Illustrative sample. Ratings: 1 = not ready, 2 = needs preparation, 3 = ready. Not a validated maturity score." : zh("示例。評級：1＝未準備好，2＝需要準備，3＝已準備好。並非經驗證的成熟度分數。", locale)}>
      <table className="data heatmap">
        <caption>{en ? "Illustrative sample. Ratings: 1 = not ready, 2 = needs preparation, 3 = ready. Not a validated maturity score." : zh("示例。評級：1＝未準備好，2＝需要準備，3＝已準備好。並非經驗證的成熟度分數。", locale)}</caption>
        <thead>
          <tr>
            <th scope="col">{en ? "Workflow" : zh("流程", locale)}</th>
            {heatmapColumns.map((c) => (
              <th scope="col" key={c.en}>
                {tr(c, locale)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sampleHeatmap.map((row) => (
            <tr key={row.area.en}>
              <th scope="row" style={{ background: "var(--card)", textTransform: "none", letterSpacing: 0, color: "var(--ink)", fontSize: "var(--fs-small)" }}>
                {tr(row.area, locale)}
              </th>
              {row.ratings.map((r, i) => (
                <td key={i} className={`r r${r}`}>
                  {r}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}

/* ------------------------------------------------------------ card groups */

export function ProductCards({ locale, ids }: { locale: Locale; ids: ProductId[] }) {
  const shown = promotedProductIds(ids);
  if (!shown.length) return null;
  return (
    <div className="related-grid">
      {shown.map((id) => {
        const p = productById(id);
        return (
          <Link key={id} className="card card--link" href={href(locale, paths.product(id))}>
            <span className="card-meta">{tr(solutionById(p.solution).short, locale)}</span>
            <h3>{p.name}</h3>
            <p className="small muted">{tr(p.descriptor, locale)}</p>
            <span className="card-foot">
              {tr(ui.howItWorks, locale)} <span aria-hidden="true">→</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function ServiceCards({ locale, ids }: { locale: Locale; ids: ServiceId[] }) {
  return (
    <div className="related-grid">
      {ids.map((id) => {
        const s = serviceById(id);
        return (
          <Link key={id} className="card card--link" href={href(locale, paths.service(id))}>
            <span className="card-meta">{tr(s.eyebrow, locale)}</span>
            <h3>{tr(s.name, locale)}</h3>
            <p className="small muted">{tr(s.summary, locale)}</p>
            <span className="card-foot">
              {tr(ui.seeDeliverables, locale)} <span aria-hidden="true">→</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function IndustryCards({ locale, ids }: { locale: Locale; ids: IndustryId[] }) {
  return (
    <div className="related-grid">
      {ids.map((id) => {
        const i = industryById(id);
        return (
          <Link key={id} className="card card--link" href={href(locale, paths.industry(id))}>
            <h3>{tr(i.name, locale)}</h3>
            <p className="small muted">{tr(i.output, locale)}</p>
            <span className="card-foot">
              {tr(ui.seeSector, locale)} <span aria-hidden="true">→</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function SolutionCards({ locale, ids }: { locale: Locale; ids: SolutionId[] }) {
  return (
    <div className="related-grid">
      {ids.map((id) => {
        const s = solutionById(id);
        return (
          <Link key={id} className="card card--link" href={href(locale, paths.solution(id))}>
            <span className="card-meta">{promotedProductIds(s.products).map((p) => productById(p).name).join(" · ")}</span>
            <h3>{tr(s.name, locale)}</h3>
            <p className="small muted">{tr(s.job, locale)}</p>
            <span className="card-foot">
              {tr(ui.howItWorks, locale)} <span aria-hidden="true">→</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function FunctionCards({ locale, ids }: { locale: Locale; ids: FunctionId[] }) {
  return (
    <div className="related-grid">
      {ids.map((id) => {
        const f = functionById(id);
        return (
          <Link key={id} className="card card--link" href={href(locale, paths.function(id))}>
            <span className="card-meta">{tr(f.owner, locale)}</span>
            <h3>{tr(f.name, locale)}</h3>
            <p className="small muted">{tr(f.summary, locale)}</p>
            <span className="card-foot">
              {tr(ui.seeWorkflows, locale)} <span aria-hidden="true">→</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/** Two-column sample record (label → value), marked as illustrative. */
export function SampleRecord({ locale, label, rows, id }: { locale: Locale; label: L; rows: L<[string, string][]>; id?: string }) {
  const en = locale === "en";
  return (
    <section className="section" id={id}>
      <div className="container split">
        <div className="stack">
          <p className="eyebrow">{en ? "Sample output" : zh("成果示例", locale)}</p>
          <h2>{tr(label, locale)}</h2>
          <p className="muted small">{en ? "Illustrative sample — not client data." : zh("示例——並非客戶資料。", locale)}</p>
        </div>
        <dl className="kv">
          {tr(rows, locale).map(([k, v]) => (
            <div key={k} style={{ display: "contents" }}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** `heading` is h2 where the cards sit directly under the page h1 (the case-studies hub). */
export function CaseCard({ locale, c, heading: Heading = "h3" }: { locale: Locale; c: CaseStudy; heading?: "h2" | "h3" }) {
  return (
    <Link className="card card--link" href={href(locale, paths.case(c.slug))}>
      <span className="card-meta">
        <span className={c.kind === "client-work" ? "chip chip--sky" : "chip chip--lime"}>{tr(caseKindLabel[c.kind], locale)}</span>
        {tr(c.sector, locale)} · {tr(c.market, locale)}
      </span>
      <Heading>{tr(c.title, locale)}</Heading>
      <p className="small muted">{tr(c.problem, locale)}</p>
      <span className="card-foot">
        {locale === "en" ? "Read the case" : zh("閱讀案例", locale)} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

/**
 * A card for one case page under /cases/{slug} (lib/v52/pages/cases-hub.ts): the page's own heading, and its
 * opening line naming the client, industry and market.
 */
export function CasePageCard({ locale, slug }: { locale: Locale; slug: string }) {
  const page = caseDetail(`cases/${slug}`, locale) ?? caseDetail(`cases/${slug}`, "en");
  if (!page) throw new Error(`CasePageCard: no case page "${slug}"`);
  const first = page.sections[0];
  const opening = (first && ("blocks" in first ? first.blocks.find((b) => b.type === "p")?.text : first.paragraphs[0]))?.trim();
  return (
    <Link className="card card--link" href={href(locale, `/cases/${slug}`)}>
      <span className="card-meta">
        <span className="chip chip--sky">{locale === "en" ? "Case" : zh("案例", locale)}</span>
      </span>
      <h3>{page.title}</h3>
      {opening ? <p className="small muted">{opening}</p> : null}
      <span className="card-foot">
        {locale === "en" ? "Read the case" : zh("閱讀案例", locale)} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

/** Case cards: the case pages first (`pages`, by slug), then the case-study records. */
export function CaseCards({ locale, items, heading = "h3", pages = [] }: { locale: Locale; items: CaseStudy[]; heading?: "h2" | "h3"; pages?: string[] }) {
  return (
    <div className="related-grid">
      {pages.map((slug) => (
        <CasePageCard key={`page-${slug}`} locale={locale} slug={slug} />
      ))}
      {items.map((c) => (
        <CaseCard key={c.slug} locale={locale} c={c} heading={heading} />
      ))}
    </div>
  );
}

export function RelatedSection({ title, children, tint, reveal }: { title: string; children: ReactNode; tint?: boolean; reveal?: boolean }) {
  // `reveal`: the visual layer's transform-only rise (app/styles/visual-layer.css).
  const cls = ["section section--tight", tint ? "section--surface" : "", reveal ? "vl-reveal" : ""].filter(Boolean).join(" ");
  return (
    <section className={cls}>
      <div className="container related-block">
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function EnquirySection({ locale, title, body, primary, secondary }: { locale: Locale; title: string; body?: string; primary: { label: string; to: string }; secondary?: { label: string; to: string } }) {
  return (
    <section className="section section--tight">
      <div className="container">
        <CtaBand
          title={title}
          body={body}
          actions={
            <>
              <LinkButton to={href(locale, primary.to)} variant="accent">
                {primary.label}
              </LinkButton>
              {secondary ? (
                <LinkButton to={href(locale, secondary.to)} variant="light">
                  {secondary.label}
                </LinkButton>
              ) : null}
            </>
          }
        />
      </div>
    </section>
  );
}

export function workstreamCardsData(locale: Locale) {
  return ["ai-readiness-maturity", "strategy-roadmap", "workflow-agent-design", "governance-adoption"].map((id) => workstreamById(id as never)).map((w) => ({ id: w.id, name: tr(w.name, locale), q: tr(w.leadershipQuestion, locale), artifact: tr(w.artifactLabel, locale), href: href(locale, paths.workstream(w.id)), code: w.code }));
}

export const allServices = services;

/** Four-step workflow strip using the flow-motif roles. The step marked `review` is where people decide. */
export function FlowStrip({ locale, steps, humanIndex = 2 }: { locale: Locale; steps: { title: L; copy: L }[]; humanIndex?: number }) {
  const en = locale === "en";
  const roleFor = (i: number) => (i === humanIndex ? "review" : i === 0 ? "source" : i === steps.length - 1 ? "result" : "work");
  const roleLabel: Record<string, string> = en
    ? { source: "Input", work: "AI prepares", review: "People decide", result: "Output" }
    : { source: zh("輸入", locale), work: zh("AI 準備", locale), review: zh("由人決定", locale), result: zh("輸出", locale) };
  return (
    <ol className="flow-strip">
      {steps.map((s, i) => (
        <li key={i} data-role={roleFor(i)}>
          <span className="role">
            {String(i + 1).padStart(2, "0")} · {roleLabel[roleFor(i)]}
          </span>
          <h3>{tr(s.title, locale)}</h3>
          <p>{tr(s.copy, locale)}</p>
        </li>
      ))}
    </ol>
  );
}

export function StatusPanel({ locale, availability, mode, extra }: { locale: Locale; availability: "available" | "configured" | "discuss"; mode: "illustrative-sample" | "recorded-demonstration" | "live-product"; extra?: { label: string; value: string }[] }) {
  const a = availability === "available" ? ui.availabilityAvailable : availability === "configured" ? ui.availabilityConfigured : ui.availabilityDiscuss;
  const m = mode === "illustrative-sample" ? ui.modeSample : mode === "recorded-demonstration" ? ui.modeRecorded : ui.modeLive;
  return (
    <dl className="status-panel">
      <div>
        <dt>{tr(ui.availability, locale)}</dt>
        <dd>{tr(a, locale)}</dd>
      </div>
      <div>
        <dt>{tr(ui.exampleMode, locale)}</dt>
        <dd>{tr(m, locale)}</dd>
      </div>
      {extra?.map((e) => (
        <div key={e.label}>
          <dt>{e.label}</dt>
          <dd>{e.value}</dd>
        </div>
      ))}
    </dl>
  );
}
