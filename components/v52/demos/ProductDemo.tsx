import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { toHans } from "@/lib/hans";
import { DEMO_LABELS, NEW_DEMO_COPY_FOR_APPROVAL, NEW_DEMO_SPECS_FOR_APPROVAL, NEW_PROCESS_COPY_FOR_APPROVAL, type DemoBlock, type DemoText } from "@/lib/v52/demos/copy";
import { DemoPlayer } from "./DemoPlayer";
import styles from "./Demo.module.css";

type Tr = (text: DemoText) => string;
const translator = (locale: Locale): Tr => (text) => (locale === "en" ? text.en : locale === "zh-hans" ? toHans(text["zh-hant"]) : text["zh-hant"]);

type SpecProduct = keyof typeof NEW_DEMO_SPECS_FOR_APPROVAL;
/** The products with a sample walkthrough, by product page slug (products/<slug>). */
export const DEMO_PRODUCTS = ["geo", ...(Object.keys(NEW_DEMO_SPECS_FOR_APPROVAL) as SpecProduct[])] as const;
export type DemoProduct = "geo" | SpecProduct;
export const hasProductDemo = (id: string): id is DemoProduct => (DEMO_PRODUCTS as readonly string[]).includes(id);

/**
 * The product page's sample walkthrough: every step's screen is rendered here, on the server (so zh-Hans
 * is converted here and nothing per-locale ships to the browser); DemoPlayer only shows one at a time.
 * GEO has bespoke screens; the others are data (NEW_DEMO_SPECS_FOR_APPROVAL) drawn with the blocks below.
 */
function demoParts(id: DemoProduct, locale: Locale) {
  const t = translator(locale);
  const copy = id === "geo" ? NEW_DEMO_COPY_FOR_APPROVAL.geo : NEW_DEMO_SPECS_FOR_APPROVAL[id];
  const screens = id === "geo" ? geoScreens(t) : NEW_DEMO_SPECS_FOR_APPROVAL[id].screens.map((blocks: readonly DemoBlock[], i: number) => (
    <div key={i} className={styles.pane}>{blocks.map((b, j) => <Block key={j} block={b} t={t} />)}</div>
  ));
  return { t, copy, screens };
}

/**
 * A small, static picture of the walkthrough's finished step, for the product's card on the /products hub.
 * Decorative (the card's own title and text say what the product does), so it is hidden from assistive
 * technology; it carries the same Sample / 示例 badge as the walkthrough.
 */
export function ProductPreview({ id, locale }: { id: string; locale: Locale }) {
  if (!hasProductDemo(id)) return null;
  const { t, copy, screens } = demoParts(id, locale);
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.bar}>
        <span className={styles.dots}><i /><i /><i /></span>
        <span className={styles.barTitle}>{t(copy.title)}</span>
        <span className={styles.badge}>{t(DEMO_LABELS.sample)}</span>
      </div>
      <div className={styles.previewStage}>{screens[screens.length - 1]}</div>
    </div>
  );
}

export function ProductDemo({ id, locale }: { id: string; locale: Locale }) {
  if (id in NEW_PROCESS_COPY_FOR_APPROVAL) return <ProductProcess id={id as keyof typeof NEW_PROCESS_COPY_FOR_APPROVAL} locale={locale} />;
  if (!hasProductDemo(id)) return null;
  const { t, copy, screens } = demoParts(id, locale);
  const labels = {
    sample: t(DEMO_LABELS.sample),
    play: t(DEMO_LABELS.play),
    pause: t(DEMO_LABELS.pause),
    steps: t(DEMO_LABELS.steps),
    note: [t(DEMO_LABELS.synthetic), t(copy.note)].join(locale === "en" ? " " : ""),
  };
  return <DemoPlayer title={t(copy.title)} screens={screens} captions={copy.captions.map(t)} labels={labels} />;
}

/**
 * How a project runs, as text only: for products with no captured official screens (AI Website, AI
 * Social Listening, AI Ops), so nothing that looks like product UI is drawn. Numbers sit in rounded squares (brand
 * guideline v0.3.4c p.32 Rule 3: markers are rounded squares, not circles).
 */
