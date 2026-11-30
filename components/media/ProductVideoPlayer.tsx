"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { zh, type Locale } from "@/lib/i18n";
import { track } from "@/lib/analytics";

type Media = { id: string; src: string; poster: string; posterSmall: string; width: number; height: number; durationSeconds: number };

/**
 * Click-to-play product video, same behaviour as the explainer (ExplainerPlayer): the <video> is in the
 * server HTML with preload="none", so only the poster loads until the visitor presses play; native
 * controls once playing; no audio. One MP4 source, the delivered file byte for byte (no WebM re-encode).
 * The subtitles are burned into the picture; the transcript sits beside the player.
 */
export function ProductVideoPlayer({ locale, media, title, transcriptHref }: { locale: Locale; media: Media; title: string; transcriptHref: string }) {
  const [state, setState] = useState<"poster" | "playing" | "error">("poster");
  // Until this component hydrates, the poster button has no handler, so a tap on it would be lost (a
  // slow phone, or a click as soon as the page shows). Before hydration the poster lets taps through to
  // the <video>, which keeps native controls; a film started that way reports "playing" on its first
  // timeupdate after hydration. false on the server and while hydrating, true after.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const started = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const en = locale === "en";
  const playing = state === "playing";
  return (
    <div className="player" style={{ aspectRatio: `${media.width} / ${media.height}` }}>
      <video
        ref={video}
        className="player__video"
        controls={playing || !hydrated}
        playsInline
        preload="none"
        poster={media.posterSmall}
        width={media.width}
        height={media.height}
        aria-label={title}
        aria-hidden={playing ? undefined : true}
        tabIndex={playing ? undefined : -1}
        onPlay={() => {
          if (started.current) return;
          started.current = true;
          track("video_started", { video: `product-${media.id}`, locale });
        }}
        onTimeUpdate={(e) => {
          if (state === "poster" && !e.currentTarget.paused) setState("playing");
        }}
        onEnded={() => track("video_completed", { video: `product-${media.id}`, locale })}
        onError={(e) => {
          if (e.target !== e.currentTarget) return;
          setState("error");
        }}
      >
        <source src={media.src} type="video/mp4" onError={() => setState("error")} />
      </video>
      {playing ? null : (
        <button
          type="button"
          className="player__poster"
          data-inert={hydrated ? undefined : ""}
          onClick={() => {
            setState("playing");
            video.current?.play().catch(() => {});
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- poster must render without the image optimiser */}
          <img src={media.poster} srcSet={`${media.posterSmall} 640w, ${media.poster} ${media.width}w`} sizes="(min-width: 1000px) 760px, 100vw" alt="" width={media.width} height={media.height} loading="lazy" decoding="async" />
          <span className="player__play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28">
              <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="player__meta">
            <span className="sr-only">{en ? "Play video" : zh("播放影片", locale)}: </span>
            {title} · {media.durationSeconds}s · {en ? "Chinese subtitles" : zh("中文字幕", locale)}
          </span>
        </button>
      )}
      {state === "error" ? (
        <p className="player__error" role="status">
          {en ? "The video could not be played in this browser." : zh("此瀏覽器未能播放影片。", locale)} <a href={transcriptHref}>{en ? "Read the transcript" : zh("閱讀文字稿", locale)}</a>
        </p>
      ) : null}
    </div>
  );
}

const noSubscribe = () => () => {};
