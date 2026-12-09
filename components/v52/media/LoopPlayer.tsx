"use client";

import { useEffect } from "react";
import { chooseLoop, createPlayTokens, LOOP_IN_VIEW as IN_VIEW, playFailure } from "@/lib/v52/loop-choice";

/**
 * One per page. Finds every [data-loop] figure and plays the most visible one (at least half in view),
 * never overriding a visitor's pause or an explicit Play (which stands until Pause or the loop leaves view), never autoplaying under reduced motion, pausing everything while the
 * tab is hidden. The button always mirrors the video's real paused state. The videos ship with no <source>
 * (WebKit ignores preload="none" when sources are in the HTML); they are attached on a loop's first play, and
 * taken off again if that play is refused before the video ever played (WebKit would otherwise go on
 * downloading a clip nobody sees, e.g. under iOS Low Power Mode). The next play attaches them again.
 */
export function LoopPlayer() {
  useEffect(() => {
    const figures = Array.from(document.querySelectorAll<HTMLElement>("[data-loop]"));
    if (figures.length === 0) return;

    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ratios = new Map<HTMLElement, number>();
    const cleanups: Array<() => void> = [];
    const tokens = createPlayTokens<HTMLElement>();
    /** The loop the visitor last started; kept while any of it is in view and until they pause it. */
    let preferred: HTMLElement | null = null;
    /** Videos that have rendered frames at least once ("playing"); only these keep their sources after a refusal. */
    const played = new WeakSet<HTMLVideoElement>();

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
        goes back to Play. A video that never played is returned to empty (sources off, load()), so WebKit
        stops fetching it; a later play re-attaches them. */
    const settle = (fig: HTMLElement) => {
      const { video } = parts(fig);
      if (video && !video.paused) video.pause();
      if (video && !played.has(video) && video.querySelector("source")) {
        video.querySelectorAll("source").forEach((s) => s.remove());
        video.load();
      }
      sync(fig);
    };

    /** Adds the WebM then MP4 sources from the data attributes, once. No load(): that would abort a pending play. */
    const attachSources = (video: HTMLVideoElement) => {
      if (video.querySelector("source")) return;
      const { webm, mp4 } = video.dataset;
      for (const [src, type] of [
        [webm, 'video/webm; codecs="av01.0.04M.08"'],
        [mp4, "video/mp4"],
      ] as const) {
        if (!src) continue;
        const source = document.createElement("source");
        source.src = src;
        source.type = type;
        video.appendChild(source);
      }
    };

    const play = (fig: HTMLElement) => {
      const { video } = parts(fig);
      if (!video || !video.paused) return;
      try {
        attachSources(video);
        const token = tokens.next(fig);
        const p = video.play();
        if (p && typeof p.catch === "function") {
          p.catch((e: unknown) => {
            // A play that was since paused or replaced rejects with AbortError: it must not touch the newer state.
            const action = playFailure(e, tokens.isCurrent(fig, token));
            if (action === "sync") sync(fig);
            else if (action === "settle") settle(fig);
          });
        }
      } catch {
        settle(fig);
      }
    };
    const pause = (fig: HTMLElement) => {
      const { video } = parts(fig);
      tokens.next(fig);
      if (video && !video.paused) video.pause();
    };

    const choose = () => {
      const hidden = document.hidden || document.visibilityState === "hidden";
      const choice = chooseLoop({ figures, ratios, preferred, userPaused: (f) => f.hasAttribute("data-user-paused") });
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
