"use client";

import { useEffect } from "react";
import {
  chooseLoop,
  createPlayTokens,
  fallbackSource,
  LOOP_AV1_DECODING,
  LOOP_IN_VIEW as IN_VIEW,
  LOOP_MP4_TYPE,
  LOOP_WEBM_TYPE,
  loopSourceKind,
  playFailure,
  shouldEmptyAfterFailure,
} from "@/lib/v52/loop-choice";

type Av1Answer = { supported: boolean; smooth: boolean };
/** The browser's answer for the loops' AV1 WebM, asked once per page and kept for players mounted later. */
let av1Answer: Av1Answer | null = null;
let av1Query: Promise<Av1Answer | null> | null = null;

/** Asks navigator.mediaCapabilities once; with no API (or a failed query) the answer stays null, i.e. MP4. */
function queryAv1(): Promise<Av1Answer | null> {
  if (av1Query) return av1Query;
  const caps = typeof navigator !== "undefined" ? navigator.mediaCapabilities : undefined;
  try {
    av1Query =
      caps && typeof caps.decodingInfo === "function"
        ? caps.decodingInfo(LOOP_AV1_DECODING).then(
            (r) => (av1Answer = { supported: r.supported, smooth: r.smooth }),
            () => null,
          )
        : Promise.resolve(null);
  } catch {
    av1Query = Promise.resolve(null);
  }
  return av1Query;
}

/**
 * One per page. Finds every [data-loop] figure and plays the most visible one (at least half in view),
 * never overriding a visitor's pause or an explicit Play (which stands until Pause or the loop leaves view), never autoplaying under reduced motion, pausing everything while the
 * tab is hidden. The button always mirrors the video's real paused state. The videos ship with no <source>
 * (WebKit ignores preload="none" when sources are in the HTML); one source is attached on a loop's first play:
 * the AV1 WebM where mediaCapabilities says it decodes smoothly, else the MP4 (so no engine fetches a clip it
 * then abandons). It is taken off again if that play is refused before the video ever played (WebKit would
 * otherwise go on downloading a clip nobody sees, e.g. under iOS Low Power Mode). The next play attaches it again.
 * If the source fails (a decoder that refuses it, a 404), the other file is tried once; if that fails too, the
 * loop stays paused on its poster with the button on Play.
 */
