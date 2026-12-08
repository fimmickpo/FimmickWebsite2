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
  caption: (p: string) => `${p}：1 分鐘示範的片段。`,
};

function strings(locale: Locale, product: string, subtitled: boolean) {
  if (locale === "en") {
    return {
      play: "Play",
      pause: "Pause",
      labelPlay: `Play the ${product} clip`,
      labelPause: `Pause the ${product} clip`,
      caption: `${product}: a short clip from the 1-minute demo.${subtitled ? " Subtitles in Traditional Chinese." : ""}`,
    };
  }
  const t = locale === "zh-hans" ? toHans : (s: string) => s;
  return {
    play: t(HANT.play),
    pause: t(HANT.pause),
    labelPlay: t(HANT.labelPlay(product)),
    labelPause: t(HANT.labelPause(product)),
    caption: t(HANT.caption(product)),
  };
}

/**
 * A silent, poster-first product loop. The server renders only the poster, the (empty-preload) video and
 * the button; LoopPlayer, once per page, plays the most visible loop and keeps the button in step.
 * The video and poster sit in a box with the clip's own aspect ratio so nothing shifts when it loads.
 */
export function ProductLoop({ id, locale, priority = false }: { id: ProductVideoKey; locale: Locale; priority?: boolean }) {
  if (!hasLoop(id)) return null;
  const loop = PRODUCT_LOOPS[id];
  if (!loop) return null;
  const product = PRODUCT_VIDEOS[id].product;
  const s = strings(locale, product, loop.subtitled);
  return (
    <figure className="vl-loop" data-loop={id}>
      <div style={{ position: "relative", aspectRatio: `${loop.width} / ${loop.height}` }}>
        <video className="vl-loop__video" muted playsInline loop preload="none" aria-hidden="true">
          <source src={loop.webm} type="video/webm" />
          <source src={loop.mp4} type="video/mp4" />
        </video>
        {/* The poster: decorative (the caption describes the clip and the video is hidden from assistive tech).
            The video has no poster attribute of its own, so the image is fetched once. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="vl-loop__poster"
          src={loop.poster}
          srcSet={`${loop.posterSmall} 640w, ${loop.poster} ${loop.width}w`}
          sizes={`(max-width: 960px) 100vw, ${loop.width}px`}
          alt=""
          width={loop.width}
          height={loop.height}
          {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
          decoding="async"
        />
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
      <figcaption className="vl-loop__caption">{s.caption}</figcaption>
    </figure>
  );
}
