import { localeMeta, zh, type Locale } from "@/lib/i18n";
import type { SectionIndexEntry } from "@/lib/v52/pages/section-index";

/** The index of a long policy page: beside the text from 1024 px (sticky), before the first section on phones. */
export function SectionIndex({ entries, locale }: { entries: SectionIndexEntry[]; locale: Locale }) {
  const label = locale === "en" ? "On this page" : zh("本頁內容", locale);
  return (
    <nav className="legal-index" aria-labelledby="legal-index-label">
      {/* The label is in the page language; the policy text around it can be English (zh-Hans shows the English policy). */}
      <p id="legal-index-label" className="legal-index-label" lang={localeMeta[locale].htmlLang}>{label}</p>
      <ol>
        {entries.map((e) => (
          <li key={e.id} className={e.sub ? "sub" : undefined}>
            <a href={`#${e.id}`}>{e.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
