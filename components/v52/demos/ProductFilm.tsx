import { t, zh, type Locale } from "@/lib/i18n";
import { explainerVideo } from "@/content/resources";
import { explainerFilm, explainerMedia, explainerScenes } from "@/content/media";
import { ExplainerPlayer } from "@/components/media/ExplainerPlayer";
import { JsonLd } from "@/components/JsonLd";
import { canonicalOrigin } from "@/lib/env";
import styles from "./Demo.module.css";

const stamp = (s: number) => `0:${String(s).padStart(2, "0")}`;

/**
 * The FIMMICK AI Platform explainer film (the same film as /resources/videos) on the platform's product
 * page: click to play (no video bytes before that), captions in the page language, no audio, the
 * "illustrative workflow, sample data" notice and the full transcript beside it, plus its VideoObject.
 */
export function ProductFilm({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const title = t(explainerVideo.title, locale);
  return (
    <figure className={styles.film}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: title,
          description: t(explainerVideo.summary, locale),
          thumbnailUrl: `${canonicalOrigin}${explainerMedia.poster[explainerFilm(locale)]}`,
          uploadDate: explainerVideo.published,
          duration: `PT${explainerMedia.durationSeconds}S`,
          contentUrl: `${canonicalOrigin}${explainerMedia.sources[en ? "en" : "zh-hant"].mp4}`,
          inLanguage: en ? "en" : locale === "zh-hans" ? "zh-Hans" : "zh-Hant-HK",
        }}
      />
      <ExplainerPlayer locale={locale} media={explainerMedia} title={title} transcriptHref="#film-transcript" />
      <figcaption className={styles.filmCaption}>
        <p className={styles.filmTitle}>{title}</p>
        <p className={styles.note}>
          {t(explainerVideo.mode, locale)}{en ? " " : ""}{explainerMedia.durationSeconds}s · {en ? "No audio. Captions: English, Traditional Chinese, Simplified Chinese." : zh("沒有音軌。字幕：英文、繁體中文、簡體中文。", locale)}
        </p>
        <details className={styles.transcript} id="film-transcript">
          <summary>{en ? "Transcript" : zh("文字稿", locale)}</summary>
          <ol>
            {explainerScenes.map((s) => (
              <li key={s.start}>
                <time>{stamp(s.start)}</time>
                <span><b>{t(s.title, locale)}</b> {t(s.caption, locale)}</span>
              </li>
            ))}
          </ol>
        </details>
      </figcaption>
    </figure>
  );
}
