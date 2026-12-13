import Link from "@/components/AppLink";
import type { ReactNode } from "react";
import { href, t, type L, type Locale } from "@/lib/i18n";
import { ui } from "@/content/ui";
import type { PhotoId } from "@/content/photography";
import { Photo } from "@/components/media/Photo";
import { Headline } from "@/components/motion/Headline";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export function Crumbs({ locale, items }: { locale: Locale; items: { label: string; path?: string }[] }) {
  const all = [{ label: t(ui.home, locale), path: "/" }, ...items];
  // The BreadcrumbList comes from the crumbs themselves, so every page that shows them has one (8.1.3).
  return (
    <>
    <JsonLd data={breadcrumbJsonLd(locale, all.map((item, index) => ({ name: item.label, path: index < all.length - 1 ? item.path : undefined })))} />
    <nav className="breadcrumbs" aria-label={t(ui.breadcrumb, locale)}>
      <ol>
        {all.map((item, index) =>
          item.path && index < all.length - 1 ? (
            <li key={index}>
              <Link href={href(locale, item.path)}>{item.label}</Link>
            </li>
          ) : (
            <li key={index} aria-current="page">
              {item.label}
            </li>
          ),
        )}
      </ol>
    </nav>
    </>
  );
}

export function PageHero({
  locale,
  crumbs,
  eyebrow,
  title,
  accent,
  lead,
  actions,
  aside,
  notice,
  photo,
  singleColumn,
}: {
  locale: Locale;
  crumbs: { label: string; path?: string }[];
  eyebrow?: string;
  title: ReactNode;
  /** Phrase inside a string `title` set in the editorial accent (zh: emphasis marks), as on the homepage. */
  accent?: string;
  lead?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  notice?: string;
  /** Optional illustrative photograph shown as a wide cinematic band under the hero. */
  photo?: PhotoId;
  /** Use the full row when there is no aside, instead of leaving the second hero column empty. */
  singleColumn?: boolean;
}) {
  return (
    <section className={photo ? "page-hero page-hero--photo" : "page-hero"}>
      <div className="container">
        <Crumbs locale={locale} items={crumbs} />
        <div className={singleColumn ? "page-hero-grid page-hero-grid--single" : "page-hero-grid"}>
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            {typeof title === "string" ? <Headline as="h1" text={title} accent={accent} /> : <h1>{title}</h1>}
            {lead ? <p className="lead">{lead}</p> : null}
            {notice ? (
              <p className="notice" style={{ marginTop: 20 }}>
                {notice}
              </p>
            ) : null}
            {actions ? <div className="btn-row">{actions}</div> : null}
          </div>
          {aside ? <div>{aside}</div> : null}
        </div>
        {photo ? <Photo id={photo} locale={locale} crop="wide" priority sizes="(min-width: 1320px) 1240px, 100vw" className="page-hero__photo" /> : null}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, accent, lead, action, as = "h2" }: { eyebrow?: string; title: ReactNode; accent?: string; lead?: ReactNode; action?: ReactNode; as?: "h2" | "h3" }) {
  const Heading = as;
  return (
    <div className={action ? "section-head section-head--row reveal" : "section-head reveal"}>
      <div className="stack" style={{ ["--stack" as string]: "14px" }}>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        {typeof title === "string" && accent ? <Headline as={as} text={title} accent={accent} /> : <Heading>{title}</Heading>}
        {lead ? <p className="lead">{lead}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function LinkButton({ to, children, variant = "primary", small }: { to: string; children: ReactNode; variant?: "primary" | "accent" | "ghost" | "light"; small?: boolean }) {
  const cls = ["btn", variant === "primary" ? "" : `btn--${variant}`, small ? "btn--small" : ""].filter(Boolean).join(" ");
  return (
    <Link className={cls} href={to}>
      {children} <span className="arrow" aria-hidden="true">→</span>
    </Link>
  );
}

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="text-link" href={to}>
      {children} <span className="arrow" aria-hidden="true">→</span>
    </Link>
  );
}

export function Faq({ items, locale }: { items: { id?: string; q: L; a: L }[]; locale: Locale }) {
  return (
    <div className="faq">
      {items.map((item, index) => (
        <details key={item.id ?? index} id={item.id}>
          <summary>{t(item.q, locale)}</summary>
          <div>
            <p>{t(item.a, locale)}</p>
          </div>
        </details>
      ))}
    </div>
  );
}

export function CtaBand({ title, body, actions }: { title: ReactNode; body?: ReactNode; actions: ReactNode }) {
  return (
    <div className="cta-band">
      <div className="stack">
        <h2>{title}</h2>
        {body ? <p>{body}</p> : null}
      </div>
      <div className="btn-row">{actions}</div>
    </div>
  );
}

/**
 * A wide table's scroll box. On a phone the table scrolls sideways inside it, so it takes keyboard focus
 * (arrow keys scroll it) and is a named region, as WCAG 2.1.1 asks of a scrollable area (axe:
 * scrollable-region-focusable).
 */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}

export function Chips({ items, tone }: { items: { label: string; to?: string }[]; tone?: "magenta" | "lime" | "sky" | "amber" }) {
  const cls = tone ? `chip chip--${tone}` : "chip";
  return (
    <ul className="chips">
      {items.map((item) => (
        <li key={item.label}>
          {item.to ? (
            <Link className={cls} href={item.to}>
              {item.label}
            </Link>
          ) : (
            <span className={cls}>{item.label}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Render the small inline markup used by preserved legacy content:
 * **bold** and [label](href). Everything else is plain text.
 */
export function RichText({ text, resolveHref }: { text: string; resolveHref: (raw: string) => string }) {
  const parts: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[1]) parts.push(<strong key={key++}>{match[1]}</strong>);
    else {
      const target = resolveHref(match[3]);
      const external = /^https?:/i.test(target);
      parts.push(
        external ? (
          <a key={key++} href={target} rel="noopener noreferrer" target="_blank">
            {match[2]}
          </a>
        ) : (
          <Link key={key++} href={target}>
            {match[2]}
          </Link>
        ),
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
