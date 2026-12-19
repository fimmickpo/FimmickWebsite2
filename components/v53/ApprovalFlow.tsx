"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const COPY: Record<Locale, { title: string; prepare: string; gate: string; decide: string; note: string }> = {
  en: {
    title: "How a suggestion moves",
    prepare: "01 · PREPARE",
    gate: "02 · GATE",
    decide: "03 · DECIDE",
    note: "AI prepares. Your team decides.",
  },
  "zh-hant": {
    title: "建議如何推進",
    prepare: "01 · PREPARE",
    gate: "02 · GATE",
    decide: "03 · DECIDE",
    note: "AI 負責準備，決定權在您的團隊。",
  },
  "zh-hans": {
    title: "建议如何推进",
    prepare: "01 · PREPARE",
    gate: "02 · GATE",
    decide: "03 · DECIDE",
    note: "AI 负责准备，决定权在您的团队。",
  },
};

export function ApprovalFlow({ locale, steps }: { locale: Locale; steps: string[] }) {
  const copy = COPY[locale];
  const phases = [copy.prepare, copy.gate, copy.decide];
  const [phase, setPhase] = useState(0);
  const detailFor = (index: number) => {
    const pick = index === 0 ? 0 : index === 1 ? Math.min(1, Math.max(steps.length - 1, 0)) : Math.max(steps.length - 1, 0);
    return steps[pick] ?? copy.note;
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || steps.length === 0) return;
    const id = window.setInterval(() => setPhase((n) => (n + 1) % 3), 2800);
    return () => window.clearInterval(id);
  }, [steps.length]);

  return (
    <section className="prod-sec v53-flow" id="p-flow" aria-labelledby="p-flow-title">
      <div className="container">
        <h2 id="p-flow-title">{copy.title}</h2>
        <p className="v53-flow-note">{copy.note}</p>
        <ol className="v53-flow-steps">
          {phases.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                className={i === phase ? "v53-flow-btn is-active" : "v53-flow-btn"}
                aria-pressed={i === phase}
                onClick={() => setPhase(i)}
              >
                {label}
              </button>
            </li>
          ))}
        </ol>
        <div className="v53-flow-detail">
          {phases.map((label, i) => (
            <p key={label} className={i === phase ? undefined : "is-idle"} aria-hidden={i !== phase} aria-live={i === phase ? "polite" : undefined}>
              {detailFor(i)}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
