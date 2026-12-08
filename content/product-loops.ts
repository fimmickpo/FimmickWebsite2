import { PRODUCT_VIDEOS, type ProductVideoKey } from "@/content/product-videos";

/**
 * Four short silent loops cut from the delivered 60-second product films (spec "Rules 1": the films are
 * of-record and stay untouched; each loop is a NEW separate file, 6-10 s, 960 px wide, no audio).
 * Cut with scripts/media/cut-product-loops.mjs; tests/unit/product-loops.test.ts checks the files and sha256.
 *
 * The product scenes of every film carry the burned-in Traditional Chinese subtitle along the bottom of the
 * picture, so every loop is `subtitled: true` (checked by looking at frames across each segment). The subtitle
 * is never cropped. Only the title and end cards are subtitle-free, and they make poor loops.
 */
export type ProductLoop = {
  id: ProductVideoKey;
  /** PRODUCT_VIDEOS[id].src, the source film. */
  film: string;
  /** Seconds into the film. */
  start: number;
  /** 6..10 seconds. */
  duration: number;
  webm: string;
  mp4: string;
  poster: string;
  posterSmall: string;
  /** Encoded size, width <= 1280. */
  width: number;
  height: number;
  bytes: { webm: number; mp4: number };
  sha256: { webm: string; mp4: string };
  /** True when the segment shows the burned-in zh-Hant subtitle. */
  subtitled: boolean;
};

export const PRODUCT_LOOPS: Partial<Record<ProductVideoKey, ProductLoop>> = {
  "geo": {
    id: "geo",
    film: PRODUCT_VIDEOS["geo"].src,
    start: 32,
    duration: 8,
    webm: "/media/product-loops/geo-loop.webm",
    mp4: "/media/product-loops/geo-loop.mp4",
    poster: "/media/product-loops/geo-loop-poster.webp",
    posterSmall: "/media/product-loops/geo-loop-poster-640.webp",
    width: 960,
    height: 540,
    bytes: { webm: 76713, mp4: 90711 },
    sha256: {
      webm: "264ee5aa0d9c42af984b02365d8700998659ad129920a4f5d833e6b4bd9ad67c",
      mp4: "3782837b76a75c7aa23974a4393eb3db8e85a3972c3449aaf95e6bda41a274dd",
    },
    subtitled: true, // zh-Hant subtitle is on screen throughout the product scenes
  },
  "content-studio": {
    id: "content-studio",
    film: PRODUCT_VIDEOS["content-studio"].src,
    start: 6,
    duration: 8,
    webm: "/media/product-loops/content-studio-loop.webm",
    mp4: "/media/product-loops/content-studio-loop.mp4",
    poster: "/media/product-loops/content-studio-loop-poster.webp",
    posterSmall: "/media/product-loops/content-studio-loop-poster-640.webp",
    width: 960,
    height: 540,
    bytes: { webm: 61906, mp4: 39823 },
    sha256: {
      webm: "863964a9493e7dadc4091a287cea4ddc1a3224d3fe782ba73c049563de41e3ec",
      mp4: "e1f1757df2e62103d64734b455185a493357648b7bd9e4218f7430e9c5ad60a7",
    },
    subtitled: true, // zh-Hant subtitle is on screen throughout the product scenes
  },
  "content-calendar": {
    id: "content-calendar",
    film: PRODUCT_VIDEOS["content-calendar"].src,
    start: 36,
    duration: 8,
    webm: "/media/product-loops/content-calendar-loop.webm",
    mp4: "/media/product-loops/content-calendar-loop.mp4",
    poster: "/media/product-loops/content-calendar-loop-poster.webp",
    posterSmall: "/media/product-loops/content-calendar-loop-poster-640.webp",
    width: 960,
    height: 540,
    bytes: { webm: 39431, mp4: 27403 },
    sha256: {
      webm: "aa86c5d6081f31feb6e4ecdc67404241a9802120b73b5b1ff12386ce36ffd6ae",
      mp4: "1e6ba5a102a4d9b2a8e52af9766b3c734a14058e387d89090c2b0b5dc83ead69",
    },
    subtitled: true, // zh-Hant subtitle is on screen throughout the product scenes
  },
  "crm-ops": {
    id: "crm-ops",
    film: PRODUCT_VIDEOS["crm-ops"].src,
    start: 14,
    duration: 8,
    webm: "/media/product-loops/crm-ops-loop.webm",
    mp4: "/media/product-loops/crm-ops-loop.mp4",
    poster: "/media/product-loops/crm-ops-loop-poster.webp",
    posterSmall: "/media/product-loops/crm-ops-loop-poster-640.webp",
    width: 960,
    height: 540,
    bytes: { webm: 96001, mp4: 123398 },
    sha256: {
      webm: "74751324f4796cdebae2a33a7ccc1ab2473c6168be64478ffbacc1d8b6de8dad",
      mp4: "a9453806ced96867ec2e02630bfd14cf56cd9e6d24f893ed024f55b6c3b822b8",
    },
    subtitled: true, // zh-Hant subtitle is on screen throughout the product scenes
  },
};

export const hasLoop = (key: string): key is ProductVideoKey => Object.hasOwn(PRODUCT_LOOPS, key);
