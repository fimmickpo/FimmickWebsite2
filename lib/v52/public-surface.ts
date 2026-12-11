import type { Locale } from "@/lib/i18n";
import { rewriteBookingLinks } from "@/lib/v52/booking";
import { publicPass } from "@/lib/v52/public-pass.mjs";

/**
 * Public render pass for steers 11–13 (the string transforms live in lib/v52/public-pass.mjs, shared
 * with the R9 extractors). Catalog JSON stays intact for the existing copy gates.
 */
export function presentPublicHtml(html: string, locale: Locale = "en"): string {
  // "Book a 20-minute consultation" goes to the on-site request form, not mailto: (lib/v52/booking.ts).
  return rewriteBookingLinks(publicPass(html, locale), locale);
}
