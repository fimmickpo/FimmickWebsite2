"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./Demo.module.css";

const noop = () => () => {};

export type DemoLabels = { sample: string; play: string; pause: string; steps: string; note: string };

/**
 * Steps through a product's sample screens (rendered on the server, one per step). The page opens on the
 * last step, the finished result, so it reads complete without JavaScript, in a thumbnail, or with reduced
 * motion. With motion allowed, it plays once it scrolls into view and loops; Pause stops it, and choosing
 * a step shows that step. The step list is the transcript.
 */
export function DemoPlayer({ title, screens, captions, labels, interval = 2800 }: { title: string; screens: ReactNode[]; captions: string[]; labels: DemoLabels; interval?: number }) {
  const last = screens.length - 1;
  const [step, setStep] = useState(last);
  const [playing, setPlaying] = useState(false);
  // The Play button only works with JavaScript, so it appears once the page has hydrated.
  const canPlay = useSyncExternalStore(noop, () => true, () => false);
  const root = useRef<HTMLElement>(null);

  // Start playing (from step 1) the first time the demo is on screen, unless the visitor prefers less motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setStep(0);
        setPlaying(true);
        io.disconnect();
      }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => setStep((s) => (s >= last ? 0 : s + 1)), step === last ? interval * 1.6 : interval);
    return () => window.clearTimeout(id);
  }, [playing, step, last, interval]);

  return (
    <figure className={styles.demo} ref={root} aria-label={title}>
      <div className={styles.frame}>
        <div className={styles.bar} aria-hidden="true">
          <span className={styles.dots}><i /><i /><i /></span>
          <span className={styles.barTitle}>{title}</span>
          <span className={styles.badge}>{labels.sample}</span>
        </div>
        <div className={styles.stage}>
          {screens.map((screen, i) => (
            <div key={i} className={styles.screen} hidden={i !== step} aria-hidden={i !== step}>
              {screen}
            </div>
          ))}
        </div>
      </div>
      <figcaption className={styles.caption}>
        <ol className={styles.steps} aria-label={labels.steps}>
          {captions.map((caption, i) => (
            <li key={i}>
              <button type="button" className={styles.step} aria-current={i === step ? "step" : undefined} onClick={() => { setPlaying(false); setStep(i); }}>
                <span className={styles.stepNum} aria-hidden="true">{i + 1}</span>
                <span>{caption}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.foot}>
          {canPlay ? (
            <button type="button" className={styles.toggle} onClick={() => { if (!playing && step === last) setStep(0); setPlaying((p) => !p); }} aria-pressed={playing}>
              {playing ? labels.pause : labels.play}
            </button>
          ) : null}
          <p className={styles.note}>{labels.note}</p>
        </div>
      </figcaption>
    </figure>
  );
}
