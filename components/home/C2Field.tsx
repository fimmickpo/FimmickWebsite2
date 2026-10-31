"use client";

import { useEffect, useRef } from "react";

/**
 * Static particle field for the C2 end frame (Elle v0.2.5.2).
 * Drawn once the webfonts are ready, then again when the stage is resized.
 * The film covers this canvas while it plays; the end frame is this field.
 */
export function C2Field() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let timer = 0;
    let frame = 0;

    const draw = () => {
      window.cancelAnimationFrame(frame);
      const stage = canvas.parentElement;
      if (!stage) return;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (W < 2 || H < 2) return;
      const mobile = W <= 600;
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      const g = canvas.getContext("2d");
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      const circle = stage.querySelector<HTMLElement>(".c2-circle");
      if (!circle) return;
      const stageBox = stage.getBoundingClientRect();
      const r = circle.getBoundingClientRect();
      const cx = r.left - stageBox.left + r.width / 2;
      const cy = r.top - stageBox.top + r.height / 2;
      const R = r.width / 2;

      let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const HARD = 24;
      const FADE = 50;
      const zones: DOMRect[] = [];
      const selector = ".site-header, .c2-rule, h1, .cine-hero__sub, .c2-disc, .c2-btn, .c2-scan, .c2-scroll, .c2-controls button";
      for (const el of stage.ownerDocument.querySelectorAll<HTMLElement>(selector)) {
        if (!stage.contains(el) && !el.classList.contains("site-header")) continue;
        if (!el.getClientRects().length) continue;
        if (el.matches(".c2-rule") && W >= 1366) continue;
        if (el.matches(".c2-btn, .c2-scan, .c2-scroll, .c2-controls button, .c2-rule, .site-header")) {
          const box = el.getBoundingClientRect();
          zones.push(new DOMRect(box.left - stageBox.left, box.top - stageBox.top, box.width, box.height));
        }
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const q of range.getClientRects()) {
            if (q.width > 0) zones.push(new DOMRect(q.left - stageBox.left, q.top - stageBox.top, q.width, q.height));
          }
        }
      }
      const edge = (x: number, y: number, sz: number) => {
        let nearest = Infinity;
        for (const q of zones) {
          const dx = Math.max(q.left - x, 0, x - q.right);
          const dy = Math.max(q.top - y, 0, y - q.bottom);
          nearest = Math.min(nearest, Math.hypot(dx, dy));
        }
        return nearest - sz * Math.SQRT1_2;
      };
      const hash = (i: number, j: number) => {
        const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      const smooth = (t: number) => t * t * (3 - 2 * t);
      const tone = (j: number) => (j < 3 ? "#F8A6D7" : j < 6 ? (j % 2 ? "#FFFFFF" : "#F8A6D7") : j < 11 ? "#FFFFFF" : j < 17 ? "#CFCFCD" : j < 24 ? "#6B6B6A" : "#424241");
      const rays = mobile ? 120 : 200;
      const M = mobile ? 26 : 34;
      const k = mobile ? 0.62 : 1;
      const paintFrom = (i0: number) => {
        if (!alive) return;
        const started = performance.now();
        for (let i = i0; i < rays; i++) {
          if (i > i0 && performance.now() - started > 12) {
            frame = window.requestAnimationFrame(() => paintFrom(i));
            return;
          }
          const a0 = (i / rays) * Math.PI * 2 + (rnd() - 0.5) * 0.012;
          const len = M * (0.45 + rnd() * 0.55);
          for (let j = 0; j < len; j++) {
            if (j > 2 && rnd() < 0.08 + j * 0.022) continue;
            const sz = Math.max(1.6, (7.2 - j * 0.2) * k);
            const d = R + 7.2 * k * Math.SQRT1_2 + 2 + (9 * j + 0.62 * j * j) * k;
            const a = a0 + 0.0045 * j * j * (mobile ? 0.8 : 1);
            const x = cx + Math.cos(a) * d;
            const y = cy + Math.sin(a) * d;
            if (!(x > -10 && x < W + 10 && y > -10 && y < H + 10)) continue;
            const gap = zones.length ? edge(x, y, sz) : HARD + FADE;
            if (gap < HARD) continue;
            if (gap < HARD + FADE && hash(i, j) > smooth((gap - HARD) / FADE)) continue;
            g.save();
            g.translate(x, y);
            g.rotate(a);
            g.fillStyle = tone(j);
            g.beginPath();
            g.roundRect(-sz / 2, -sz / 2, sz, sz, Math.max(0.5, sz * 0.26));
            g.fill();
            g.restore();
          }
        }
      };
      paintFrom(0);
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (alive) void document.fonts.ready.then(() => alive && draw());
      }, 60);
    };
    void document.fonts.ready.then(() => alive && draw());
    const observer = new ResizeObserver(schedule);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="c2-field" aria-hidden="true" />;
}
