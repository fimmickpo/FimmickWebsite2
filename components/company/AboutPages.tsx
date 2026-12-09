import Link from "@/components/AppLink";
import { href, t, zh, type L, type Locale } from "@/lib/i18n";
import {
  architecture,
  asia,
  capabilities,
  claim,
  concerns,
  confirmations,
  delivery,
  gap,
  gates,
  governance,
  history,
  industries,
  modes,
  nextSteps,
  positioning,
  principles,
  problem,
  realWork,
  records,
  tagline,
  tracks,
  why,
} from "@/content/credential";
import { leaders, offices, deliverySteps } from "@/content/company";
import { members } from "@/content/ecosystem";
import { paths } from "@/lib/routes";
import { Photo } from "@/components/media/Photo";
import { AboutNext, CoSection, CompanyCloser, CompanyHero, CoreLine, NumberedCards, StepFlow } from "./Company";

const T = (value: L, locale: Locale) => t(value, locale);
const about = (locale: Locale) => (locale === "en" ? "About" : zh("關於 FIMMICK", locale));

/* ------------------------------------------------------------------ */
/* Shared blocks                                                       */
/* ------------------------------------------------------------------ */

function Principles({ locale, index }: { locale: Locale; index?: number }) {
  return (
    <CoSection id="principles" index={index} eyebrow={locale === "en" ? "Core claim" : zh("核心主張", locale)} title={T(claim, locale)} tone="dark">
      <ol className="co-principles">
        {principles.map((p, i) => (
          <li key={p.title.en} className="co-principle">
            <span className="co-principle__num" aria-hidden="true">
              0{i + 1}
            </span>
            <h3 className="co-principle__title">{T(p.title, locale)}</h3>
            <p className="co-principle__sub">{T(p.sub, locale)}</p>
            <p className="co-principle__body">{T(p.body, locale)}</p>
          </li>
        ))}
      </ol>
      <CoreLine locale={locale} tone="dark" />
    </CoSection>
  );
}

function Timeline({ locale }: { locale: Locale }) {
  return (
    <>
      <ol className="co-timeline">
        {history.items.map((m) => (
          <li key={m.year} className="co-timeline__item">
            <span className="co-timeline__year">{m.year}</span>
            <span className="co-timeline__label">{T(m.label, locale)}</span>
          </li>
        ))}
      </ol>
      <p className="co-note">{T(history.note, locale)}</p>
    </>
  );
}

function Industries({ locale }: { locale: Locale }) {
  return (
    <ul className="co-tags">
      {industries.items.map((item) => (
        <li key={item.en}>{T(item, locale)}</li>
      ))}
    </ul>
  );
}

