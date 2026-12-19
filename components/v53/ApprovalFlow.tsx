"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const COPY: Record<Locale, {
  title: string;
  prepare: string;
  gate: string;
  decide: string;
  note: string;
  details: [string, string, string];
}> = {
  en: {
    title: "How a suggestion moves",
    prepare: "01 · PREPARE",
    gate: "02 · GATE",
    decide: "03 · DECIDE",
    note: "AI prepares. Your team decides.",
    details: [
      "AI prepares the draft for your team to review.",
      "The draft waits for your team at the approval gate.",
      "Your team decides the next step.",
    ],
  },
  "zh-hant": {
    title: "建議如何推進",
    prepare: "01 · PREPARE",
    gate: "02 · GATE",
    decide: "03 · DECIDE",
    note: "AI 負責準備，決定權在您的團隊。",
    details: [
      "AI 先準備草稿，交由您的團隊審閱。",
      "草稿停在審批關口，等待團隊確認。",
      "下一步由您的團隊決定。",
    ],
  },
  "zh-hans": {
    title: "建议如何推进",
    prepare: "01 · PREPARE",
    gate: "02 · GATE",
    decide: "03 · DECIDE",
    note: "AI 负责准备，决定权在您的团队。",
    details: [
      "AI 先准备草稿，交由您的团队审阅。",
      "草稿停在审批关口，等待团队确认。",
      "下一步由您的团队决定。",
    ],
  },
};

export function ApprovalFlow({ locale }: { locale: Locale }) {
  const copy = COPY[locale];
  const phases = [copy.prepare, copy.gate, copy.decide];
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    const id = window.setInterval(() => setPhase((n) => (n + 1) % 3), 2800);
    return () => window.clearInterval(id);
  }, []);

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
              {copy.details[i]}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
