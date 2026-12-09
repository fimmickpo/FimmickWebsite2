import { describe, expect, it } from "vitest";
import { chooseLoop, createPlayTokens, playFailure } from "@/lib/v52/loop-choice";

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
