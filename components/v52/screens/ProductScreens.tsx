import type { Locale } from "@/lib/i18n";
import { toHans } from "@/lib/hans";
import type { DemoText } from "@/lib/v52/demos/copy";
import { NEW_SCREEN_COPY_FOR_APPROVAL as COPY, NEW_SCREENS_FOR_APPROVAL } from "@/lib/v52/demos/screens";
import { ScreenReveal } from "./ScreenReveal";
import styles from "./ProductScreens.module.css";

/**
 * Captured product screens as brand Mode A cards (guideline v0.3.4c p.32–34): white card, 16 px radius,
 * 1 px #E6E6E4 line, no shadow, no overflow clipping. The still is shown whole at its own aspect ratio;
 * only the card enters. Draft: rendered in review builds only (see ProductDetail).
 */
export function ProductScreens({ id, locale }: { id: string; locale: Locale }) {
  const groups = NEW_SCREENS_FOR_APPROVAL[id];
  if (!groups) return null;
  const t = (text: DemoText) => (locale === "en" ? text.en : locale === "zh-hans" ? toHans(text["zh-hant"]) : text["zh-hant"]);
  return (
    <div role="region" className={styles.screens} aria-labelledby={`screens-${id}`} data-draft="product-screens">
      <p className={styles.draft}>{t(COPY.draft)}</p>
      <h2 id={`screens-${id}`} className={styles.heading}>{t(COPY.heading)}</h2>
      <p className={styles.lead}>{t(COPY.lead)}</p>
      {groups.map((group) => (
        <div key={group.product} className={styles.group}>
          {groups.length > 1 ? <h3 className={styles.product}>{group.product}</h3> : null}
          <ul className={styles.grid}>
            {group.screens.map((s) => (
              <li key={s.id} className={styles.card} data-screen-card>
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element -- the of-record PNG is served byte for byte */}
                  <img className={styles.still} src={s.src} width={s.width} height={s.height} alt={t(s.alt)} loading="lazy" decoding="async" />
                  <figcaption className={styles.caption}>
                    <span className={styles.title}>{t(s.title)}</span>
                    <span className={styles.text}>{t(s.caption)}</span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <ScreenReveal />
    </div>
  );
}
