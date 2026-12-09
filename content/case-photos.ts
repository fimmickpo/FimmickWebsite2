/**
 * Owner-supplied photographs for case pages. Empty until the owner supplies some: never add a
 * generated, stock or catalogue photograph here (nothing from content/photography.ts or
 * public/media/photography/). Files go under public/media/case-photos/. Each must be non-identifying
 * and have the client's permission.
 */
export type CaseSlug = "property" | "b2b-exporter" | "education" | "food-and-beverage" | "hospitality" | "cross-border-ecommerce";

export type CasePhoto = {
  case: CaseSlug;
  src: string;
  width: number;
  height: number;
  alt: { en: string; "zh-hant": string };
  nonIdentifying: true;
  clientPermission: true;
  suppliedBy: string;
  suppliedOn: string;
};

export const CASE_PHOTOS: CasePhoto[] = [];