function ProductProcess({ id, locale }: { id: keyof typeof NEW_PROCESS_COPY_FOR_APPROVAL; locale: Locale }) {
  const t = translator(locale);
  const copy = NEW_PROCESS_COPY_FOR_APPROVAL[id];
  return (
    <div className={styles.process} data-product-process={id}>
      <p className={styles.processTitle}>{t(copy.title)}</p>
      <ol className={styles.processSteps}>
        {copy.captions.map((c, i) => (
          <li key={i} className={styles.processStep}>
            <span className={styles.processNum} aria-hidden="true">{i + 1}</span>
            <span>{t(c)}</span>
          </li>
        ))}
      </ol>
      <p className={styles.note}>{t(copy.note)}</p>
    </div>
  );
}

// The icons are drawn in CSS (no glyph in the page text), and the row's words say the same thing.
const Tick = () => <span className={styles.tick} aria-hidden="true" />;
const Cross = () => <span className={styles.cross} aria-hidden="true" />;
const Wait = () => <span className={styles.wait} aria-hidden="true" />;
const Dot = () => <span className={styles.dot} aria-hidden="true" />;
const ICONS = { tick: Tick, cross: Cross, wait: Wait, dot: Dot };
const width = (value: number) => styles[`w${Math.round(value / 5) * 5}`];

function geoScreens(t: Tr): ReactNode[] {
  const u = NEW_DEMO_COPY_FOR_APPROVAL.geo.ui;
  const files = (state: "check" | "done") => [
    ["robots.txt", "found"],
    ["sitemap.xml", "found"],
    ["llms.txt", "missing"],
    ["Schema / FAQ", "missing"],
  ].map(([name, result], i) => (
    <li key={name} className={styles.row}>
      {state === "check" && i >= 2 ? <Wait /> : result === "found" ? <Tick /> : <Cross />}
      <span className={styles.mono}>{name}</span>
      <span className={styles.muted}>{state === "check" && i >= 2 ? t(u.checking) : result === "found" ? t(u.found) : t(u.missing)}</span>
    </li>
  ));
  const urlBar = (
    <div className={styles.field}>
      <span className={styles.fieldLabel}>{t(u.address)}</span>
      <span className={styles.input}><span className={styles.mono}>www.example.com</span></span>
    </div>
  );
  const score = (value: number) => (
    <div className={styles.score}>
      <span className={styles.scoreLabel}>{t(u.readiness)}</span>
      <span className={styles.scoreValue}>{value}<small>/100</small></span>
      <span className={styles.meter}><i className={width(value)} /></span>
    </div>
  );
  const groups = (core: string, ext: string, geo: string) => (
    <ul className={styles.chips}>
      <li><b>{t(u.core)}</b> {core}</li>
      <li><b>{t(u.extended)}</b> {ext}</li>
      <li><b>{t(u.geoGroup)}</b> {geo}</li>
    </ul>
  );
  const fixes = (status: (i: number) => ReactNode) => (
    <ol className={styles.fixes}>
      {[u.fix1, u.fix2, u.fix3].map((f, i) => (
        <li key={i}><span>{t(f)}</span>{status(i)}</li>
      ))}
    </ol>
  );
  return [
    <div key="1" className={styles.pane}>
      {urlBar}
      <span className={styles.button}>{t(u.run)}</span>
    </div>,
    <div key="2" className={styles.pane}>
      {urlBar}
      <p className={styles.kicker}>{t(u.scanning)}…</p>
      <ul className={styles.list}>{files("check")}</ul>
    </div>,
    <div key="3" className={styles.pane}>
      <div className={styles.split}>
        {score(58)}
        {groups("7/9", "3/5", "2/6")}
      </div>
      <p className={styles.kicker}>{t(u.fixFirst)}</p>
      {fixes(() => null)}
      <p className={styles.muted}>{t(u.evidence)}</p>
    </div>,
    <div key="4" className={styles.pane}>
      <p className={styles.kicker}>{t(u.fixFirst)}</p>
      {fixes((i) => (i < 2 ? <span className={styles.ok}>{t(u.applied)}</span> : <span className={styles.pending}>{t(u.inReview)}</span>))}
      <p className={styles.muted}>{t(u.control)}</p>
    </div>,
    <div key="5" className={styles.pane}>
      <div className={styles.split}>
        {score(74)}
        {groups("9/9", "3/5", "4/6")}
      </div>
      <p className={styles.kicker}>{t(u.rescan)}</p>
      <ul className={styles.list}>
        <li className={styles.row}><Tick /><span className={styles.mono}>llms.txt</span><span className={styles.muted}>{t(u.passed)}</span></li>
        <li className={styles.row}><Tick /><span className={styles.mono}>Schema / FAQ</span><span className={styles.muted}>{t(u.passed)}</span></li>
      </ul>
    </div>,
  ];
}

