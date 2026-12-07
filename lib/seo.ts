import type { Metadata } from "next";
import { canonicalOrigin, isProduction } from "./env";
import { localeMeta, type LegacyLocale } from "./i18n";
import { company, offices } from "@/content/company";
import { coreLine, positioning, tagline } from "@/content/credential";

type Input = {
  locale: LegacyLocale;
  /** Locale-neutral path, e.g. "/platform" or "/" */
  path: string;
  title: string;
  description: string;
  type?: "website" | "article";
  /** Locales that have an equivalent of this page. Defaults to all three. */
  alternates?: LegacyLocale[];
  image?: string;
  /**
   * The route draws its own share image (an opengraph-image.tsx beside the page). Next applies a file
   * image only when the page's metadata sets no openGraph.images, so the fallback is left out.
   */
  generatedImage?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
};

export function localeUrl(locale: LegacyLocale, path: string) {
  const suffix = path === "/" ? "" : path;
  return `${canonicalOrigin}/${locale}${suffix}`;
}

/** The layout's title template adds this; a title that cannot fit it goes without. */
const BRAND_SUFFIX = " | FIMMICK";
const TITLE_MAX = 65;

/** Cut text to `max` characters at a word boundary (any character in Chinese), with an ellipsis. */
function clip(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:—–-]+$/, "")}…`;
}

/** A trailing brand in any of the forms the catalog uses: " | FIMMICK", "｜FIMMICK", " — FIMMICK". */
const TRAILING_BRAND = /\s*[|｜—–-]\s*FIMMICK\s*$/;

/**
 * Award pass 2, 8.1.2: titles fit 65 characters, with one brand format, " | FIMMICK".
 * A trailing brand in another form is removed first. Then:
 *   - a title that still names FIMMICK (for example "About FIMMICK — …") is used as is;
 *   - one that fits with " | FIMMICK" gets the suffix from the layout template;
 *   - one that fits 65 characters without the suffix goes without it, uncut;
 *   - a longer "Name — subtitle" keeps the name and drops the subtitle, rather than ending in "…";
 *   - anything else is cut at a word boundary within 65.
 */
export function fitTitle(title: string): Metadata["title"] {
  const base = title.replace(TRAILING_BRAND, "").trim() || title.trim();
  if (base.length > TITLE_MAX) {
    const head = base.split(/\s+—\s+|——/)[0].trim();
    if (head && head !== base) return fitTitle(head);
  }
  if (base.includes("FIMMICK")) return { absolute: clip(base, TITLE_MAX) };
  if (base.length + BRAND_SUFFIX.length <= TITLE_MAX) return base;
  if (base.length <= TITLE_MAX) return { absolute: base };
  return { absolute: clip(base, TITLE_MAX) };
}

/** Descriptions fit 155 characters: whole sentences when that leaves at least 70, else a word cut. */
export function fitDescription(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= 155) return clean;
  let out = "";
  for (const sentence of clean.match(/[^.!?。！？]+[.!?。！？]+[\s"”’)]*/g) ?? []) {
    if ((out + sentence).trim().length > 155) break;
    out += sentence;
  }
  return out.trim().length >= 70 ? out.trim() : clip(clean, 155);
}

/**
 * A thin description gets a second sentence the page already shows. Search results and AI answers quote
 * the meta description; a one-line question or problem statement (most of them in Chinese, where 30
 * characters is one clause) says too little. Below the threshold the supporting copy is appended, and
 * fitDescription then keeps whole sentences within 155 characters. Nothing is written that the page
 * does not publish.
 */
export function describeWith(primary: string, ...support: string[]) {
  const thin = (text: string) => text.trim().length < (/[㐀-鿿]/.test(text) ? 45 : 70);
  let out = primary.trim();
  for (const extra of support) {
    if (!thin(out)) break;
    const next = extra.trim();
    if (!next || out.includes(next)) continue;
    // An opening paragraph that repeats the summary and goes on: use the paragraph.
    if (next.startsWith(out)) {
      out = next;
      continue;
    }
    out = /[㐀-鿿]$|[。！？]$/.test(out) ? `${out}${next}` : `${out} ${next}`;
  }
  return out;
}

export function pageMetadata({ locale, path, title: rawTitle, description: rawDescription, type = "website", alternates = ["en", "zh-hant", "zh-hans"], image = "/og.png", generatedImage = false, publishedTime, modifiedTime }: Input): Metadata {
  const languages: Record<string, string> = {};
  for (const alt of alternates) languages[localeMeta[alt].hreflang] = localeUrl(alt, path);
  if (alternates.includes("en")) languages["x-default"] = localeUrl("en", path);
  const fitted = fitTitle(rawTitle);
  const title = typeof fitted === "string" ? fitted : (fitted as { absolute: string }).absolute;
  const description = fitDescription(rawDescription);
  // Share cards always name the public site. A preview host cannot be fetched by social crawlers,
  // and a file-based opengraph-image URL would otherwise follow the request host.
  const shareUrl = generatedImage
    ? `https://www.fimmick.com/${locale}${path === "/" ? "" : path}/opengraph-image`
    : new URL(image, "https://www.fimmick.com").href;
  const shareImage = { url: shareUrl, width: 1200, height: 630, alt: title };
  return {
    title: fitted,
    description,
    alternates: { canonical: localeUrl(locale, path), languages },
    openGraph: {
      type,
      siteName: "FIMMICK",
      title,
      description,
      url: localeUrl(locale, path),
      locale: localeMeta[locale].ogLocale,
      alternateLocale: alternates.filter((alt) => alt !== locale).map((alt) => localeMeta[alt].ogLocale),
      images: [shareImage],
      ...(type === "article" ? { publishedTime, modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: shareUrl, alt: title }] },
    robots: isProduction() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/** Stable node ids so other nodes (WebSite, articles) can point at the organisation. */
export const organizationId = `${canonicalOrigin}/#organization`;

export function organizationJsonLd() {
  // Emit a founding year only while company.founded exists. PR #4 deletes the field.
  const founded = "founded" in company ? (company as { founded?: string | number }).founded : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId,
    name: company.name,
    url: canonicalOrigin,
    // Both lines are shown on the About page (content/credential.ts).
    slogan: tagline.en,
    description: `${positioning.line.en} ${coreLine.en}`,
    logo: { "@type": "ImageObject", url: `${canonicalOrigin}/logo.png` },
    image: `${canonicalOrigin}/og.png`,
    ...(founded == null ? {} : { foundingDate: String(founded) }),
    email: company.generalEmail,
    telephone: "+852-3622-5388",
    sameAs: company.social.map((s) => s.url),
    // Published offices (content/company.ts): one contact point per office email.
    contactPoint: offices.map((office) => ({
      "@type": "ContactPoint",
      contactType: "sales",
      email: office.email,
      ...(office.phone ? { telephone: office.phone.replace(/\s+/g, "-") } : {}),
      areaServed: office.name.en.replace(/\s*\(HQ\)$/, ""),
      availableLanguage: ["English", "Chinese"],
    })),
    address: { "@type": "PostalAddress", streetAddress: "1/F, Hung To Centre, 94-96 How Ming Street, Kwun Tong", addressLocality: "Hong Kong", addressRegion: "Kowloon", addressCountry: "HK" },
    areaServed: offices.map((office) => office.name.en.replace(/\s*\(HQ\)$/, "")),
    // The topics the site's own product and service pages cover.
    knowsAbout: ["Generative Engine Optimisation (GEO)", "Search engine optimisation", "AI content workflows", "Social listening", "CRM and marketing automation", "AI transformation"],
  };
}

