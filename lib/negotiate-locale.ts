import type { Locale } from "@/lib/i18n";

/**
 * The locale for a visit to "/" (audit S6), from the Accept-Language header. Simplified Chinese
 * regions and scripts go to zh-hans, other Chinese (including bare "zh", for a Hong Kong company) to
 * zh-hant, everything else, and no header at all (most crawlers), to en.
 */
export function negotiateLocale(header: string | null | undefined): Locale {
  if (!header) return "en";
  const ranges = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const quality = q ? Number(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), quality: Number.isFinite(quality) ? quality : 0, index };
    })
    .filter((r) => r.tag && r.tag !== "*" && r.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);
  for (const { tag } of ranges) {
    if (tag === "en" || tag.startsWith("en-")) return "en";
    if (tag === "zh" || tag.startsWith("zh-")) {
      if (/^zh-(hans|cn|sg|my)\b/.test(tag)) return "zh-hans";
      return "zh-hant";
    }
  }
  return "en";
}
