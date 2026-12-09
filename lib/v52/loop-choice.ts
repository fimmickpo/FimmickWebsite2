/** The share of a loop that must be in view for the page to start it by itself. */
export const LOOP_IN_VIEW = 0.5;

export type LoopChoiceInput<T> = {
  figures: readonly T[];
  /** Visible share (0..1) per figure; missing means not in view. */
  ratios: ReadonlyMap<T, number>;
  /** The loop the visitor last started with Play, if any. */
  preferred: T | null;
  userPaused: (fig: T) => boolean;
  /** Loops that cannot play (both files failed); they never take the autoplay slot or keep a preference. */
  unavailable?: (fig: T) => boolean;
};

/**
 * Which loop should be playing. A visitor's explicit Play stands while any of that loop is in view (it ends when
 * they press Pause or the loop leaves the viewport entirely); otherwise the most visible loop that is at least
 * half in view, never one the visitor paused nor one that cannot play. Returns the loop to play and the
 * (possibly cleared) preference.
 */
export function chooseLoop<T>({ figures, ratios, preferred, userPaused, unavailable = () => false }: LoopChoiceInput<T>): { best: T | null; preferred: T | null } {
  let pref = preferred;
  if (pref && ((ratios.get(pref) ?? 0) <= 0 || userPaused(pref) || unavailable(pref))) pref = null;
  if (pref) return { best: pref, preferred: pref };
  let best: T | null = null;
  let bestRatio = 0;
  for (const fig of figures) {
    const r = ratios.get(fig) ?? 0;
    if (r >= LOOP_IN_VIEW && r > bestRatio && !userPaused(fig) && !unavailable(fig)) {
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

/** The loops' WebM type string; the MP4 is plain "video/mp4". */
export const LOOP_WEBM_TYPE = 'video/webm; codecs="av01.0.04M.08"';
export const LOOP_MP4_TYPE = "video/mp4";

/** What a loop's WebM asks of the decoder (960x540 AV1 at about 120 kbps, 30 fps), for mediaCapabilities.decodingInfo. */
export const LOOP_AV1_DECODING = {
  type: "file",
  video: { contentType: LOOP_WEBM_TYPE, width: 960, height: 540, bitrate: 120000, framerate: 30 },
} as const;

/**
 * Which one source a loop gets. The WebM only when the browser says it decodes the AV1 clip and does so smoothly;
 * otherwise (or with no answer: the API is missing or still pending) the MP4, which every engine plays.
 * powerEfficient is ignored on purpose: Chromium and Firefox report false for it and play the WebM well.
 */
export function pickLoopSource(av1: { supported: boolean; smooth: boolean } | null): "webm" | "mp4" {
  return av1 && av1.supported && av1.smooth ? "webm" : "mp4";
}

/**
 * Whether a failed play should take the video's source off again (back to empty, so WebKit stops fetching).
 * Only a refusal (NotAllowedError, e.g. iOS Low Power Mode) of a video that never reached "playing": a source
 * that genuinely fails keeps it, so it is not stripped and fetched again on every later play.
 */
export function shouldEmptyAfterFailure(error: unknown, everPlayed: boolean): boolean {
  return !everPlayed && (error as { name?: string } | null)?.name === "NotAllowedError";
}

/**
 * Which file to try after a loop's one source failed (its <source> fired `error`: a refused decoder or a 404).
 * The other file, once per video; null when a swap was already made or the clip has no other file, so a page
 * where both fail does not keep swapping.
 */
export function fallbackSource(failed: "webm" | "mp4", alreadySwapped: boolean, files: { webm?: string; mp4?: string }): "webm" | "mp4" | null {
  if (alreadySwapped) return null;
  const other = failed === "webm" ? "mp4" : "webm";
  return files[other] ? other : null;
}

/**
 * Which file to attach to a loop. The kind it last used (its first choice, or the file it swapped to after a
 * failure) wins, so a refusal that strips the source never brings back a file that already failed; otherwise
 * the decoder's answer (pickLoopSource). Falls back to whichever file the clip has; null if it has none.
 */
export function loopSourceKind(
  av1: { supported: boolean; smooth: boolean } | null,
  remembered: "webm" | "mp4" | undefined,
  files: { webm?: string; mp4?: string },
): "webm" | "mp4" | null {
  const want = remembered ?? pickLoopSource(av1);
  if (files[want]) return want;
  const other = want === "webm" ? "mp4" : "webm";
  return files[other] ? other : null;
}
