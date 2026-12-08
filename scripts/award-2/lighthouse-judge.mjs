/**
 * Decision rules for the Lighthouse gate in scripts/award-2/quality-gate.mjs, kept free of side effects so
 * tests/unit/lighthouse-judge.test.ts can pin them.
 *
 * The gate's first check is unchanged: the median of this build's runs against the committed floor
 * (baseline − tolerance, docs/redesign/award-2/quality-baseline.json). Shared CI runners are sometimes
 * slow for a whole job: every run lands a few points low, for main as well as for a pull request
 * (main at 7db568d: median 89 against a floor of 92, Dec 2026). More runs on that runner do not help.
 *
 * So when the floor is missed and a base commit is known, the gate measures the base on the same runner,
 * interleaving base and head runs, and judges with judgeAgainstBase. It passes when this build's median
 * over those interleaved runs meets the floor (the first miss was noise: main at 654169c missed with 91,
 * then measured 92 beside a base at 92, Dec 2026), or when both of these hold:
 *   - the base misses the floor on this runner too (the runner is slow, not the change), and
 *   - this build's median is within `tolerance` points of the base's median.
 * A real regression still fails, and so does a build that is slower than a base that meets the floor,
 * so performance cannot drift below the floor a little at a time.
 */

/** The median the gate has always used (upper middle for an even count). */
export function middle(xs) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** @returns {{ ok: boolean, headMedian: number, baseMedian: number, detail: string }} */
export function judgeAgainstBase({ head, base, floor, tolerance }) {
  const headMedian = middle(head);
  const baseMedian = middle(base);
  const summary = `same runner: this build ${headMedian} (${head.length} runs), base ${baseMedian} (${base.length} runs)`;
  if (!head.length || !base.length) return { ok: false, headMedian, baseMedian, detail: `${summary}; a side produced no scores` };
  if (headMedian >= floor) {
    return { ok: true, headMedian, baseMedian, detail: `${summary}; measured beside the base, this build meets the floor ${floor}` };
  }
  if (baseMedian >= floor) {
    return { ok: false, headMedian, baseMedian, detail: `${summary}; the base meets the floor ${floor} on this runner, so a slow runner does not explain a miss` };
  }
  const drop = baseMedian - headMedian;
  if (drop > tolerance) {
    return { ok: false, headMedian, baseMedian, detail: `${summary}; ${drop} below the base, more than the tolerance ${tolerance}` };
  }
  return { ok: true, headMedian, baseMedian, detail: `${summary}; the runner is slow for the base too, and this build is within ${tolerance} of it` };
}
