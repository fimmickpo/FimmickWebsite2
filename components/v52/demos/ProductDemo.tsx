import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { toHans } from "@/lib/hans";
import { DEMO_LABELS, NEW_DEMO_COPY_FOR_APPROVAL, type DemoText } from "@/lib/v52/demos/copy";
import { DemoPlayer } from "./DemoPlayer";
import styles from "./Demo.module.css";

type Tr = (text: DemoText) => string;
const translator = (locale: Locale): Tr => (text) => (locale === "en" ? text.en : locale === "zh-hans" ? toHans(text["zh-hant"]) : text["zh-hant"]);

/** The products with a sample walkthrough, by product page id (products/<id>). */
export const DEMO_PRODUCTS = ["geo"] as const;
export type DemoProduct = (typeof DEMO_PRODUCTS)[number];
export const hasProductDemo = (id: string): id is DemoProduct => (DEMO_PRODUCTS as readonly string[]).includes(id);

/**
 * The product page's sample walkthrough: every step's screen is rendered here, on the server (so zh-Hans
 * is converted here and nothing per-locale ships to the browser); DemoPlayer only shows one at a time.
 */
export function ProductDemo({ id, locale }: { id: string; locale: Locale }) {
  if (!hasProductDemo(id)) return null;
  const t = translator(locale);
  const copy = NEW_DEMO_COPY_FOR_APPROVAL[id];
  const screens = SCREENS[id](t);
  const labels = {
    sample: t(DEMO_LABELS.sample),
    play: t(DEMO_LABELS.play),
    pause: t(DEMO_LABELS.pause),
    steps: t(DEMO_LABELS.steps),
    note: [t(DEMO_LABELS.synthetic), "note" in copy ? t(copy.note) : ""].filter(Boolean).join(locale === "en" ? " " : ""),
  };
  return <DemoPlayer title={t(copy.title)} screens={screens} captions={copy.captions.map(t)} labels={labels} />;
}

const Tick = () => <span className={styles.tick} aria-hidden="true">✓</span>;
const Cross = () => <span className={styles.cross} aria-hidden="true">!</span>;
const Wait = () => <span className={styles.wait} aria-hidden="true" />;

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
      <span className={styles.meter}><i className={styles[`w${value}`]} /></span>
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

const SCREENS: Record<DemoProduct, (t: Tr) => ReactNode[]> = { geo: geoScreens };
