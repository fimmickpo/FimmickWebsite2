import { describe, expect, it } from "vitest";
import { judgeAgainstBase, middle } from "../../scripts/award-2/lighthouse-judge.mjs";

/**
 * The Lighthouse gate's same-runner comparison (scripts/award-2/quality-gate.mjs). It runs only after this
 * build's median missed the floor. It passes when this build meets the floor in the runs interleaved with
 * main, or when main misses the floor on the same runner too (the runner is slow, not the change) and this
 * build is within the tolerance of main.
 */
describe("Lighthouse gate: comparison with the base on the same runner", () => {
  const floor = 92;
  const tolerance = 2;

  it("takes the median like the gate always has", () => {
    expect(middle([87, 90, 88, 92, 89])).toBe(89);
    expect(middle([95, 96, 92, 94, 92, 89, 94, 90, 96, 91])).toBe(94);
    expect(middle([])).toBe(0);
  });

  it("passes when the runner is slow for main too and this build is within the tolerance", () => {
    // d5e4da5's job: every run low; main measured on the same runner just as low.
    expect(judgeAgainstBase({ head: [88, 90, 89, 91, 90], base: [89, 90, 90, 91, 88], floor, tolerance }).ok).toBe(true);
    expect(judgeAgainstBase({ head: [87, 88, 88, 89, 88], base: [89, 90, 90, 90, 91], floor, tolerance }).ok).toBe(true);
  });

  it("fails a real regression, even on a slow runner", () => {
    const r = judgeAgainstBase({ head: [84, 85, 86, 85, 84], base: [89, 90, 90, 91, 89], floor, tolerance });
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/5 below the base/);
  });

  it("fails when main meets the floor on this runner: the runner is fine, the change is slow", () => {
    // No drift below the floor: being within 2 points of a main that passes is not enough.
    const r = judgeAgainstBase({ head: [90, 91, 91, 90, 91], base: [92, 93, 93, 92, 93], floor, tolerance });
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/base meets the floor/);
  });

  it("passes when this build meets the floor in the runs interleaved with the base (the first miss was noise)", () => {
    // main at 654169c: first median 91, then this build 92 and the base 92 over 10 interleaved pairs.
    const r = judgeAgainstBase({ head: [93, 89, 88, 91, 94, 92, 93, 95, 89, 88], base: [85, 91, 92, 94, 92, 94, 90, 92, 93, 92], floor, tolerance });
    expect(r.ok).toBe(true);
    expect(r.detail).toMatch(/this build meets the floor 92/);
  });

  it("fails when either side produced no scores", () => {
    expect(judgeAgainstBase({ head: [], base: [90, 90], floor, tolerance }).ok).toBe(false);
    expect(judgeAgainstBase({ head: [90, 90], base: [], floor, tolerance }).ok).toBe(false);
  });
});
