import { hasLoop, PRODUCT_LOOPS } from "@/content/product-loops";
import { PRODUCT_VIDEOS, type ProductVideoKey } from "@/content/product-videos";
import { toHans } from "@/lib/hans";
import type { Locale } from "@/lib/i18n";

/** Traditional copy; zh-hans is derived with toHans, as on the other v52 screens. */
const HANT = {
  play: "播放",
  pause: "暫停",
  labelPlay: (p: string) => `播放 ${p} 片段`,
  labelPause: (p: string) => `暫停 ${p} 片段`,
  caption: (p: string, subtitled: boolean) => `${p}：簡短產品片段${subtitled ? "，畫面附繁體中文字幕" : ""}。`,
};

function strings(locale: Locale, product: string, subtitled: boolean) {
  if (locale === "en") {
    return {
      play: "Play",
      pause: "Pause",
      labelPlay: `Play the ${product} clip`,
      labelPause: `Pause the ${product} clip`,
      caption: `${product}: a short product clip.${subtitled ? " On-screen subtitles are in Traditional Chinese." : ""}`,
    };
  }
  const t = locale === "zh-hans" ? toHans : (s: string) => s;
  return {
    play: t(HANT.play),
    pause: t(HANT.pause),
    labelPlay: t(HANT.labelPlay(product)),
    labelPause: t(HANT.labelPause(product)),
    caption: t(HANT.caption(product, subtitled)),
  };
}

/**
 * A silent, poster-first product loop. The server renders only the poster, a source-less video (its files are
 * named in data-webm / data-mp4) and the button. LoopPlayer attaches the <source> elements on first play:
 * WebKit ignores preload="none" when sources are in the HTML and fetches every loop at load, so a loop
 * that is never played (reduced motion, never in view, no JS) must carry none. LoopPlayer, once per page,
 * plays the most visible loop and keeps the button in step.
 * The video and poster sit in a box with the clip's own aspect ratio so nothing shifts when it loads.
 */
/** The posters are 640 and 1280 px wide (scripts/media/cut-product-loops.mjs); the video is 960. */
const POSTER_SMALL_W = 640;
const POSTER_LARGE_W = 1280;
/** For a loop in a narrow slot (the home catalogue cards, a third of the row from 1024 px). */
export const CATALOG_LOOP_SIZES = "(min-width: 1024px) 33vw, 100vw";

export function ProductLoop({ id, locale, priority = false, sizes }: { id: ProductVideoKey; locale: Locale; priority?: boolean; sizes?: string }) {
  if (!hasLoop(id)) return null;
  const loop = PRODUCT_LOOPS[id];
  if (!loop) return null;
  const product = PRODUCT_VIDEOS[id].product;
  const s = strings(locale, product, loop.subtitled);
  return (
    <figure className="vl-loop" data-loop={id}>
      <div style={{ position: "relative", aspectRatio: `${loop.width} / ${loop.height}` }}>
        <video className="vl-loop__video" muted playsInline loop preload="none" aria-hidden="true" data-webm={loop.webm} data-mp4={loop.mp4} />
        {/* The poster: decorative (the caption describes the clip and the video is hidden from assistive tech).
            The video has no poster attribute of its own, so the image is fetched once. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="vl-loop__poster"
          src={loop.poster}
          srcSet={`${loop.posterSmall} ${POSTER_SMALL_W}w, ${loop.poster} ${POSTER_LARGE_W}w`}
          sizes={sizes ?? `(max-width: ${loop.width}px) 100vw, ${loop.width}px`}
          alt=""
          width={loop.width}
          height={loop.height}
          {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
          decoding="async"
        />
      </div>
      <div className="vl-loop__foot">
        <figcaption className="vl-loop__caption">{s.caption}</figcaption>
        <button
          type="button"
          className="vl-loop__btn"
          aria-label={s.labelPlay}
          data-text-play={s.play}
          data-text-pause={s.pause}
          data-label-play={s.labelPlay}
          data-label-pause={s.labelPause}
        >
          {s.play}
        </button>
      </div>
    </figure>
  );
}
