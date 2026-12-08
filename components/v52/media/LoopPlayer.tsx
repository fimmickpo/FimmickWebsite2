"use client";

import { useEffect } from "react";

const IN_VIEW = 0.5;

/**
 * One per page. Finds every [data-loop] figure and plays the most visible one (at least half in view),
 * never overriding a visitor's pause, never autoplaying under reduced motion, pausing everything while the
 * tab is hidden. The button always mirrors the video's real paused state.
 */
export function LoopPlayer() {
  useEffect(() => {
    const figures = Array.from(document.querySelectorAll<HTMLElement>("[data-loop]"));
    if (figures.length === 0) return;

    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ratios = new Map<HTMLElement, number>();
    const cleanups: Array<() => void> = [];
    /** The loop the visitor last started; favoured while it stays at least half in view. */
    let preferred: HTMLElement | null = null;

    const parts = (fig: HTMLElement) => ({
      video: fig.querySelector<HTMLVideoElement>("video"),
      btn: fig.querySelector<HTMLButtonElement>(".vl-loop__btn"),
      poster: fig.querySelector<HTMLElement>(".vl-loop__poster"),
    });

    /** Mirrors the real paused state into the button; hides the poster once the video has actually played. */
    const sync = (fig: HTMLElement) => {
      const { video, btn, poster } = parts(fig);
      if (!video || !btn) return;
      const playing = !video.paused;
      btn.setAttribute("aria-pressed", String(playing));
      btn.setAttribute("aria-label", (playing ? btn.dataset.labelPause : btn.dataset.labelPlay) ?? "");
      btn.textContent = (playing ? btn.dataset.textPause : btn.dataset.textPlay) ?? "";
      if (playing && poster) poster.style.visibility = "hidden";
    };

    const play = (fig: HTMLElement) => {
      const { video } = parts(fig);
      if (!video || !video.paused) return;
      try {
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => sync(fig));
      } catch {
        sync(fig);
      }
    };
    const pause = (fig: HTMLElement) => {
      const { video } = parts(fig);
      if (video && !video.paused) video.pause();
    };

    const choose = () => {
      const hidden = document.hidden || document.visibilityState === "hidden";
      let best: HTMLElement | null = null;
      let bestRatio = 0;
      if (preferred && (ratios.get(preferred) ?? 0) < IN_VIEW) preferred = null;
      if (preferred && !preferred.hasAttribute("data-user-paused")) {
        best = preferred;
        bestRatio = ratios.get(preferred) ?? 0;
      }
      for (const fig of figures) {
        if (best === preferred && preferred) break;
        const r = ratios.get(fig) ?? 0;
        if (r >= IN_VIEW && r > bestRatio && !fig.hasAttribute("data-user-paused")) {
          best = fig;
          bestRatio = r;
        }
      }
      for (const fig of figures) {
        if (hidden) pause(fig);
        else if (fig === best && !reduced) play(fig);
        // Under reduced motion nothing is started for the visitor, but a loop they started stops when it leaves view.
        else if (!reduced || (ratios.get(fig) ?? 0) < IN_VIEW) pause(fig);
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
      btn.addEventListener("click", onClick);
      for (const ev of ["play", "playing", "pause"]) video.addEventListener(ev, onState);
      cleanups.push(() => {
        btn.removeEventListener("click", onClick);
        for (const ev of ["play", "playing", "pause"]) video.removeEventListener(ev, onState);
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
