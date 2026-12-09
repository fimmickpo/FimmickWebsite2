import Link from "@/components/AppLink";
import { href, t, zh, type Locale } from "@/lib/i18n";
import { casePolicy, patterns } from "@/content/credential";
import { CoSection, NumberedCards } from "./Company";

/**
 * Sections added under the cases hub: anonymous industry patterns and the rules we follow
 * when we write about work. No client is named and no figure is given.
 */
export function CasesPolicy({ locale }: { locale: Locale }) {
  return (
    <>
      <CoSection id="patterns" eyebrow={locale === "en" ? "Patterns" : zh("行業模式", locale)} title={t(patterns.title, locale)} lead={t(patterns.lead, locale)} tone="surface">
        <ul className="co-patterns">
          {patterns.items.map((item) => (
            <li key={item.title.en} className="co-pattern">
              <p className="co-pattern__where">{t(item.where, locale)}</p>
              <h3 className="co-pattern__title">{t(item.title, locale)}</h3>
              {item.note ? <p className="co-pattern__note">{t(item.note, locale)}</p> : null}
            </li>
          ))}
        </ul>
        <div className="co-deep">
          {patterns.deep.map((item) => (
            <article key={item.title.en} className="co-deep__item">
              <h3 className="co-deep__title">{t(item.title, locale)}</h3>
              <p>{t(item.lead, locale)}</p>
              <ol className="co-deep__steps">
                {item.steps.map((step) => (
                  <li key={step.label.en}>
                    <b>{t(step.label, locale)}</b>
                    {t(step.body, locale)}
                  </li>
                ))}
              </ol>
              {item.products.map((product) => (
                <p key={product.slug} className="co-deep__product">
                  <Link href={href(locale, `/products/${product.slug}`)} lang="en">
                    {product.name}
                  </Link>{" "}
                  — {t(product.body, locale)}
                </p>
              ))}
              <p className="co-deep__limit">{t(item.limit, locale)}</p>
            </article>
          ))}
        </div>
      </CoSection>

      <CoSection id="case-policy" eyebrow={locale === "en" ? "Case policy" : zh("案例原則", locale)} title={t(casePolicy.title, locale)} lead={t(casePolicy.lead, locale)} tone="dark">
        <NumberedCards cols={4} items={casePolicy.principles.map((p) => ({ title: t(p.title, locale), body: t(p.body, locale) }))} />
        <h3 className="co-subtitle co-subtitle--spaced">{t(casePolicy.stagesTitle, locale)}</h3>
        <p>{t(casePolicy.stagesLead, locale)}</p>
        <ol className="co-stages">
          {casePolicy.stages.map((stage) => (
            <li key={stage.label.en} className="co-stage">
              <p className="co-label">{t(stage.label, locale)}</p>
              <h4>{t(stage.title, locale)}</h4>
              <p>{t(stage.body, locale)}</p>
            </li>
          ))}
        </ol>
        <h3 className="co-subtitle co-subtitle--spaced">{t(casePolicy.nonClaimsTitle, locale)}</h3>
        <ul className="co-nonclaims">
          {casePolicy.nonClaims.map((line) => (
            <li key={line.en}>{t(line, locale)}</li>
          ))}
        </ul>
      </CoSection>
    </>
  );
}
