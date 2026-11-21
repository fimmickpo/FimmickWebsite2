/**
 * Typed content for the v5.2 service detail pages (R9 pilot). The data is content/v52/pages/services.json,
 * extracted from the approved catalog by scripts/v52/extract-services.mjs (and kept in step with it by
 * `--check` in the unit tests until the catalog entries are retired).
 */
import data from "@/content/v52/pages/services.json";
import type { Locale } from "@/lib/i18n";

export type ServiceBlock = { type: "p"; text: string } | { type: "ul"; items: string[] };

export type ServiceDetailContent = {
  eyebrow: string;
  eyebrowLang?: string;
  scopeNote: string;
  title: string;
  intro: string[];
  sections: { heading: string; blocks: ServiceBlock[] }[];
  cta: { heading: string; body: string; label: string };
  back: { href: string; label: string };
};

const services = data as unknown as Record<string, Partial<Record<Locale, ServiceDetailContent>>>;

/** The migrated content for a catalog id such as "services/seo-aeo", or null when it is not migrated. */
export function serviceDetail(id: string, locale: Locale): ServiceDetailContent | null {
  if (!id.startsWith("services/")) return null;
  return services[id.slice("services/".length)]?.[locale] ?? null;
}

export function migratedServiceSlugs(): string[] {
  return Object.keys(services);
}
