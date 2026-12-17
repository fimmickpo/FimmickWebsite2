/**
 * Typed content for the v5.2 service detail pages (R9 pilot). content/v52/pages/services.json is the source of truth: the
 * catalog bodies were retired, so copy changes are made there, in the shape the types below describe;
 * tests/unit/r9-golden.test.ts fingerprints the published output.
 */
import data from "@/content/v52/pages/services.json";
import type { Locale } from "@/lib/i18n";

/**
 * Text in a block may carry two inline marks, rendered by ServiceDetail: **bold** and [label](/path).
 * The service pages from the 7 Dec 2026 copy pack use both; older entries are plain text.
 */
export type ServiceBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "subheading"; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "faq"; items: { q: string; a: string }[] };

export type ServiceDetailContent = {
  eyebrow: string;
  eyebrowLang?: string;
  scopeNote: string;
  title: string;
  intro: string[];
  /** Blocks between the intro and the first section (a list of product links, for example). */
  lead?: ServiceBlock[];
  sections: { eyebrow?: string; heading: string; blocks: ServiceBlock[] }[];
  cta: { heading: string; body: string; label: string };
  back: { href: string; label: string };
};

const services = data as unknown as Record<string, Partial<Record<Locale, ServiceDetailContent>>>;

/** The migrated content for a catalog id such as "services/seo-aeo", or null when it is not migrated. */
export function serviceDetail(id: string, locale: Locale): ServiceDetailContent | null {
  if (!id.startsWith("services/")) return null;
  return services[id.slice("services/".length)]?.[locale] ?? null;
}

/**
 * True when a service page has its own copy in this locale, so it renders in the service landing layout
 * (components/v52/pages/ServiceLanding.tsx). A zh-Hans page that falls back to the English copy keeps the
 * verbatim fallback body.
 */
export function isServiceLanding(id: string | null, locale: Locale): boolean {
  return Boolean(id && serviceDetail(id, locale));
}

/** The visible FAQ of a service page, for its FAQPage JSON-LD (marks stripped). */
export function serviceFaqItems(content: ServiceDetailContent): { question: string; answer: string }[] {
  const plain = (text: string) => text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[(.+?)\]\([^)]+\)/g, "$1");
  return content.sections.flatMap((section) => section.blocks.flatMap((block) => (block.type === "faq" ? block.items.map((item) => ({ question: plain(item.q), answer: plain(item.a) })) : [])));
}

export function migratedServiceSlugs(): string[] {
  return Object.keys(services);
}