function Group({ locale }: { locale: Locale }) {
  const en = locale === "en";
  // The approved Group copy from the About page (v5.2), unchanged.
  return (
    <div className="co-split">
      <div className="co-prose">
        <p>
          {en
            ? "FIMMICK is part of a group of separately run businesses, including FIMMICK CRM, Adfocate and KOCmax, 50 Add Oil and Eldage. Each has its own site."
            : zh("FIMMICK 隸屬一個由多家獨立營運業務組成的集團，包括 FIMMICK CRM、Adfocate 及 KOCmax、50 Add Oil（50+友）及 Eldage（傳耆），各自設有網站。", locale)}
        </p>
        <p>
          {en
            ? "Belonging to the FIMMICK ecosystem does not mean automatic sharing of audiences, personal data, CRM records or accounts. Each business is run separately, and data is not transferred between them unless you have agreed to that in writing."
            : zh("屬於 FIMMICK 生態圈，並不表示會自動共用受眾、個人資料、客戶關係紀錄或帳戶。各業務獨立營運；除非您已另行書面同意，否則資料不會在其間轉移。", locale)}
        </p>
      </div>
      <p className="co-callout">
        {en
          ? "FIMMICK CRM is a separately run sister brand. It is not the official product AI CRM described in this website's product pages."
          : zh("FIMMICK CRM 是獨立營運的姊妹品牌，並不是本網站產品頁所述的官方產品 AI CRM。", locale)}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* /about                                                              */
/* ------------------------------------------------------------------ */

export function AboutOverview({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <>
      <CompanyHero
        locale={locale}
        crumbs={[{ label: about(locale) }]}
        eyebrow={en ? "About FIMMICK" : zh("關於 FIMMICK", locale)}
        title={T(tagline, locale)}
        accent={T({ en: "for the AI Age", zh: "AI 時代" }, locale)}
        lead={T(positioning.line, locale)}
        current="/about"
      >
        <CoreLine locale={locale} tone="dark" />
      </CompanyHero>

      <CoSection id="positioning" index={1} eyebrow={en ? "Who we are" : zh("我們是誰", locale)} title={T(positioning.title, locale)} side>
        <div className="co-pair">
          {positioning.items.map((item) => (
            <article key={item.label.en} className="co-pair__item">
              <p className="co-label">{T(item.label, locale)}</p>
              <h3 className="co-pair__title">{T(item.title, locale)}</h3>
              <p>{T(item.body, locale)}</p>
            </article>
          ))}
        </div>
      </CoSection>

      <CoSection id="problem" index={2} eyebrow={en ? "The issue" : zh("課題", locale)} title={T(problem.title, locale)} lead={T(problem.lead, locale)} tone="surface">
        <ul className="co-problems">
          {problem.items.map((item) => (
            <li key={item.title.en} className="co-problem">
              <h3 className="co-problem__title">{T(item.title, locale)}</h3>
              <p className="co-problem__body">{T(item.body, locale)}</p>
              <p className="co-problem__detail">{T(item.detail, locale)}</p>
            </li>
          ))}
        </ul>
        <div className="co-approach">
          <p className="co-label">{T(problem.approachLabel, locale)}</p>
          <p className="co-approach__text">{T(problem.approach, locale)}</p>
          <Link className="co-link" href={href(locale, "/about/how-we-work")}>
            {en ? "How we work" : zh("工作方式", locale)} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </CoSection>

      <Principles locale={locale} index={3} />

      <CoSection id="history" index={4} eyebrow={en ? "History" : zh("沿革", locale)} title={T(history.title, locale)} lead={T(history.lead, locale)}>
        <Timeline locale={locale} />
      </CoSection>

      <CoSection id="why" index={5} eyebrow={T(why.title, locale)} title={T(why.lead, locale)} tone="surface">
        <NumberedCards cols={5} items={why.items.map((w) => ({ title: T(w.title, locale), body: T(w.body, locale) }))} />
        <p className="co-more">
          <Link className="co-link" href={href(locale, "/about/why-fimmick")}>
            {T(why.title, locale)} <span aria-hidden="true">→</span>
          </Link>
        </p>
      </CoSection>

      <CoSection id="industries" index={6} eyebrow={T(industries.title, locale)} title={T(industries.lead, locale)}>
        <Industries locale={locale} />
      </CoSection>

      <CoSection id="team" index={7} eyebrow={en ? "Team" : zh("團隊", locale)} title={en ? "Headquartered in Hong Kong" : zh("總部設於香港", locale)} tone="surface" side>
        <div className="co-split">
          <p className="co-prose">
            {en
              ? "FIMMICK is headquartered in Hong Kong, with an office in Taiwan and contact points in Singapore, mainland China, the United Kingdom and the UAE. Leadership: Willy Lai, Co-Founder & CEO."
              : zh("FIMMICK 總部設於香港，並於台灣設有辦事處，另於新加坡、中國內地、英國及阿聯酋設有聯繫點。管理層：Willy Lai，聯合創辦人兼行政總裁。", locale)}
          </p>
          <ul className="co-linklist">
            <li>
              <Link href={href(locale, "/about/team")}>{en ? "Leadership" : zh("領導團隊", locale)}</Link>
            </li>
            <li>
              <Link href={href(locale, "/about/asia-delivery")}>{en ? "Offices and regional delivery" : zh("辦事處及區域交付", locale)}</Link>
            </li>
          </ul>
        </div>
      </CoSection>

      <CoSection id="group" index={8} eyebrow={en ? "Group" : zh("集團", locale)} title={en ? "Sister brands, run separately" : zh("姊妹品牌，各自獨立營運", locale)} side>
        <Group locale={locale} />
      </CoSection>

      <CompanyCloser locale={locale} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* /about/how-we-work                                                  */
/* ------------------------------------------------------------------ */

export function HowWeWork({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const current = "/about/how-we-work";
  return (
    <>
      <CompanyHero
        locale={locale}
        crumbs={[{ label: about(locale), path: "/about" }, { label: en ? "How we work" : zh("工作方式", locale) }]}
        eyebrow={en ? "How we work" : zh("工作方式", locale)}
        title={en ? "Data, agents, workflows and approvals — starting with one process." : zh("把數據、Agent、工作流與審批整合，由一個流程開始。", locale)}
        accent={T({ en: "one process", zh: "一個流程" }, locale)}
        lead={T(problem.lead, locale)}
        current={current}
      >
        <CoreLine locale={locale} tone="dark" />
      </CompanyHero>

      <CoSection id="architecture" index={1} eyebrow={en ? "System" : zh("系統", locale)} title={T(architecture.title, locale)} lead={T(architecture.lead, locale)}>
        <ol className="co-layers">
          {architecture.layers.map((layer, i) => (
            <li key={layer.name} className="co-layer" style={{ ["--co-i" as string]: String(i) }}>
              <span className="co-layer__num" aria-hidden="true">
                0{i + 1}
              </span>
              <h3 className="co-layer__name" lang="en">
                {layer.name}
              </h3>
              <p className="co-layer__body">{T(layer.body, locale)}</p>
            </li>
          ))}
        </ol>
      </CoSection>

      <CoSection id="capabilities" index={2} eyebrow={en ? "Capabilities" : zh("能力", locale)} title={T(capabilities.title, locale)} lead={T(capabilities.lead, locale)} tone="surface">
        <NumberedCards cols={4} items={capabilities.items.map((c) => ({ title: T(c.title, locale), body: T(c.body, locale) }))} />
        <p className="co-more">
          <Link className="co-link" href={href(locale, "/products")}>
            {en ? "The twelve official products" : zh("12 項官方產品", locale)} <span aria-hidden="true">→</span>
          </Link>
        </p>
      </CoSection>

      <CoSection id="governance" index={3} eyebrow={en ? "Governance" : zh("治理", locale)} title={T(governance.title, locale)} tone="dark">
        <div className="co-split co-split--wide">
          <div>
            <p className="co-statement">{T(governance.principle, locale)}</p>
            <p className="co-prose">{T(governance.body, locale)}</p>
            <p className="co-callout co-callout--dark">{T(governance.limit, locale)}</p>
          </div>
          <div>
            <h3 className="co-subtitle">{T(governance.processTitle, locale)}</h3>
            <ol className="co-process">
              {governance.process.map((step, i) => (
                <li key={step.role.en} className={i === governance.process.length - 1 ? "co-process__step is-human" : "co-process__step"}>
                  <span className="co-process__role">{T(step.role, locale)}</span>
                  <span className="co-process__body">{T(step.body, locale)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </CoSection>

      <CoSection id="records" index={4} eyebrow={en ? "Records" : zh("紀錄", locale)} title={T(records.title, locale)} lead={T(records.lead, locale)}>
        <ol className="co-chain">
          {records.items.map((item) => (
            <li key={item.label.en} className="co-chain__item">
              <p className="co-label">{T(item.label, locale)}</p>
              <h3 className="co-chain__q">{T(item.q, locale)}</h3>
              <p>{T(item.body, locale)}</p>
            </li>
          ))}
        </ol>
        <h3 className="co-subtitle co-subtitle--spaced">{T(realWork.title, locale)}</h3>
        <p className="co-lead co-lead--small">{T(realWork.lead, locale)}</p>
        <ul className="co-limits">
          {realWork.items.map((item) => (
            <li key={item.product} className="co-limit">
              <Link className="co-limit__product" href={href(locale, `/products/${item.slug}`)} lang="en">
                {item.product}
              </Link>
              <p className="co-limit__body">{T(item.body, locale)}</p>
            </li>
          ))}
        </ul>
      </CoSection>

      <CoSection id="modes" index={5} eyebrow={en ? "Cooperation" : zh("合作", locale)} title={T(modes.title, locale)} lead={T(modes.lead, locale)} tone="surface">
        <NumberedCards
          cols={3}
          items={modes.items.map((m) => ({
            title: T(m.title, locale),
            sub: T(m.sub, locale),
            body: T(m.body, locale),
            foot: (
              <p>
                <span className="co-label">{T(modes.fitLabel, locale)}</span> {T(m.fit, locale)}
              </p>
            ),
          }))}
        />
        <p className="co-note">{T(modes.note, locale)}</p>
      </CoSection>

      <CoSection id="bounded-start" index={6} eyebrow={en ? "Getting started" : zh("起步", locale)} title={T(gates.title, locale)} lead={T(gates.lead, locale)}>
        <StepFlow gate={T(gates.gateLabel, locale)} items={gates.items.map((g) => ({ title: T(g.title, locale), body: T(g.body, locale) }))} />
        <p className="co-note">{T(gates.note, locale)}</p>
      </CoSection>

      <CoSection id="one-gap" index={7} eyebrow={en ? "Starting point" : zh("起點", locale)} title={T(gap.title, locale)} lead={T(gap.lead, locale)} tone="surface">
        <p className="co-question">{T(gap.question, locale)}</p>
        <ol className="co-options">
          {gap.items.map((item, i) => (
            <li key={item.title.en} className="co-option">
              <span className="co-option__num" aria-hidden="true">
                0{i + 1}
              </span>
              <h3 className="co-option__title">{T(item.title, locale)}</h3>
              <p className="co-option__when">{T(item.when, locale)}</p>
              <p>{T(item.body, locale)}</p>
              {i < gap.items.length - 1 ? (
                <span className="co-option__or" aria-hidden="true">
                  {T(gap.or, locale)}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="co-note co-note--strong">{T(gap.note, locale)}</p>
      </CoSection>

      <CoSection id="tracks" index={8} eyebrow={en ? "Paths" : zh("路徑", locale)} title={T(tracks.title, locale)} lead={T(tracks.lead, locale)}>
        <NumberedCards cols={3} items={tracks.items.map((x) => ({ title: T(x.title, locale), body: T(x.body, locale) }))} />
        <p className="co-note">{T(tracks.note, locale)}</p>
      </CoSection>

      <CoSection id="delivery" index={9} eyebrow={en ? "Delivery" : zh("交付", locale)} title={T(delivery.title, locale)} lead={T(delivery.lead, locale)} tone="dark">
        <div className="co-split co-split--wide">
          <p className="co-statement">{T(delivery.method, locale)}</p>
          <ul className="co-pairlist">
            {delivery.pair.map((line) => (
              <li key={line.en}>{T(line, locale)}</li>
            ))}
          </ul>
        </div>
      </CoSection>

      <CoSection id="concerns" index={10} eyebrow={en ? "Questions" : zh("問題", locale)} title={T(concerns.title, locale)} lead={T(concerns.lead, locale)}>
        <div className="co-faq">
          {concerns.items.map((item) => (
            <details key={item.concern.en} className="co-faq__item faq-item">
              <summary>{T(item.concern, locale)}</summary>
              <div className="co-faq__answer">
                <p className="co-faq__arrangement">{T(item.arrangement, locale)}</p>
                <p>{T(item.detail, locale)}</p>
              </div>
            </details>
          ))}
        </div>
        <ul className="co-notes">
          {concerns.notes.map((note) => (
            <li key={note.en}>{T(note, locale)}</li>
          ))}
        </ul>
      </CoSection>

      <CoSection id="next-steps" index={11} eyebrow={en ? "Next steps" : zh("下一步", locale)} title={T(nextSteps.title, locale)} lead={T(nextSteps.lead, locale)} tone="surface">
        <StepFlow items={nextSteps.items.map((s) => ({ title: T(s.title, locale), body: T(s.body, locale) }))} />
        <h3 className="co-subtitle co-subtitle--spaced">{T(confirmations.title, locale)}</h3>
        <p className="co-lead co-lead--small">{T(confirmations.lead, locale)}</p>
        <dl className="co-defs">
          {confirmations.items.map((item) => (
            <div key={item.title.en} className="co-defs__row">
              <dt>{T(item.title, locale)}</dt>
              <dd>{T(item.body, locale)}</dd>
            </div>
          ))}
        </dl>
        <p className="co-note">{T(confirmations.note, locale)}</p>
      </CoSection>

      <AboutNext locale={locale} current={current} />
      <CompanyCloser locale={locale} title={T(nextSteps.lead, locale)} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* /about/why-fimmick                                                  */
/* ------------------------------------------------------------------ */

export function WhyFimmick({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const current = "/about/why-fimmick";
  return (
    <>
      <CompanyHero
        locale={locale}
        crumbs={[{ label: about(locale), path: "/about" }, { label: T(why.title, locale) }]}
        eyebrow={T(why.title, locale)}
        title={T(why.lead, locale)}
        accent={T({ en: "core differences", zh: "核心差異" }, locale)}
        lead={T(claim, locale)}
        current={current}
      >
        <CoreLine locale={locale} tone="dark" />
      </CompanyHero>

      <CoSection id="differences" index={1} eyebrow={en ? "Five differences" : zh("五項差異", locale)} title={T(why.title, locale)}>
        <ol className="co-rows">
          {why.items.map((w, i) => (
            <li key={w.title.en} className="co-row">
              <span className="co-row__num" aria-hidden="true">
                0{i + 1}
              </span>
              <h3 className="co-row__title">{T(w.title, locale)}</h3>
              <p className="co-row__body">{T(w.body, locale)}</p>
            </li>
          ))}
        </ol>
      </CoSection>

      <Principles locale={locale} index={2} />

      <CoSection id="asia" index={3} eyebrow={en ? "In Asia" : zh("在亞洲", locale)} title={T(asia.title, locale)} lead={T(asia.lead, locale)} tone="surface">
        <div className="co-split">
          <p className="co-statement co-statement--ink">{T(asia.body, locale)}</p>
          <div>
            <p className="co-label">{T(industries.title, locale)}</p>
            <Industries locale={locale} />
          </div>
        </div>
      </CoSection>

      <CoSection id="delivery" index={4} eyebrow={en ? "Delivery" : zh("交付", locale)} title={T(delivery.title, locale)} lead={T(delivery.lead, locale)}>
        <div className="co-split co-split--wide">
          <p className="co-statement co-statement--ink">{T(delivery.method, locale)}</p>
          <ul className="co-pairlist co-pairlist--light">
            {delivery.pair.map((line) => (
              <li key={line.en}>{T(line, locale)}</li>
            ))}
          </ul>
        </div>
        <p className="co-note">
          {en
            ? "We do not publish client counts, agent counts or savings figures without documented evidence. Ask us for relevant, verifiable examples during a conversation."
            : zh("在未有書面證據前，我們不會公布客戶數目、智能體數目或節省數字；歡迎在傾談時查詢相關、可核實的例子。", locale)}
        </p>
      </CoSection>

      <AboutNext locale={locale} current={current} />
      <CompanyCloser locale={locale} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* /about/our-story                                                    */
/* ------------------------------------------------------------------ */

export function OurStory({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const current = "/about/our-story";
  return (
    <>
      <CompanyHero
        locale={locale}
        crumbs={[{ label: about(locale), path: "/about" }, { label: en ? "Our story" : zh("我們的故事", locale) }]}
        eyebrow={en ? "Our story" : zh("我們的故事", locale)}
        title={T(history.lead, locale)}
        accent={T({ en: "an enterprise AI product and platform", zh: "企業 AI 產品與平台" }, locale)}
        lead={T(history.note, locale)}
        current={current}
      />

      <CoSection id="history" index={1} eyebrow={en ? "History" : zh("沿革", locale)} title={T(history.title, locale)}>
        <Timeline locale={locale} />
      </CoSection>

      <CoSection id="today" index={2} eyebrow={en ? "Today" : zh("今天", locale)} title={T(positioning.title, locale)} lead={T(positioning.sub, locale)} tone="surface">
        <div className="co-pair">
          {positioning.items.map((item) => (
            <article key={item.label.en} className="co-pair__item">
              <p className="co-label">{T(item.label, locale)}</p>
              <h3 className="co-pair__title">{T(item.title, locale)}</h3>
              <p>{T(item.body, locale)}</p>
            </article>
          ))}
        </div>
      </CoSection>

      <CoSection id="industries" index={3} eyebrow={T(industries.title, locale)} title={T(industries.lead, locale)}>
        <Industries locale={locale} />
      </CoSection>

      <CoSection id="group" index={4} eyebrow={en ? "Group" : zh("集團", locale)} title={en ? "Sister brands, run separately" : zh("姊妹品牌，各自獨立營運", locale)} tone="surface">
        <Group locale={locale} />
        <ul className="co-tags co-tags--links">
          {members.map((m) => (
            <li key={m.id}>
              <Link href={href(locale, paths.member(m.id))}>{m.name}</Link>
            </li>
          ))}
        </ul>
      </CoSection>

      <AboutNext locale={locale} current={current} />
      <CompanyCloser locale={locale} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* /about/asia-delivery                                                */
/* ------------------------------------------------------------------ */

export function RegionalDelivery({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const current = "/about/asia-delivery";
  return (
    <>
      <CompanyHero
        locale={locale}
        crumbs={[{ label: about(locale), path: "/about" }, { label: en ? "Regional delivery" : zh("區域交付", locale) }]}
        eyebrow={en ? "Regional delivery" : zh("區域交付", locale)}
        title={T(asia.title, locale)}
        accent={T({ en: "In-Asia delivery", zh: "亞洲在地交付" }, locale)}
        lead={en ? "FIMMICK works from Hong Kong with an office in Taiwan and contact points in Singapore, Mainland China, the United Kingdom and the UAE." : zh("FIMMICK 以香港為基地，在台灣設有辦事處，並在新加坡、中國內地、英國及阿聯酋設有聯絡點。", locale)}
        current={current}
      />

      <CoSection id="offices" index={1} eyebrow={en ? "Offices and contact points" : zh("辦事處及聯絡點", locale)} title={en ? "Where to reach us" : zh("聯絡我們的地點", locale)}>
        <ul className="co-offices">
          {offices.map((o) => (
            <li key={o.email} className={o.hq ? "co-office is-hq" : "co-office"}>
              <h3 className="co-office__name">{T(o.name, locale)}</h3>
              {o.address ? <p className="co-office__address">{T(o.address, locale)}</p> : null}
              <p className="co-office__contact">
                {o.phone ? (
                  <>
                    <a href={`tel:${o.phone.replace(/\s/g, "")}`}>{o.phone}</a>
                    <br />
                  </>
                ) : null}
                <a href={`mailto:${o.email}`}>{o.email}</a>
              </p>
            </li>
          ))}
        </ul>
      </CoSection>

      <CoSection id="capability" index={2} eyebrow={en ? "Markets, languages and platforms" : zh("市場、語言與平台", locale)} title={T(asia.body, locale)} tone="surface">
        <div className="co-split">
          <div>
            <p className="co-label">{T(industries.title, locale)}</p>
            <Industries locale={locale} />
          </div>
          <div className="co-prose">
            <h3 className="co-subtitle">{en ? "English, Traditional Chinese and Simplified Chinese" : zh("英文、繁體中文及簡體中文", locale)}</h3>
            <p>{en ? "Workflows can prepare drafts in each language, but localisation is more than translation: tone, terms and claims are reviewed by people who know each market." : zh("流程可以準備各語言的草稿，但本地化不只是翻譯：語調、用詞及宣稱都由熟悉當地市場的人審閱。", locale)}</p>
          </div>
        </div>
      </CoSection>

      <CoSection id="multi-market" index={3} eyebrow={en ? "Multi-market engagements" : zh("跨市場合作", locale)} title={en ? "How work across markets is organised" : zh("跨市場工作的組織方式", locale)}>
        <NumberedCards cols={4} items={deliverySteps.map((s) => ({ title: T(s.title, locale), body: T(s.copy, locale) }))} />
        <p className="co-note">
          {en
            ? "We do not publish market counts, client counts or regional figures on this page without documented evidence. Ask us about relevant experience in your market."
            : zh("在未有書面證據前，我們不會在此頁公布市場數目、客戶數目或區域數字；歡迎查詢我們在您所在市場的相關經驗。", locale)}
        </p>
      </CoSection>

      <AboutNext locale={locale} current={current} />
      <CompanyCloser locale={locale} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* /about/team                                                         */
/* ------------------------------------------------------------------ */

export function Leadership({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const current = "/about/team";
  return (
    <>
      <CompanyHero
        locale={locale}
        crumbs={[{ label: about(locale), path: "/about" }, { label: en ? "Leadership" : zh("領導團隊", locale) }]}
        eyebrow={en ? "Leadership" : zh("領導團隊", locale)}
        title={en ? "Led from Hong Kong by the people who built it." : zh("在香港，由創辦 FIMMICK 的人領導。", locale)}
        accent={T({ en: "the people who built it", zh: "創辦 FIMMICK 的人" }, locale)}
        lead={en ? "FIMMICK is led from Hong Kong by its founder and chairman and its co-founder and CEO." : zh("FIMMICK 由創辦人及主席，以及聯合創辦人兼行政總裁在香港領導。", locale)}
        current={current}
      />
      <CoSection id="leaders" index={1} eyebrow={en ? "Leadership" : zh("領導團隊", locale)} title={en ? "Founder and co-founder" : zh("創辦人及聯合創辦人", locale)}>
        <div className="co-leaders-wrap">
        <Photo id="workshop-wall" locale={locale} crop="portrait" sizes="(min-width: 1100px) 34vw, 92vw" className="co-leaders__photo" />
        <ul className="co-leaders">
          {leaders.map((l) => (
            <li key={l.name} className="co-leader">
              <p className="co-leader__initials" aria-hidden="true">
                {l.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </p>
              <h3 className="co-leader__name">{l.name}</h3>
              <p className="co-label">{T(l.role, locale)}</p>
              <p className="co-leader__bio">{T(l.bio, locale)}</p>
              {l.linkedin ? (
                <p>
                  <a className="co-link" href={l.linkedin} rel="noopener noreferrer" target="_blank">
                    LinkedIn <span aria-hidden="true">↗</span>
                  </a>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        </div>
      </CoSection>
      <AboutNext locale={locale} current={current} />
      <CompanyCloser locale={locale} />
    </>
  );
}