function Block({ block: b, t }: { block: DemoBlock; t: Tr }): ReactNode {
  switch (b.k) {
    case "kicker":
      return <p className={styles.kicker}>{t(b.text)}</p>;
    case "field":
      return (
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t(b.label)}</span>
          <span className={styles.input}>{t(b.value)}</span>
        </div>
      );
    case "rows":
      return (
        <ul className={styles.list}>
          {b.items.map((r, i) => {
            const Icon = ICONS[r.icon];
            return <li key={i} className={styles.row}><Icon /><span className={r.mono ? styles.mono : undefined}>{t(r.label)}</span><span className={styles.muted}>{r.meta ? t(r.meta) : ""}</span></li>;
          })}
        </ul>
      );
    case "board":
      return (
        <div className={styles.board}>
          {b.cols.map((c, i) => (
            <div key={i} className={styles.col}>
              <p className={styles.colHead}><span>{t(c.title)}</span><span className={styles.count}>{c.count}</span></p>
              {c.cards.map((card, j) => <span key={j} className={styles.lead}>{t(card)}</span>)}
            </div>
          ))}
        </div>
      );
    case "bars":
      return (
        <div className={styles.bars}>
          <p className={styles.kicker}>{t(b.label)}</p>
          {b.items.map((x, i) => (
            <div key={i} className={styles.bar2}>
              <span>{t(x.label)}</span>
              <span className={styles.meter}><i className={width(x.value)} /></span>
              <span className={styles.barValue}>{x.shown}</span>
            </div>
          ))}
        </div>
      );
    case "meter":
      return (
        <div className={styles.bar2}>
          <span>{t(b.label)}</span>
          <span className={styles.meter}><i className={width(b.value)} /></span>
          <span className={styles.barValue}>{b.shown}</span>
        </div>
      );
    case "post":
      return (
        <div className={styles.post}>
          <div className={styles.postImage}><span>{t(b.image)}</span></div>
          <div className={styles.postBody}>
            <span className={b.tone === "ok" ? styles.ok : styles.pending}>{t(b.status)}</span>
            <p className={styles.postTitle}>{t(b.title)}</p>
            <p className={styles.muted}>{t(b.body)}</p>
          </div>
        </div>
      );
    case "card":
      return (
        <div className={styles.card}>
          <p className={styles.kicker}>{t(b.kicker)}</p>
          <p className={styles.postTitle}>{t(b.title)}</p>
          <p className={styles.muted}>{t(b.body)}</p>
        </div>
      );
    case "actions":
      return <div className={styles.actions}>{b.items.map((a, i) => <span key={i} className={styles[a.state]}>{t(a.label)}</span>)}</div>;
    case "pill":
      return <span className={`${b.tone === "ok" ? styles.ok : styles.pending} ${styles.pillLarge}`}>{t(b.text)}</span>;
    case "muted":
      return <p className={styles.muted}>{t(b.text)}</p>;
    case "numbered":
      return (
        <ol className={styles.fixes}>
          {b.items.map((x, i) => <li key={i}><span>{t(x.label)}</span>{x.status ? <span className={x.tone === "ok" ? styles.ok : styles.pending}>{t(x.status)}</span> : null}</li>)}
        </ol>
      );
    case "wire":
      return (
        <div className={styles.wire} aria-hidden="true">
          <i className={styles.wireNav} />
          <i className={styles.wireHero} />
          <span className={styles.wireCards}><i /><i /><i /></span>
        </div>
      );
  }
}
