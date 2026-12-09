import Link from "@/components/AppLink";
import { formatDate, href, zh, type Locale } from "@/lib/i18n";
import { eventIsoDate, legacyEvents } from "@/lib/resources";

/**
 * The /seminars page after the workshop hero: the three most recent seminars and webinars from the event
 * records (lib/resources.ts), linking to the full Events archive. The records exist in English only, so the
 * Chinese pages point to that archive, as /events does.
 */
export function SeminarPastEvents({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const sorted = [...legacyEvents].sort((a, b) => eventIsoDate(b.date).localeCompare(eventIsoDate(a.date)));
  const recent = sorted.slice(0, 3);
  return (
    <section className="sec seminar-past" aria-labelledby="seminar-past-h">
      <div className="container">
        <div className="sec-head">
          <span className="eyebrow">{en ? "Events" : zh("活動", locale)}</span>
          <h2 id="seminar-past-h">
            {en ? "Past events" : zh("過往活動", locale)} <span className="seminar-past-count">({sorted.length})</span>
          </h2>
        </div>
        {en ? (
          <div className="cards seminar-past-grid">
            {recent.map((e) => (
              <article key={e.id} className="pcard" lang="en">
                <p className="seminar-past-meta">
                  <span className="tag">{e.format ?? "Event"}</span>
                  <time dateTime={eventIsoDate(e.date)}>{formatDate(eventIsoDate(e.date), locale)}</time>
                </p>
                <h3>
                  <Link className="card-title" href={href(locale, `/events/${e.id}`)}>{e.title}</Link>
                </h3>
                {e.summary ? <p>{e.summary}</p> : null}
              </article>
            ))}
          </div>
        ) : (
          <p className="seminar-past-note">{zh("過往活動的紀錄只有英文版本。", locale)}</p>
        )}
        <p className="seminar-past-more">
          <Link href={href("en", "/events")} {...(en ? {} : { lang: "en", hrefLang: "en" })}>
            {en ? "All past events" : "Events archive"} <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}
