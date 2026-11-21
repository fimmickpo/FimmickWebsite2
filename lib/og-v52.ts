/**
 * Share images for v5.2 catalog pages (audit fix 11). Each card is built from the page's own title:
 * "Name — subtitle" becomes the eyebrow "Section · Name" and the headline "subtitle"; a hub page
 * uses its section as the eyebrow. No new copy is written.
 */
import { zh, type Locale } from "@/lib/i18n";
import { shareImage } from "@/lib/og";
import { v52Doc } from "@/lib/v52/catalog";

const SECTION: Record<string, string> = {
  products: "Products",
  services: "Services",
  cases: "Cases",
  solutions: "Solutions",
  about: "About",
  "ai-transformation": "Services",
};
const SECTION_ZH: Record<string, string> = {
  products: "產品",
  services: "服務",
  cases: "案例",
  solutions: "方案",
  about: "關於",
  "ai-transformation": "服務",
};

/** Catalog ids whose route has an opengraph-image file. v52Metadata uses the generated card for these. */
export function hasV52ShareImage(id: string) {
  return /^(products|cases|solutions|services)(\/[^/]+)?$/.test(id) || id === "about";
}

export function v52ShareCard(locale: Locale, id: string) {
  const section = id.split("/")[0];
  const label = locale === "en" ? SECTION[section] ?? "FIMMICK" : zh(SECTION_ZH[section] ?? "FIMMICK", locale);
  const base = v52Doc(locale, id)
    .title.replace(/\s*[|｜—–-]\s*FIMMICK\s*$/, "")
    .replace(/\s*[|｜]\s*(Case|案例)\s*$/, "")
    .trim();
  const [name, ...rest] = base.split(/\s+—\s+|——/);
  const subtitle = rest.join(" — ").trim();
  const isHub = !id.includes("/");
  if (isHub) return { eyebrow: label, title: subtitle || name };
  return subtitle ? { eyebrow: `${label} · ${name}`, title: subtitle } : { eyebrow: label, title: name };
}

export function v52ShareImage(locale: Locale, id: string) {
  return shareImage({ locale, ...v52ShareCard(locale, id) });
}
