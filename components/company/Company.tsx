import Link from "@/components/AppLink";
import type { ReactNode } from "react";
import { href, t, zh, type L, type Locale } from "@/lib/i18n";
import { Crumbs } from "@/components/ui";
import { BOOKING_LABEL } from "@/lib/v52/booking";
import { contactLine, coreLine, tagline } from "@/content/credential";
import { AccentText } from "@/components/motion/Headline";

/**
 * Company pages (About and its sub-pages, the case-use policy): one editorial system.
 * Server components only, no client script. Styles: app/styles/company.css (co- prefix).
 */

export const ABOUT_NAV: { path: string; label: L }[] = [
  { path: "/about", label: { en: "Overview", zh: "概覽" } },
  { path: "/about/how-we-work", label: { en: "How we work", zh: "工作方式" } },
  { path: "/about/why-fimmick", label: { en: "Why FIMMICK", zh: "為何是 FIMMICK" } },
  { path: "/about/our-story", label: { en: "Our story", zh: "我們的故事" } },
  { path: "/about/asia-delivery", label: { en: "Regional delivery", zh: "區域交付" } },
  { path: "/about/team", label: { en: "Leadership", zh: "領導團隊" } },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Section sub-navigation for the About family. */
export function AboutNav({ locale, current }: { locale: Locale; current: string }) {
  return (
    <nav className="co-subnav" aria-label={locale === "en" ? "About FIMMICK" : zh("關於 FIMMICK", locale)}>
      <ul>
        {ABOUT_NAV.map((item) => (
          <li key={item.path}>
            <Link href={href(locale, item.path)} aria-current={item.path === current ? "page" : undefined}>
              {t(item.label, locale)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Dark editorial hero shared by the company pages. */
export function CompanyHero({
  locale,
  crumbs,
  eyebrow,
  title,
  accent,
  lead,
  current,
  children,
}: {
  locale: Locale;
  crumbs: { label: string; path?: string }[];
  eyebrow: string;
  title: string;
  /** The phrase inside the title set in the accent (colour in English, emphasis dots in Chinese). */
  accent: string;
  lead?: ReactNode;
  current?: string;
  children?: ReactNode;
}) {
  return (
    <section className="co-hero">
      <div className="container">
        <Crumbs locale={locale} items={crumbs} />
        <div className="co-hero__grid">
          <div className="co-hero__main">
            <p className="co-eyebrow">{eyebrow}</p>
            <h1 className="co-hero__title">
              <AccentText text={title} accent={accent} />
            </h1>
            {lead ? <p className="co-hero__lead">{lead}</p> : null}
          </div>
          {children ? <div className="co-hero__aside">{children}</div> : null}
        </div>
        {current ? <AboutNav locale={locale} current={current} /> : null}
      </div>
    </section>
  );
}

/** One section with an index, an eyebrow, a title and an optional lead. */
export function CoSection({
  id,
  index,
  eyebrow,
  title,
  lead,
  tone = "light",
  side = false,
  children,
}: {
  id?: string;
  index?: number;
  eyebrow?: string;
  title: string;
  lead?: string;
  tone?: "light" | "surface" | "dark";
  /** Set the heading beside its content from 1100px (single-sheet sections). */
  side?: boolean;
  children: ReactNode;
}) {
  const headingId = id ? `${id}-title` : undefined;
  const head = (
        <header className={side ? "co-head sec-head" : "co-head"}>
          {index != null || eyebrow ? (
            <p className="co-eyebrow">
              {index != null ? <span className="co-index">{pad(index)}</span> : null}
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className="co-title">
            {title}
          </h2>
          {lead ? <p className="co-lead">{lead}</p> : null}
        </header>
  );
  return (
    <section id={id} className={`co-section co-section--${tone}${side ? " prod-sec co-section--side" : ""}`} aria-labelledby={headingId}>
      <div className="container">
        {head}
        {side ? <div className="co-side__body">{children}</div> : children}
      </div>
    </section>
  );
}

/** Numbered cards in an even grid. */
export function NumberedCards({ items, cols = 3, as: Tag = "h3" }: { items: { title: string; sub?: string; body: string; foot?: ReactNode }[]; cols?: 2 | 3 | 4 | 5; as?: "h3" | "h4" }) {
  return (
    <ol className="co-cards" style={{ ["--co-cols" as string]: String(cols) }}>
      {items.map((item, i) => (
        <li key={item.title} className="co-card">
          <span className="co-card__num" aria-hidden="true">
            {pad(i + 1)}
          </span>
          <Tag className="co-card__title">{item.title}</Tag>
          {item.sub ? <p className="co-card__sub">{item.sub}</p> : null}
          <p className="co-card__body">{item.body}</p>
          {item.foot ? <div className="co-card__foot">{item.foot}</div> : null}
        </li>
      ))}
    </ol>
  );
}

/** A horizontal sequence of steps; with `gate`, a gate marker sits between steps. */
export function StepFlow({ items, gate }: { items: { title: string; body: string }[]; gate?: string }) {
  return (
    <ol className={gate ? "co-flow co-flow--gated" : "co-flow"}>
      {items.map((item, i) => (
        <li key={item.title} className="co-flow__step">
          <span className="co-flow__num" aria-hidden="true">
            {pad(i + 1)}
          </span>
          <h3 className="co-flow__title">{item.title}</h3>
          <p>{item.body}</p>
          {gate && i < items.length - 1 ? (
            <span className="co-flow__gate" aria-hidden="true">
              {gate}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** Core line, set as a statement. */
export function CoreLine({ locale, tone = "light" }: { locale: Locale; tone?: "light" | "dark" }) {
  return (
    <p className={`co-coreline co-coreline--${tone}`}>
      <span className="co-coreline__mark" aria-hidden="true" />
      {t(coreLine, locale)}
    </p>
  );
}

/** Closing band: tagline, core line, the exact contact line and the two next actions. */
export function CompanyCloser({ locale, title, body }: { locale: Locale; title?: string; body?: string }) {
  const en = locale === "en";
  return (
    <section className="final co-closer" aria-labelledby="co-closer-title">
      <div className="container co-closer__grid">
        <div>
          <p className="co-eyebrow">FIMMICK</p>
          <h2 id="co-closer-title" className="co-closer__title">
            {title ?? t(tagline, locale)}
          </h2>
          <p className="co-closer__body">{body ?? t(coreLine, locale)}</p>
        </div>
        <div className="co-closer__actions">
          <Link className="btn btn-primary btn-lg" href={`/${locale}/contact#book`}>
            {BOOKING_LABEL[locale]}
          </Link>
          <Link className="btn btn-secondary btn-ondark btn-lg" href={href(locale, "/scan")}>
            {en ? "Start a GEO readiness scan" : zh("開始 GEO 就緒度體檢", locale)}
          </Link>
          <p className="co-closer__contact">
            <a href="mailto:business@fimmick.com">business@fimmick.com</a>
            <span aria-hidden="true"> · </span>
            <span>www.fimmick.com</span>
            <span aria-hidden="true"> · </span>
            <a href="tel:+85236225388">+852 3622 5388</a>
          </p>
          <p className="sr-only">{contactLine}</p>
        </div>
      </div>
    </section>
  );
}

/** Cross-links to the other About pages, shown before the closer. */
export function AboutNext({ locale, current }: { locale: Locale; current: string }) {
  const items = ABOUT_NAV.filter((item) => item.path !== current);
  return (
    <nav className="co-next" aria-label={locale === "en" ? "More about FIMMICK" : zh("更多關於 FIMMICK", locale)}>
      <div className="container">
        <p className="co-eyebrow">{locale === "en" ? "More about FIMMICK" : zh("更多關於 FIMMICK", locale)}</p>
        <ul className="co-next__list">
          {items.map((item) => (
            <li key={item.path}>
              <Link href={href(locale, item.path)}>
                <span>{t(item.label, locale)}</span>
                <span aria-hidden="true" className="co-next__arrow">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
