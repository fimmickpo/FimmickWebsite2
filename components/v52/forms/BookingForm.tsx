import type { Locale } from "@/lib/i18n";
import { bookingFormCopy } from "@/lib/v52/booking";
import { qualificationFormCopy } from "@/lib/v52/qualification";
import { LeadStatus, Options } from "@/components/v52/forms/ScanLeadForm";
import { LeadFormMount } from "@/components/v52/LeadFormMount";

/**
 * The /contact#book request form (audit fix 2), posting to /api/contact. Its markup is the one the string
 * wiring produced before R9 (fingerprinted in tests/unit/r9-golden.test.ts), so the booking links,
 * ChromeBehavior's fetch submit and the status messages work unchanged.
 */
export function BookingForm({ locale }: { locale: Locale }) {
  const c = bookingFormCopy(locale);
  const q = qualificationFormCopy(locale);
  const t = c.labels;
  return (
    <section className="prod-sec" id="call">
      <h2>{c.heading}</h2>
      <form className="wl-form" id="book" action="/api/contact" method="post" data-lead-form="call" data-status="book">
        <input type="hidden" name="locale" value={locale} />
        <div className="field">
          <label htmlFor="book-name">{t.name}</label>
          <input id="book-name" name="name" autoComplete="name" maxLength={100} required />
        </div>
        <div className="field">
          <label htmlFor="book-email">{t.email}</label>
          <input id="book-email" name="email" type="email" autoComplete="email" maxLength={200} required />
        </div>
        <div className="field">
          <label htmlFor="book-company">{t.company}</label>
          <input id="book-company" name="company" autoComplete="organization" maxLength={150} required />
        </div>
        <div className="field">
          <label htmlFor="book-phone">{t.phone}</label>
          <input id="book-phone" name="phone" type="tel" autoComplete="tel" maxLength={30} />
        </div>
        <div className="field">
          <label htmlFor="book-company-size">{q.companySize}</label>
          <select id="book-company-size" name="company_size">
            <Options list={q.companySizes} />
          </select>
        </div>
        <div className="field">
          <label htmlFor="book-timeline">{q.timeline}</label>
          <select id="book-timeline" name="timeline">
            <Options list={q.timelines} />
          </select>
        </div>
        <div className="field">
          <label htmlFor="book-time">{c.preferredTime}</label>
          <select id="book-time" name="preferred_time">
            <Options list={c.times} />
          </select>
        </div>
        <div className="field field-wide">
          <label htmlFor="book-message">{c.message}</label>
          <textarea id="book-message" name="message" rows={4} maxLength={2000} />
        </div>
        <div className="field lead-hp" aria-hidden="true">
          <label htmlFor="book-hp">{c.honeypot}</label>
          <input id="book-hp" name="company_website" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="consents">
          <label className="chk">
            <input type="checkbox" name="consent_contact" required /> {c.consent}
          </label>
          <label className="chk">
            <input type="checkbox" name="consent_updates" /> {t.updates}
          </label>
        </div>
        <div className="form-foot">
          <button className="btn btn-primary" type="submit">
            {c.heading}
          </button>
          <a className="btn btn-secondary" href={c.scan.href}>
            {c.scan.label}
          </a>
        </div>
      </form>
      <LeadFormMount formId="book" />
      <LeadStatus id="book" sent={c.sent} error={c.error} locale={locale} />
    </section>
  );
}
