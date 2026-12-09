import Link from "@/components/AppLink";
import { href, t, zh, type Locale } from "@/lib/i18n";
import { paths } from "@/lib/routes";
import { caseKindLabel } from "@/content/cases";
import { hubDetail } from "@/lib/v52/pages/hubs";
import { caseLibrary } from "@/lib/v52/pages/case-library";
import { sectorLabels } from "@/lib/v52/pages/cases-hub";
import { CasesFilters } from "@/components/v52/pages/CasesFilters";

/**
 * The /cases hub after the case-page cards: every case record under /case-studies (lib/v52/pages/case-library.ts),
 * each card naming its sector and market and linking to the record. The words are the records' own. Each card
 * carries the hub's Sector chip for its industry (data-sector, "" when no chip names it), so the hub's Sector
 * filter (CasesFilters) also filters the records.
 */
export function CaseLibrary({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const records = caseLibrary();
  const sectors = sectorLabels(hubDetail("cases", locale) ?? []);
  const sectorOf = (industries: readonly string[]) => industries.map((id) => sectors[id]).find(Boolean) ?? "";
  const filterText = en
    ? {
        status: "Showing {cards} of {cardsTotal} cases and {records} of {recordsTotal} case records.",
        noCases: "No case matches these filters.",
        noRecords: "No case record matches this sector.",
      }
    : {
        status: zh("顯示 {cards} 個案例（共 {cardsTotal} 個）及 {records} 份案例紀錄（共 {recordsTotal} 份）。", locale),
        noCases: zh("沒有案例符合所選篩選條件。", locale),
        noRecords: zh("沒有案例紀錄屬於此行業。", locale),
      };
  return (
    <section className="sec case-library" aria-labelledby="case-library-h">
      <div className="container">
        <div className="sec-head">
          <span className="eyebrow">{en ? "Case records" : zh("案例紀錄", locale)}</span>
          <h2 id="case-library-h">
            {en ? "More case records" : zh("更多案例紀錄", locale)} <span className="case-library-count">({records.length})</span>
          </h2>
          <p>
            {en
              ? "Each record sets out the problem, the workflow before and after, and who reviews the work. Clients are not named."
              : zh("每份紀錄列出問題、流程改變前後，以及由誰審閱工作。客戶不具名。", locale)}
          </p>
        </div>
        <div className="cards c3 case-library-grid">
          {records.map((c) => (
            <article key={c.slug} className="ccard" data-sector={sectorOf(c.industries)}>
              <div className="ccard-body">
                <div className="case-top">
                  <span className="meta">
                    {t(c.sector, locale)} · {t(c.market, locale)}
                  </span>
                  {c.kind === "client-work" ? null : <span className="ptag">{t(caseKindLabel[c.kind], locale)}</span>}
                </div>
                <h3>
                  <Link className="ccard-link" href={href(locale, paths.case(c.slug))}>
                    {t(c.title, locale)}
                  </Link>
                </h3>
                <p>{t(c.headline ?? c.problem, locale)}</p>
              </div>
            </article>
          ))}
        </div>
        <CasesFilters text={filterText} />
      </div>
    </section>
  );
}
