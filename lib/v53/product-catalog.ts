import type { Locale } from "@/lib/i18n";
import markup from "@/content/v53/product-markup.json";

export const PRODUCT_CATS = ["growth", "brand", "ops"] as const;
export type ProductCat = (typeof PRODUCT_CATS)[number];

export type ProductSlug =
  | "geo"
  | "ai-website"
  | "content-studio"
  | "content-calendar"
  | "ad-copilot"
  | "social-listening"
  | "crm-ops"
  | "ai-ops"
  | "aip"
  | "ai-gtm-os"
  | "ai-sme-solution"
  | "ai-creator-studio";

type GraphicKey = "geo" | "web" | "studio" | "calendar" | "ads" | "listening" | "crm" | "ops" | "platform" | "gtm" | "sme" | "creator";
type SceneKey = "geo" | "listening" | "studio" | "crm" | "adcopilot" | "platform";

export const PRODUCTS: {
  slug: ProductSlug;
  graphic: GraphicKey;
  cat: ProductCat;
  scene: SceneKey | null;
  flagship: boolean;
}[] = [
  { slug: "geo", graphic: "geo", cat: "growth", scene: "geo", flagship: true },
  { slug: "ai-website", graphic: "web", cat: "growth", scene: null, flagship: false },
  { slug: "content-studio", graphic: "studio", cat: "brand", scene: "studio", flagship: true },
  { slug: "content-calendar", graphic: "calendar", cat: "brand", scene: null, flagship: true },
  { slug: "ai-creator-studio", graphic: "creator", cat: "brand", scene: null, flagship: false },
  { slug: "ad-copilot", graphic: "ads", cat: "growth", scene: "adcopilot", flagship: false },
  { slug: "social-listening", graphic: "listening", cat: "brand", scene: "listening", flagship: false },
  { slug: "crm-ops", graphic: "crm", cat: "ops", scene: "crm", flagship: true },
  { slug: "ai-ops", graphic: "ops", cat: "ops", scene: null, flagship: false },
  { slug: "aip", graphic: "platform", cat: "ops", scene: "platform", flagship: false },
  { slug: "ai-gtm-os", graphic: "gtm", cat: "growth", scene: null, flagship: false },
  { slug: "ai-sme-solution", graphic: "sme", cat: "ops", scene: null, flagship: false },
];

type Markup = {
  cards: Record<GraphicKey, { gfx: string; title: string; desc: string; cat: string }>;
  scenes: Record<SceneKey, string>;
};

const MARKUP = markup as Record<Locale, Markup>;

export function productMarkup(locale: Locale): Markup {
  return MARKUP[locale];
}

export function productBySlug(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export const HUB_COPY: Record<Locale, {
  all: string;
  growth: string;
  brand: string;
  ops: string;
  filterLabel: string;
  explore: string;
}> = {
  en: {
    all: "All 12 products",
    growth: "Leads & Growth",
    brand: "Brand & Reputation",
    ops: "Operations & Platform",
    filterLabel: "Filter products by category",
    explore: "Explore twelve products",
  },
  "zh-hant": {
    all: "全部 12 項產品",
    growth: "客源與增長",
    brand: "品牌與輿情",
    ops: "營運與平台",
    filterLabel: "按類別篩選產品",
    explore: "探索十二項產品",
  },
  "zh-hans": {
    all: "全部 12 项产品",
    growth: "客源与增长",
    brand: "品牌与舆情",
    ops: "营运与平台",
    filterLabel: "按类别筛选产品",
    explore: "探索十二项产品",
  },
};
