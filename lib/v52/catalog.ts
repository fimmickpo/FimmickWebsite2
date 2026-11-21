import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/lib/i18n";

export type V52Doc = { title: string; description: string; main: string; file?: string; source?: string; hero?: boolean };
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

/** Shortest description accepted (Latin matches tests/e2e/seo.spec.ts, 70–160): CJK text carries more per character. */
const MIN_DESCRIPTION = { latin: 70, cjk: 25 };

/**
 * Why a description cannot be a search snippet, or null when it can. A description that repeats
 * the title, starts with it, or is too short to say anything is rejected.
 */
export function weakDescription(title: string, description: string): string | null {
  const text = description.trim();
  if (!text) return "empty";
  if (text === title.trim()) return "equals the title";
  if (text.startsWith(title.trim())) return "starts with the title";
  const min = /[㐀-鿿]/.test(text) ? MIN_DESCRIPTION.cjk : MIN_DESCRIPTION.latin;
  if (text.length < min) return `shorter than ${min} characters`;
  return null;
}

type DescriptionTable = Record<string, Partial<Record<Locale, string>>>;
let descriptions: DescriptionTable | null = null;

/**
 * Meta descriptions for catalog pages whose stored description is only the page title
 * (content/v52/meta-descriptions.json). Each is made of whole sentences taken verbatim from that
 * page's published body (tests/unit/meta-descriptions.test.ts checks this), so no new copy is
 * written. The catalog itself is left as approved; this layer sits on top of it.
 */
export function v52DescriptionTable(): DescriptionTable {
  if (!descriptions) {
    const file = path.join(process.cwd(), "content/v52/meta-descriptions.json");
    descriptions = JSON.parse(fs.readFileSync(file, "utf8")) as DescriptionTable;
  }
  return descriptions;
}

/** The document a locale renders for a page, with its meta description from the table when present. */
export function v52MetaDoc(locale: Locale, id: string): V52Doc {
  const doc = v52Doc(locale, id);
  // zh-hans pages without a Simplified override render the English document.
  const key: Locale = locale === "zh-hans" && !v52Catalog().hans[id] ? "en" : locale;
  const description = v52DescriptionTable()[id]?.[key];
  return description ? { ...doc, description } : doc;
}

/** Description sent to metadata. A weak one fails the build instead of being padded with body text. */
export function v52Description(doc: V52Doc): string {
  const reason = weakDescription(doc.title, doc.description);
  if (reason) throw new Error(`v5.2 page "${doc.title}": meta description ${reason}. Add one to content/v52/meta-descriptions.json, taken from the page's own copy.`);
  return doc.description;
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
