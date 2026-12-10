import { describe, expect, it } from "vitest";
import { visibleRing } from "../../scripts/a11y/focus-ring.mjs";

/**
 * The keyboard sweep (scripts/a11y/keyboard-sweep.mjs) accepts a focus ring drawn on a card around a stretched
 * link only when this says the card's ring is visible, and only when it goes away as the link loses focus.
 * The values are computed styles read from Chromium on /en/solutions/content-production.
 */
const none = { outlineStyle: "none", outlineWidth: "0px", outlineColor: "rgb(0, 0, 0)", boxShadow: "none" };

describe("visibleRing", () => {
  it("accepts the card's focus ring: a transparent outline plus a two-layer box-shadow", () => {
    expect(visibleRing({ outlineStyle: "solid", outlineWidth: "3px", outlineColor: "rgba(0, 0, 0, 0)", boxShadow: "rgb(255, 255, 255) 0px 0px 0px 3px, rgb(52, 52, 52) 0px 0px 0px 5px" })).toBe(true);
  });

  it("rejects the transparent forced-colours outline on its own", () => {
    expect(visibleRing({ ...none, outlineStyle: "solid", outlineWidth: "3px", outlineColor: "rgba(0, 0, 0, 0)" })).toBe(false);
    expect(visibleRing({ ...none, outlineStyle: "solid", outlineWidth: "3px", outlineColor: "transparent" })).toBe(false);
    expect(visibleRing({ ...none, outlineStyle: "solid", outlineWidth: "3px", outlineColor: "rgb(0 0 0 / 0%)" })).toBe(false);
  });

  it("rejects the stretched link itself (outline none, box-shadow none)", () => {
    expect(visibleRing({ ...none, outlineWidth: "3px" })).toBe(false);
  });

  it("rejects box-shadows that draw nothing: transparent, or with no size", () => {
    expect(visibleRing({ ...none, boxShadow: "rgba(0, 0, 0, 0) 0px 0px 0px 5px" })).toBe(false);
    expect(visibleRing({ ...none, boxShadow: "rgb(52, 52, 52) 0px 0px 0px 0px" })).toBe(false);
  });

  it("accepts a visible outline or one visible shadow layer", () => {
    expect(visibleRing({ ...none, outlineStyle: "solid", outlineWidth: "3px", outlineColor: "rgb(52, 52, 52)" })).toBe(true);
    expect(visibleRing({ ...none, boxShadow: "rgba(0, 0, 0, 0) 0px 0px 0px 3px, rgb(196, 0, 122) 0px 0px 0px 2px" })).toBe(true);
  });

  it("stays self-contained, because the sweep injects its source into the page", () => {
    const inPage = new Function(`return (${visibleRing.toString()})`)() as typeof visibleRing;
    expect(inPage({ ...none, boxShadow: "rgb(52, 52, 52) 0px 0px 0px 5px" })).toBe(true);
  });
});
