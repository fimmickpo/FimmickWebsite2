import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { photos, type PhotoId } from "@/content/photography";
import { Photo } from "@/components/media/Photo";
// The sheet keeps its place beside the media components, so its class names in the built pages do not change.
import styles from "@/components/v52/media/SlotPhoto.module.css";

/** Slot name for a photograph in a v5.2 content tree: "photo-<id>" (content/photography.ts ids). */
export const PHOTO_SLOTS = (Object.keys(photos) as PhotoId[]).map((id) => `photo-${id}`);

/**
 * The illustrative photographs that fill the v5.2 pages' image boxes (the .ph placeholders on the services
 * and solutions hubs and the solution pages). Each fills its box, keeps the box's aspect ratio and radius,
 * and shows the "Illustrative photograph / 示意相片" label (content/photography.ts provenance).
 */
export function photoSlots(locale: Locale, page?: string): Record<string, ReactNode> {
  const first = page ? FIRST_PHOTO[page] : undefined;
  return Object.fromEntries(
    (Object.keys(photos) as PhotoId[]).map((id) => [
      `photo-${id}`,
      <Photo key={id} id={id} locale={locale} className={styles.fill} sizes="(min-width: 1000px) 600px, 100vw" priority={id === first} label="none" />,
    ]),
  );
}

/**
 * The first photograph on each page that has them: it is the page's largest paint (or close to it), so it
 * loads eagerly with fetchpriority=high instead of lazily (Lighthouse: /solutions LCP 3.6 s → see commit).
 * Its id appears only once on that page, so only that image is prioritised.
 */
const FIRST_PHOTO: Record<string, PhotoId> = {
  services: "workshop-wall",
  seminars: "workshop-wall",
  solutions: "property-gallery",
  "solutions/management": "night-table",
  "solutions/property": "property-gallery",
};