/** The site itself, published by the organisation (award pass 2, 8.1.3). */
export function websiteJsonLd(locale: LegacyLocale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${canonicalOrigin}/#website`,
    url: localeUrl(locale, "/"),
    name: company.name,
    inLanguage: localeMeta[locale].htmlLang,
    publisher: { "@id": organizationId },
    // The site search (app/[locale]/search) reads ?q= (8 Dec 2026).
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${localeUrl(locale, "/search")}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

/** Breadcrumbs; the current page (last item) may have no path, as schema.org allows. */
export function breadcrumbJsonLd(locale: LegacyLocale, items: { name: string; path?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, ...(item.path ? { item: localeUrl(locale, item.path) } : {}) })),
  };
}

/**
 * A page node for pages built from their own content modules (industries, functions, platform, case
 * studies). It takes the same arguments as pageMetadata and fits the title and description the same
 * way, so the name and description are exactly what the page's meta tags publish.
 */
export function webPageJsonLd({ locale, path, title, description, type = "WebPage", items = [] }: Pick<Input, "locale" | "path" | "title" | "description"> & { type?: "WebPage" | "CollectionPage"; items?: { name: string; path: string }[] }) {
  const fitted = fitTitle(title);
  const url = localeUrl(locale, path);
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name: typeof fitted === "string" ? fitted : (fitted as { absolute: string }).absolute,
    description: fitDescription(description),
    inLanguage: localeMeta[locale].htmlLang,
    isPartOf: { "@id": `${canonicalOrigin}/#website` },
    publisher: { "@id": organizationId },
    ...(items.length ? { mainEntity: { "@type": "ItemList", itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, url: localeUrl(locale, item.path) })) } } : {}),
  };
}
