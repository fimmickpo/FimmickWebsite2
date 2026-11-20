import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/lib/i18n";

export type V52Doc = {
  title: string;
  description: string;
  main: string;
  file?: string;
  source?: string;
  hero?: boolean;
  reportGuide?: string;
  geoDetails?: {
    heading: string; intro: string; plans: string[]; report: string; pricing: string;
    caption: string; logoAlt: string; imageAlt: string; brandedReports: string;
  };
  heroCaptions?: { play: string; opening: [string, string]; preparation: string; decision: string };
};
type PageRecord = { route: string; en: V52Doc; "zh-hant": V52Doc };
type Catalog = {
  pages: Record<string, PageRecord>;
  hans: Record<string, V52Doc>;
  chrome: Record<Locale, string>;
};

let cache: Catalog | null = null;

export function v52Catalog(): Catalog {
  if (!cache) {
    const file = path.join(process.cwd(), "content/v52/catalog.json");
    cache = JSON.parse(fs.readFileSync(file, "utf8")) as Catalog;
  }
  return cache;
}

function decode(text: string) {
  return text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

export function v52Doc(locale: Locale, id: string): V52Doc {
  const cat = v52Catalog();
  const doc = locale === "zh-hans" && cat.hans[id] ? cat.hans[id] : cat.pages[id]?.[locale === "zh-hans" ? "en" : locale];
  if (!doc) throw new Error(`missing v5.2 page ${locale} ${id}`);
  return { ...doc, title: decode(doc.title), description: decode(doc.description) };
}

/** Description sent to metadata. Short v5.2 title-lines are extended with the page's own body text. */
export function v52Description(doc: V52Doc): string {
  if (doc.description.length >= 70) return doc.description;
  // Hold chips (待確認) and image placeholders stay on the page but are not search-snippet text.
  const text = doc.main
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<span class="tbc"[^>]*>[\s\S]*?<\/span>/g, " ")
    .replace(/<div aria-label="Image slot"[^>]*>[\s\S]*?<\/div>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return `${doc.description}. ${text}`.replace(/\s+/g, " ").trim();
}

export function v52Chrome(locale: Locale): { header: string; footer: string } {
  const html = v52Catalog().chrome[locale];
  const at = html.indexOf("<footer");
  if (at < 0) throw new Error("v5.2 chrome has no footer");
  return { header: html.slice(0, at), footer: html.slice(at) };
}

export function v52Route(id: string): string {
  if (id === "home") return "/";
  return v52Catalog().pages[id]?.route ?? `/${id}`;
}
