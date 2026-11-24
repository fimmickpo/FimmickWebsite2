import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { photos, type PhotoId } from "@/content/photography";
import { Photo } from "@/components/media/Photo";
import styles from "./SlotPhoto.module.css";

/** Slot name for a photograph in a v5.2 content tree: "photo-<id>" (content/photography.ts ids). */
export const PHOTO_SLOTS = (Object.keys(photos) as PhotoId[]).map((id) => `photo-${id}`);

/**
 * The illustrative photographs that fill the v5.2 pages' image boxes (the .ph placeholders on the services
 * and solutions hubs and the solution pages). Each fills its box, keeps the box's aspect ratio and radius,
 * and shows the "Illustrative photograph / 示意相片" label (content/photography.ts provenance).
 */
export function photoSlots(locale: Locale): Record<string, ReactNode> {
  return Object.fromEntries(
    (Object.keys(photos) as PhotoId[]).map((id) => [
      `photo-${id}`,
      <Photo key={id} id={id} locale={locale} className={styles.fill} sizes="(min-width: 1000px) 600px, 100vw" />,
    ]),
  );
}
