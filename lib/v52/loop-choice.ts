/** The share of a loop that must be in view for the page to start it by itself. */
export const LOOP_IN_VIEW = 0.5;

export type LoopChoiceInput<T> = {
  figures: readonly T[];
  /** Visible share (0..1) per figure; missing means not in view. */
  ratios: ReadonlyMap<T, number>;
  /** The loop the visitor last started with Play, if any. */
  preferred: T | null;
  userPaused: (fig: T) => boolean;
};

/**
 * Which loop should be playing. A visitor's explicit Play stands while any of that loop is in view (it ends when
 * they press Pause or the loop leaves the viewport entirely); otherwise the most visible loop that is at least
 * half in view, never one the visitor paused. Returns the loop to play and the (possibly cleared) preference.
 */
export function chooseLoop<T>({ figures, ratios, preferred, userPaused }: LoopChoiceInput<T>): { best: T | null; preferred: T | null } {
  let pref = preferred;
  if (pref && ((ratios.get(pref) ?? 0) <= 0 || userPaused(pref))) pref = null;
  if (pref) return { best: pref, preferred: pref };
  let best: T | null = null;
  let bestRatio = 0;
  for (const fig of figures) {
    const r = ratios.get(fig) ?? 0;
    if (r >= LOOP_IN_VIEW && r > bestRatio && !userPaused(fig)) {
      best = fig;
      bestRatio = r;
    }
  }
  return { best, preferred: null };
}

/** Per-key play tokens: a promise settling for an older play (or one since paused) is stale and must be ignored. */
export function createPlayTokens<K>() {
  const gen = new Map<K, number>();
  return {
    /** Starts a new generation for `key` and returns its token. Also call when pausing, to retire a pending play. */
    next(key: K): number {
      const n = (gen.get(key) ?? 0) + 1;
      gen.set(key, n);
      return n;
    },
    isCurrent(key: K, token: number): boolean {
      return gen.get(key) === token;
    },
  };
}

/**
 * What to do when a play() promise rejects. A play that was since paused or replaced is stale and must not
 * touch the newer state; an AbortError (the browser cancelled it) only needs the button re-synced; anything
 * else (a refusal, a failed source) leaves the video paused and the button on Play.
 */
export function playFailure(error: unknown, current: boolean): "ignore" | "sync" | "settle" {
  if (!current) return "ignore";
  return (error as { name?: string } | null)?.name === "AbortError" ? "sync" : "settle";
}
