import type { Locale } from "@/lib/i18n";
import { scanFormCopy } from "@/lib/v52/scan-form";
import { qualificationFormCopy } from "@/lib/v52/qualification";
import { LeadFormMount } from "@/components/v52/LeadFormMount";

/**
 * The /scan call-request form (audit fix 1), posting to /api/scan. Its markup is the one the string
 * wiring produced before R9 (fingerprinted in tests/unit/r9-golden.test.ts), so ChromeBehavior's fetch
 * submit, the no-JavaScript 303 and the :target status messages work unchanged.
 */
export function ScanLeadForm({ locale }: { locale: Locale }) {
  const { labels: t, industry, source, sent, error, honeypot } = scanFormCopy(locale);
  const q = qualificationFormCopy(locale);
  return (
    <>
      <form className="wl-form" id="scan-lead" action="/api/scan" method="post" data-lead-form="scan">
        <input type="hidden" name="locale" value={locale} />
        <div className="field">
          <label htmlFor="scan-name">{t.name}</label>
          <input id="scan-name" name="name" autoComplete="name" maxLength={100} required />
        </div>
        <div className="field">
          <label htmlFor="scan-email">{t.email}</label>
          <input id="scan-email" name="email" type="email" autoComplete="email" maxLength={200} required />
        </div>
        <div className="field">
          <label htmlFor="scan-company">{t.company}</label>
          <input id="scan-company" name="company" autoComplete="organization" maxLength={150} required />
        </div>
        <div className="field">
          <label htmlFor="scan-form-url">{t.url}</label>
          <input id="scan-form-url" name="website" type="url" autoComplete="url" inputMode="url" maxLength={300} placeholder="https://" required />
        </div>
        <div className="field">
          <label htmlFor="scan-industry">{t.industry}</label>
          <select id="scan-industry" name="industry" required>
            <Options list={industry} />
          </select>
        </div>
        <div className="field">
          <label htmlFor="scan-source">{t.source}</label>
          <select id="scan-source" name="source" required>
            <Options list={source} />
          </select>
        </div>
        <div className="field">
          <label htmlFor="scan-company-size">{q.companySize}</label>
          <select id="scan-company-size" name="company_size">
            <Options list={q.companySizes} />
          </select>
        </div>
        <div className="field">
          <label htmlFor="scan-timeline">{q.timeline}</label>
          <select id="scan-timeline" name="timeline">
            <Options list={q.timelines} />
          </select>
        </div>
        <div className="field">
          <label className="chk">
            <input type="checkbox" name="referred" /> {t.referred}
          </label>
        </div>
        <div className="field">
          <label htmlFor="scan-phone">{t.phone}</label>
          <input id="scan-phone" name="phone" type="tel" autoComplete="tel" maxLength={30} />
        </div>
        <div className="field lead-hp" aria-hidden="true">
          <label htmlFor="scan-hp">{honeypot}</label>
          <input id="scan-hp" name="company_website" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="consents">
          <label className="chk">
            <input type="checkbox" name="consent_contact" required /> {t.consent}
          </label>
          <label className="chk">
            <input type="checkbox" name="consent_updates" /> {t.updates}
          </label>
        </div>
        <div className="form-foot">
          <button className="btn btn-primary" type="submit">
            {t.button}
          </button>
        </div>
      </form>
      <LeadFormMount formId="scan-lead" />
      <LeadStatus id="lead" sent={sent} error={error} locale={locale} />
    </>
  );
}

export function Options({ list }: { list: readonly (readonly [string, string])[] }) {
  return (
    <>
      <option value="">—</option>
      {list.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </>
  );
}

/** The two status messages after a lead form: #<id>-sent and #<id>-error (shown by :target or ChromeBehavior). */
export function LeadStatus({ id, sent, error, locale }: { id: string; sent: string; error: string; locale: Locale }) {
  return (
    <>
      <p className="lead-status" id={`${id}-sent`} role="status" tabIndex={-1}>
        {sent}
      </p>
      <p className="lead-status lead-status-error" id={`${id}-error`} role="alert" tabIndex={-1}>
        {error} <a href="mailto:business@fimmick.com">business@fimmick.com</a>
        {locale === "en" ? "." : "。"}
      </p>
    </>
  );
}
