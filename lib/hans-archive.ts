import { createConverter } from "./hans";
import { hansPairs, hansPhrases } from "./hans-table";
import { hansArchivePairs } from "./hans-archive-table";

/**
 * Traditional → Simplified for text from the preserved Knowledge Hub archive: the site table plus the
 * archive's own characters (scripts/i18n/build-hans-table.mjs). Server only, for the meta description of
 * a Simplified page that shows a Traditional article (lib/resources.ts articleDescription).
 */
let convert: ((text: string) => string) | null = null;

export function toHansArchive(text: string): string {
  convert ??= createConverter(hansPairs + hansArchivePairs, hansPhrases);
  return convert(text);
}
