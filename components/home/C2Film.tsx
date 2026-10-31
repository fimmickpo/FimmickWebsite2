"use client";

import { useEffect, useRef, useState } from "react";

/** One string, shared by the load-time check. Daphne §8.11 #2 + #2b (v0.3.11). */
export const HERO_NO_FILM_MQ = "(max-height: 743.98px), (min-width: 601px) and (max-width: 1259.98px)";
const PLAYED_KEY = "fimmick:hero-film:v1";

const DESKTOP_FILM = "/hero/c2-movie-1440x900.mp4";
const MOBILE_FILM = "/hero/c2-movie-390x844.mp4";

type Phase = "pending" | "static" | "playing" | "ended";

type Labels = {
  pause: string;
  play: string;
  skip: string;
  controls: string;
};

/**
 * Plays Vera's exported film over the static end frame, or leaves the end frame alone.
 * The no-film query is read once, on mount. A match never reads or writes the played key.
 * Reduced motion shows the end frame and does write the key (§8.11 C3).
 */
export function C2Film({ labels }: { labels: Labels }) {
  const [phase, setPhase] = useState<Phase>("pending");
  const [src, setSrc] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const userPaused = useRef(false);
  const phaseRef = useRef<Phase>("pending");

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      try {
        localStorage.setItem(PLAYED_KEY, "played");
      } catch {
        /* storage blocked: still stay on the end frame */
      }
      setPhase("static");
      return;
    }
    // Evaluated once. A later resize does not start a film that was skipped here.
    if (window.matchMedia(HERO_NO_FILM_MQ).matches) {
      setPhase("static");
      return;
    }
    try {
      if (localStorage.getItem(PLAYED_KEY)) {
        setPhase("static");
        return;
      }
      localStorage.setItem(PLAYED_KEY, "played");
    } catch {
      setPhase("static");
      return;
    }
    setSrc(window.innerWidth <= 600 ? MOBILE_FILM : DESKTOP_FILM);
    setPhase("playing");
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const video = videoRef.current;
    const stage = rootRef.current?.closest(".c2-stage");
    if (!video || !stage) return;
    const startWidth = window.innerWidth;
    const startOrientation = window.screen.orientation?.type ?? "";
    let resizeTimer = 0;
    let hiddenAt = 0;
    let cancelled = false;

    const finish = () => {
      if (cancelled || phaseRef.current !== "playing") return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && rootRef.current?.contains(active)) {
        const hero = stage.closest("section");
        if (hero instanceof HTMLElement) hero.focus();
      }
      video.pause();
      setPhase("ended");
    };

    const resume = () => {
      if (userPaused.current || phaseRef.current !== "playing") return;
      void video.play().catch(() => finish());
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onReduced = () => {
      if (reduced.matches) finish();
    };
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const orientation = window.screen.orientation?.type ?? "";
        if (window.innerWidth !== startWidth || orientation !== startOrientation) finish();
      }, 150);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        video.pause();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > 30_000) {
        finish();
        return;
      }
      hiddenAt = 0;
      resume();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.intersectionRatio < 0.25) video.pause();
        else resume();
      },
      { threshold: [0, 0.25] },
    );

    const paint = () => {
      const canvas = frameRef.current;
      if (!canvas || video.readyState < 2) return;
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      if (W < 2 || H < 2) return;
      const dprCap = Math.min(window.devicePixelRatio || 1, W <= 600 ? 1.5 : 2);
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      // The export is 1×. A larger buffer only upscales it, and that paint was long enough
      // to push the header's 150ms hover timer past a waiting pointer.
      const dpr = vw && vh ? Math.min(dprCap, vw / W, vh / H) : dprCap;
      const bw = Math.max(1, Math.round(W * dpr));
      const bh = Math.max(1, Math.round(H * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      const g = canvas.getContext("2d");
      if (!g || !vw || !vh) return;
      const scale = Math.max(bw / vw, bh / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(video, (bw - dw) / 2, (bh - dh) / 2, dw, dh);
    };
    let raf = 0;
    let frameHandle = 0;
    const videoFrame = video as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
      cancelVideoFrameCallback?: (handle: number) => void;
    };
    const stopLoop = () => {
      window.cancelAnimationFrame(raf);
      videoFrame.cancelVideoFrameCallback?.(frameHandle);
    };
    // Area of the stage inside the viewport. The observer pauses below a quarter, but its
    // callback can sit behind this loop, so the loop applies the same rule itself.
    const shown = () => {
      const box = stage.getBoundingClientRect();
      if (box.height <= 0) return 1;
      const visible = Math.max(0, Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0));
      return visible / box.height;
    };
    const loop = () => {
      if (shown() < 0.25) {
        video.pause();
        return;
      }
      paint();
      if (video.paused || video.ended || phaseRef.current !== "playing") return;
      if (typeof videoFrame.requestVideoFrameCallback === "function") frameHandle = videoFrame.requestVideoFrameCallback(loop);
      else raf = window.requestAnimationFrame(loop);
    };
    const begin = () => {
      if (cancelled || phaseRef.current !== "playing") return;
      if (document.visibilityState === "hidden") {
        document.addEventListener("visibilitychange", function wait() {
          if (document.visibilityState !== "hidden") {
            document.removeEventListener("visibilitychange", wait);
            begin();
          }
        });
        return;
      }
      void video.play().catch(() => finish());
    };
    const onPlay = () => {
      stopLoop();
      loop();
    };
    const afterLcp = (cb: () => void) => {
      let fired = false;
      const go = () => {
        if (fired) return;
        fired = true;
        cb();
      };
      const idle = () => {
        const host = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
        if (typeof host.requestIdleCallback === "function") host.requestIdleCallback(go, { timeout: 1000 });
        else host.setTimeout(go, 200);
      };
      let lcp = false;
      try {
        lcp = PerformanceObserver.supportedEntryTypes.includes("largest-contentful-paint");
      } catch {
        lcp = false;
      }
      if (lcp) {
        const observerLcp = new PerformanceObserver(() => idle());
        observerLcp.observe({ type: "largest-contentful-paint", buffered: true });
      } else if (document.readyState === "complete") idle();
      else window.addEventListener("load", idle, { once: true });
      window.setTimeout(go, Math.max(0, 4000 - performance.now()));
    };
    afterLcp(begin);

    reduced.addEventListener("change", onReduced);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    observer.observe(stage);
    video.addEventListener("ended", finish);
    video.addEventListener("play", onPlay);
    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      stopLoop();
      reduced.removeEventListener("change", onReduced);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
      video.removeEventListener("ended", finish);
      video.removeEventListener("play", onPlay);
    };
  }, [phase]);

  const playing = phase === "playing";

  return (
    <div ref={rootRef} className="c2-film" data-c2-film={phase}>
      {playing && src ? (
        <>
          <video ref={videoRef} className="c2-film__video" src={src} muted playsInline preload="auto" aria-hidden="true" />
          <canvas ref={frameRef} className="c2-film__frame" aria-hidden="true" />
        </>
      ) : null}
      {playing ? (
        <div className="c2-controls" role="group" aria-label={labels.controls}>
          <button
            type="button"
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              if (video.paused) {
                userPaused.current = false;
                setPaused(false);
                void video.play();
              } else {
                userPaused.current = true;
                setPaused(true);
                video.pause();
              }
            }}
          >
            {paused ? labels.play : labels.pause}
          </button>
          <button
            type="button"
            onClick={() => {
              const video = videoRef.current;
              const stage = rootRef.current?.closest("section");
              if (stage instanceof HTMLElement) stage.focus();
              if (video) video.pause();
              setPhase("ended");
            }}
          >
            {labels.skip}
          </button>
        </div>
      ) : null}
    </div>
  );
}
