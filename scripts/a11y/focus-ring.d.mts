/** Computed outline and box-shadow values, as getComputedStyle returns them. */
export type RingStyle = { outlineStyle: string; outlineWidth: string; outlineColor: string; boxShadow: string };
export function visibleRing(s: RingStyle): boolean;
