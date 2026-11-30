import { t, zh, type Locale } from "@/lib/i18n";
import { PRODUCT_VIDEOS, PRODUCT_VIDEOS_DATE, hasProductVideo } from "@/content/product-videos";
import { ProductVideoPlayer } from "@/components/media/ProductVideoPlayer";
import { JsonLd } from "@/components/JsonLd";
import { canonicalOrigin } from "@/lib/env";
import styles from "./Demo.module.css";

const stamp = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;

/**
 * A product's delivered 60-second video (content/product-videos.ts): click to play, its note, and the
 * transcript in Traditional Chinese (the subtitles burned into the picture), plus its VideoObject.
 */
export function ProductVideo({ id, locale }: { id: string; locale: Locale }) {
  if (!hasProductVideo(id)) return null;
  const v = PRODUCT_VIDEOS[id];
  const en = locale === "en";
  const title = t(v.title, locale);
  const transcriptId = `video-transcript-${v.id}`;
  return (
    <figure className={styles.film} data-product-video={v.id}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: title,
          description: t(v.note, locale),
          thumbnailUrl: `${canonicalOrigin}${v.poster}`,
          uploadDate: PRODUCT_VIDEOS_DATE,
          duration: `PT${v.durationSeconds}S`,
          contentUrl: `${canonicalOrigin}${v.src}`,
          inLanguage: "zh-Hant-HK",
        }}
      />
      {/* Only what the player needs crosses to the client: the copy (title, note, transcript) is rendered
          here on the server, in the page language, and never ships in the client payload. */}
      <ProductVideoPlayer
        locale={locale}
        media={{ id: v.id, src: v.src, poster: v.poster, posterSmall: v.posterSmall, width: v.width, height: v.height, durationSeconds: v.durationSeconds }}
        title={title}
        transcriptHref={`#${transcriptId}`}
      />
      <figcaption className={styles.filmCaption}>
        <p className={styles.filmTitle}>{title}</p>
        <p className={styles.note}>
          {t(v.note, locale)}{en ? " " : ""}{v.durationSeconds}s · {en ? "No audio. Subtitles in Traditional Chinese, in the picture." : zh("沒有音軌。畫面附繁體中文字幕。", locale)}
        </p>
        <details className={styles.transcript} id={transcriptId}>
          <summary>{en ? "Transcript (Traditional Chinese)" : locale === "zh-hans" ? "文字稿（繁体中文）" : "文字稿"}</summary>
          <ol lang="zh-Hant-HK">
            {v.scenes.map((s) => (
              <li key={s.start}>
                <time>{stamp(s.start)}</time>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        </details>
      </figcaption>
    </figure>
  );
}
