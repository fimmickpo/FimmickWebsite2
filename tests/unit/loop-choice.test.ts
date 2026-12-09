import { describe, expect, it } from "vitest";
import { chooseLoop, createPlayTokens, fallbackSource, pickLoopSource, playFailure, shouldEmptyAfterFailure } from "@/lib/v52/loop-choice";

const figs = ["a", "b", "c"];
const none = () => false;

describe("chooseLoop", () => {
  it("auto-plays the most visible loop that is at least half in view", () => {
    const ratios = new Map([["a", 0.6], ["b", 0.9], ["c", 0.3]]);
    expect(chooseLoop({ figures: figs, ratios, preferred: null, userPaused: none }).best).toBe("b");
    expect(chooseLoop({ figures: figs, ratios: new Map([["c", 0.4]]), preferred: null, userPaused: none }).best).toBeNull();
  });

  it("never auto-plays a loop the visitor paused", () => {
    const ratios = new Map([["a", 0.6], ["b", 0.9]]);
    expect(chooseLoop({ figures: figs, ratios, preferred: null, userPaused: (f) => f === "b" }).best).toBe("a");
  });

  it("a visitor's Play on a loop under 50% in view stands at the next update", () => {
    const ratios = new Map([["a", 0.9], ["c", 0.25]]);
    const r = chooseLoop({ figures: figs, ratios, preferred: "c", userPaused: none });
    expect(r).toEqual({ best: "c", preferred: "c" });
  });

  it("the choice ends when the loop leaves the viewport entirely, or the visitor pauses it", () => {
    const left = chooseLoop({ figures: figs, ratios: new Map([["a", 0.9], ["c", 0]]), preferred: "c", userPaused: none });
    expect(left).toEqual({ best: "a", preferred: null });
    const paused = chooseLoop({ figures: figs, ratios: new Map([["a", 0.2], ["c", 0.25]]), preferred: "c", userPaused: (f) => f === "c" });
    expect(paused).toEqual({ best: null, preferred: null });
  });
});

describe("createPlayTokens", () => {
  it("a stale play's token is not current once a newer play (or a pause) took a token", () => {
    const t = createPlayTokens<string>();
    const first = t.next("a");
    expect(t.isCurrent("a", first)).toBe(true);
    t.next("a"); // pause
    const second = t.next("a"); // play again
    expect(t.isCurrent("a", first)).toBe(false);
    expect(t.isCurrent("a", second)).toBe(true);
    expect(t.isCurrent("b", first)).toBe(false);
  });
});

describe("playFailure", () => {
  it("ignores a rejection for a play that is no longer current", () => {
    expect(playFailure(new DOMException("x", "AbortError"), false)).toBe("ignore");
    expect(playFailure(undefined, false)).toBe("ignore");
  });
  it("syncs after an AbortError and settles after any other failure", () => {
    expect(playFailure({ name: "AbortError" }, true)).toBe("sync");
    expect(playFailure({ name: "NotAllowedError" }, true)).toBe("settle");
    expect(playFailure(null, true)).toBe("settle");
  });
});

describe("pickLoopSource", () => {
  it("picks the WebM only when AV1 decoding is supported and smooth", () => {
    expect(pickLoopSource({ supported: true, smooth: true })).toBe("webm");
  });
  it("picks the MP4 when AV1 is unsupported or not smooth", () => {
    expect(pickLoopSource({ supported: false, smooth: true })).toBe("mp4");
    expect(pickLoopSource({ supported: true, smooth: false })).toBe("mp4");
    expect(pickLoopSource({ supported: false, smooth: false })).toBe("mp4");
  });
  it("picks the MP4 when the API is missing or its answer is still pending", () => {
    expect(pickLoopSource(null)).toBe("mp4");
  });
  it("ignores powerEfficient (Chromium and Firefox report false and play the WebM)", () => {
    expect(pickLoopSource({ supported: true, smooth: true, powerEfficient: false } as { supported: boolean; smooth: boolean })).toBe("webm");
  });
});

describe("shouldEmptyAfterFailure", () => {
  it("empties a video whose play was refused before it ever played", () => {
    expect(shouldEmptyAfterFailure(new DOMException("The request is not allowed.", "NotAllowedError"), false)).toBe(true);
    expect(shouldEmptyAfterFailure({ name: "NotAllowedError" }, false)).toBe(true);
  });
  it("keeps the sources of a video that has played before", () => {
    expect(shouldEmptyAfterFailure({ name: "NotAllowedError" }, true)).toBe(false);
  });
  it("keeps the source after any other failure, so a broken source is not re-fetched on each play", () => {
    expect(shouldEmptyAfterFailure({ name: "NotSupportedError" }, false)).toBe(false);
    expect(shouldEmptyAfterFailure(new Error("boom"), false)).toBe(false);
    expect(shouldEmptyAfterFailure(null, false)).toBe(false);
    expect(shouldEmptyAfterFailure(undefined, false)).toBe(false);
  });
});

describe("fallbackSource", () => {
  const both = { webm: "/a.webm", mp4: "/a.mp4" };
  it("swaps a failed source for the other file, once", () => {
    expect(fallbackSource("webm", false, both)).toBe("mp4");
    expect(fallbackSource("mp4", false, both)).toBe("webm");
  });
  it("gives up after one swap, so a page where both fail does not loop", () => {
    expect(fallbackSource("mp4", true, both)).toBeNull();
    expect(fallbackSource("webm", true, both)).toBeNull();
  });
  it("gives up when the clip has no other file", () => {
    expect(fallbackSource("webm", false, { webm: "/a.webm" })).toBeNull();
    expect(fallbackSource("mp4", false, { mp4: "/a.mp4", webm: "" })).toBeNull();
  });
});
