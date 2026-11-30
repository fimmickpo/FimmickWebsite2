import type { Locale } from "@/lib/i18n";
import { toHans } from "@/lib/hans";
import { NEW_PROCESS_COPY_FOR_APPROVAL, type DemoText } from "@/lib/v52/demos/copy";
import { PRODUCT_SCREENS } from "@/lib/v52/demos/screens";
import styles from "./Demo.module.css";

type Tr = (text: DemoText) => string;
const translator = (locale: Locale): Tr => (text) => (locale === "en" ? text.en : locale === "zh-hans" ? toHans(text["zh-hant"]) : text["zh-hant"]);

/**
 * The /products hub thumbnail: a product's first captured screen, the whole frame resized (no crop, mask,
 * overlay or clipped corners; public/media/product-screens/thumbs). Decorative: the card's own title and
 * text say what the product does, so it is hidden from assistive technology.
 */
const THUMBS: Record<string, string> = {
  geo: "/media/product-screens/thumbs/geo-scan-920.webp",
  aip: "/media/product-screens/thumbs/platform-overview-920.webp",
  "crm-ops": "/media/product-screens/thumbs/crm-overview-920.webp",
};
export const THUMB_PRODUCTS = Object.keys(THUMBS);

export function ProductThumb({ id }: { id: string }) {
  const src = THUMBS[id];
  const screen = PRODUCT_SCREENS[id]?.[0]?.screens[0];
  if (!src || !screen) return null;
  return (
    <div className={styles.thumb} aria-hidden="true" data-product-thumb={id}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized still */}
      <img src={src} alt="" width={920} height={Math.round((920 * screen.height) / screen.width)} loading="lazy" decoding="async" />
    </div>
  );
}

/**
 * How a project runs, as text only: for products with no captured official screens (AI Website, AI
 * Social Listening, AI Ops), so nothing that looks like product UI is drawn. Numbers sit in rounded
 * squares (brand guideline v0.3.4c p.32 Rule 3: markers are rounded squares, not circles).
 */
export function ProductProcess({ id, locale }: { id: string; locale: Locale }) {
  if (!(id in NEW_PROCESS_COPY_FOR_APPROVAL)) return null;
  const t = translator(locale);
  const copy = NEW_PROCESS_COPY_FOR_APPROVAL[id as keyof typeof NEW_PROCESS_COPY_FOR_APPROVAL];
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