export function LoopPlayer() {
  useEffect(() => {
    const figures = Array.from(document.querySelectorAll<HTMLElement>("[data-loop]"));
    if (figures.length === 0) return;

    // A loop already in view at mount may play before this answer arrives and so takes the MP4: intended.
    void queryAv1();
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ratios = new Map<HTMLElement, number>();
    const cleanups: Array<() => void> = [];
    const tokens = createPlayTokens<HTMLElement>();
    /** The loop the visitor last started; kept while any of it is in view and until they pause it. */
    let preferred: HTMLElement | null = null;
    /** Videos that have rendered frames at least once ("playing"); only these keep their sources after a refusal. */
    const played = new WeakSet<HTMLVideoElement>();
    /** Videos that already swapped a failed source for the other file (once only). */
    const swapped = new WeakSet<HTMLVideoElement>();
    /** Videos whose files both failed: left paused on the poster and not started again. */
    const broken = new WeakSet<HTMLVideoElement>();
    /** The file each video last used (its first choice, or the one it swapped to), so a re-attach after a
        refusal never brings back a file that already failed. */
    const kinds = new WeakMap<HTMLVideoElement, "webm" | "mp4">();
    const isBroken = (fig: HTMLElement) => {
      const { video } = parts(fig);
      return !!video && broken.has(video);
    };

    const parts = (fig: HTMLElement) => ({
      video: fig.querySelector<HTMLVideoElement>("video"),
      btn: fig.querySelector<HTMLButtonElement>(".vl-loop__btn"),
      poster: fig.querySelector<HTMLElement>(".vl-loop__poster"),
    });

    /** Mirrors the real paused state into the button's text and label (they carry the state; no aria-pressed). */
    const sync = (fig: HTMLElement) => {
      const { video, btn } = parts(fig);
      if (!video || !btn) return;
      const playing = !video.paused;
      btn.setAttribute("aria-label", (playing ? btn.dataset.labelPause : btn.dataset.labelPlay) ?? "");
      btn.textContent = (playing ? btn.dataset.textPause : btn.dataset.textPlay) ?? "";
    };
    /** Hides the poster only once frames are actually rendering ("playing", not "play"), so there is no blank
        frame. Once hidden it stays hidden: a paused video shows its current frame. */
    const hidePoster = (fig: HTMLElement) => {
      const { poster } = parts(fig);
      if (poster) poster.style.visibility = "hidden";
    };

    /** After a refused or failed play: a video left unpaused (e.g. a failed source) is paused, so the button
        goes back to Play. A refused video that never played is returned to empty (source off, load()), so
        WebKit stops fetching it; a later play re-attaches one. A source that genuinely failed stays, so it is
        not fetched again on every later play. */
    const settle = (fig: HTMLElement, error: unknown) => {
      const { video } = parts(fig);
      if (video && !video.paused) video.pause();
      if (video && shouldEmptyAfterFailure(error, played.has(video)) && video.querySelector("source")) {
        video.querySelectorAll("source").forEach((s) => s.remove());
        video.load();
      }
      sync(fig);
    };

    /** Appends the `kind` file from the data attributes as the video's source, watching it for failure. */
    const appendSource = (fig: HTMLElement, video: HTMLVideoElement, kind: "webm" | "mp4") => {
      const src = video.dataset[kind];
      if (!src) return;
      const source = document.createElement("source");
      source.src = src;
      source.type = kind === "webm" ? LOOP_WEBM_TYPE : LOOP_MP4_TYPE;
      source.addEventListener("error", () => onSourceError(fig, video, source, kind), { once: true });
      kinds.set(video, kind);
      video.appendChild(source);
    };

    /** The source failed: swap once to the other file (playing on if a play was wanted), else stop for good. */
    const onSourceError = (fig: HTMLElement, video: HTMLVideoElement, source: HTMLSourceElement, kind: "webm" | "mp4") => {
      if (source.parentNode !== video) return; // already taken off (a refused play emptied the video)
      const next = fallbackSource(kind, swapped.has(video), video.dataset);
      if (next) {
        const wanted = !video.paused;
        swapped.add(video);
        source.remove();
        appendSource(fig, video, next);
        video.load(); // rejects the pending play (AbortError); the play below retires its token first
        if (wanted) play(fig);
        else sync(fig);
        return;
      }
      // Both files failed. The source stays (nothing is fetched again) and the loop stays on its poster.
      broken.add(video);
      tokens.next(fig);
      if (!video.paused) video.pause();
      sync(fig);
      // It gives up the autoplay slot now, not at the next intersection update: another loop in view may play.
      choose();
    };

    /** Adds the one chosen source (WebM or MP4, from the data attributes), once. No load(): that would abort a
        pending play. With no answer yet from mediaCapabilities the MP4 is chosen; if a clip lacks the chosen
        file, the other one is used; a video that already used a file (or swapped to one) keeps it. */
    const attachSources = (fig: HTMLElement, video: HTMLVideoElement) => {
      if (video.querySelector("source")) return;
      const kind = loopSourceKind(av1Answer, kinds.get(video), video.dataset);
      if (kind) appendSource(fig, video, kind);
    };

    const play = (fig: HTMLElement) => {
      const { video } = parts(fig);
      if (!video || !video.paused) return;
      if (broken.has(video)) return sync(fig);
      try {
        attachSources(fig, video);
        const token = tokens.next(fig);
        const p = video.play();
        if (p && typeof p.catch === "function") {
          p.catch((e: unknown) => {
            // A play that was since paused or replaced rejects with AbortError: it must not touch the newer state.
            const action = playFailure(e, tokens.isCurrent(fig, token));
            if (action === "sync") sync(fig);
            else if (action === "settle") settle(fig, e);
          });
        }
      } catch (e) {
        settle(fig, e);
      }
    };
    const pause = (fig: HTMLElement) => {
      const { video } = parts(fig);
      tokens.next(fig);
      if (video && !video.paused) video.pause();
    };

    const choose = () => {
      const hidden = document.hidden || document.visibilityState === "hidden";
      const choice = chooseLoop({ figures, ratios, preferred, userPaused: (f) => f.hasAttribute("data-user-paused"), unavailable: isBroken });
      preferred = choice.preferred;
      const best = choice.best;
      for (const fig of figures) {
        if (hidden) pause(fig);
        else if (fig === best && !reduced) play(fig);
        // Under reduced motion nothing is started for the visitor; a loop they started plays until it leaves view.
        else if (!reduced || fig !== best) pause(fig);
      }
    };

    for (const fig of figures) {
      const { video, btn } = parts(fig);
      if (!video || !btn) continue;
      const onClick = () => {
        // A loop whose files both failed cannot play: its Play press leaves the other loops alone.
        if (broken.has(video)) return sync(fig);
        if (video.paused) {
          fig.removeAttribute("data-user-paused");
          preferred = fig;
          for (const other of figures) if (other !== fig) pause(other);
          play(fig);
        } else {
          fig.setAttribute("data-user-paused", "");
          if (preferred === fig) preferred = null;
          pause(fig);
        }
        sync(fig);
      };
      const onState = () => sync(fig);
      const onPlaying = () => {
        played.add(video);
        hidePoster(fig);
        sync(fig);
      };
      btn.addEventListener("click", onClick);
      for (const ev of ["play", "pause"]) video.addEventListener(ev, onState);
      video.addEventListener("playing", onPlaying);
      cleanups.push(() => {
        btn.removeEventListener("click", onClick);
        for (const ev of ["play", "pause"]) video.removeEventListener(ev, onState);
        video.removeEventListener("playing", onPlaying);
      });
      sync(fig);
    }

    if (typeof IntersectionObserver === "function") {
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) ratios.set(e.target as HTMLElement, e.isIntersecting ? e.intersectionRatio : 0);
          choose();
        },
        { threshold: [0, 0.25, IN_VIEW, 0.75, 1] },
      );
      figures.forEach((f) => io.observe(f));
      cleanups.push(() => io.disconnect());
    }

    document.addEventListener("visibilitychange", choose);
    cleanups.push(() => document.removeEventListener("visibilitychange", choose));

    return () => {
      cleanups.forEach((c) => c());
      figures.forEach(pause);
    };
  }, []);

  return null;
}
