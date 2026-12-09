import { describe, expect, it } from "vitest";
import { loafBlockingAfter } from "../../scripts/perf/loaf.mjs";

describe("loafBlockingAfter", () => {
  it("sums blockingDuration of frames starting after FCP", () => {
    expect(loafBlockingAfter([{ startTime: 100, blockingDuration: 40 }, { startTime: 900, blockingDuration: 120 }], 500)).toBe(120);
  });
  it("counts a frame starting exactly at FCP", () => {
    expect(loafBlockingAfter([{ startTime: 500, blockingDuration: 70 }], 500)).toBe(70);
  });
  it("is 0 for an empty list", () => {
    expect(loafBlockingAfter([], 500)).toBe(0);
  });
  it("honours an optional end point", () => {
    expect(loafBlockingAfter([{ startTime: 600, blockingDuration: 10 }, { startTime: 9000, blockingDuration: 99 }], 500, 5000)).toBe(10);
  });
});
