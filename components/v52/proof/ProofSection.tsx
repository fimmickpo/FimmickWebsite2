import type { Locale } from "@/lib/i18n";
import { toHans } from "@/lib/hans";
import { NEW_PROOF_COPY_FOR_APPROVAL as COPY, PROOF, hasProof, type Proof, type ProofText } from "@/content/proof";
import styles from "./ProofSection.module.css";

/**
 * Client proof (R4) from content/proof.ts: outcomes, testimonials, logos. Renders nothing while there is
 * no approved entry, so the page is unchanged until the team adds material.
 */
export function ProofSection({ locale, proof = PROOF }: { locale: Locale; proof?: Proof }) {
  if (!hasProof(proof)) return null;
  const t = (text: ProofText) => (locale === "en" ? text.en : locale === "zh-hans" ? toHans(text["zh-hant"]) : text["zh-hant"]);
  const z = (s: string) => (locale === "zh-hans" ? toHans(s) : s);
  return (
    <section className={`sec ${styles.proof}`} aria-labelledby="proof-title">
      <div className="container">
        <div className="sec-head">
          <span className="eyebrow">{t(COPY.eyebrow)}</span>
          <h2 id="proof-title">{t(COPY.title)}</h2>
        </div>
        {proof.outcomes.length ? (
          <>
            <ul className={styles.outcomes}>
              {proof.outcomes.map((o) => (
                <li key={o.figure + o.measured}>
                  <p className={styles.figure}>{o.figure}</p>
                  <p className={styles.label}>{t(o.label)}</p>
                  <p className={styles.context}>{o.named ? `${z(o.named)} · ` : ""}{t(o.context)}</p>
                  <p className={styles.meta}>
                    {t(COPY.measured)}: <time dateTime={o.measured}>{o.measured}</time> · {t(COPY.source)}: {t(o.source)}
                  </p>
                </li>
              ))}
            </ul>
            <p className={styles.note}>{t(COPY.outcomesNote)}</p>
          </>
        ) : null}
        {proof.testimonials.length ? (
          <div className={styles.quotes}>
            {proof.testimonials.map((q) => (
              <figure key={q.person} className={styles.quote}>
                <blockquote lang={locale === "en" ? "en" : undefined}>{t(q.quote)}</blockquote>
                <figcaption>
                  <b>{q.person}</b>, {t(q.role)}{q.company ? `, ${q.company}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
        {proof.logos.length ? (
          <ul className={styles.logos} aria-label={t(COPY.logosLabel)}>
            {proof.logos.map((l) => (
              // eslint-disable-next-line @next/next/no-img-element -- small static logos, sized, no optimiser needed
              <li key={l.name}><img src={l.src} alt={l.name} width={l.width} height={l.height} loading="lazy" decoding="async" /></li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
